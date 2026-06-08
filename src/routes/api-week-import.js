/**
 * 周数据导入路由
 * 处理按周次的数据导入和对比
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const db = require('../models/database');
const { getProjectIdentity } = require('../utils/projectIdentity');

/**
 * GET /api/week-data/list
 * 获取所有周次数据列表
 */
router.get('/list', asyncHandler(async (req, res) => {
    const projects = db.getAllProjects();

    // 按周次分组统计
    const weekMap = {};
    projects.forEach(p => {
        const week = p.week_number || '未知';
        if (!weekMap[week]) {
            weekMap[week] = {
                weekNumber: week,
                projectCount: 0,
                updateTime: p.imported_at || new Date().toISOString()
            };
        }
        weekMap[week].projectCount++;
    });

    // 按周次排序
    const weeks = Object.values(weekMap).sort((a, b) => {
        return b.weekNumber.localeCompare(a.weekNumber);
    });

    success(res, weeks, '获取成功');
}));

/**
 * GET /api/week-data/:week_number/version
 * 获取指定周次的版本信息
 */
router.get('/:week_number/version', asyncHandler(async (req, res) => {
    const { week_number } = req.params;
    const projects = db.getProjectsByWeek(week_number);

    success(res, {
        weekNumber: week_number,
        version: 1,
        projectCount: projects.length,
        updateTime: projects.length > 0 ? projects[0].imported_at : new Date().toISOString()
    }, '获取成功');
}));

/**
 * POST /api/week-data/compare
 * 对比两周数据
 */
router.post('/compare', asyncHandler(async (req, res) => {
    const { base_week, compare_week } = req.body;

    if (!base_week || !compare_week) {
        return error(res, '请提供基准周次和对比周次', 400);
    }

    // 从数据库获取真实数据
    let baseProjects = db.getProjectsByWeek(base_week);
    let compareProjects = db.getProjectsByWeek(compare_week);

    // 如果没有数据，使用模拟数据
    if (baseProjects.length === 0 && compareProjects.length === 0) {
        baseProjects = [
            { contract_no: 'HT2024-001', process_name: '机加工序A', region: '惠州', base: '惠州', customer: '客户A', ship_plan_date: '2024-04-15', debug_end: '2024-04-01' },
            { contract_no: 'HT2024-002', process_name: '电装工序B', region: '溧阳', base: '溧阳', customer: '客户B', ship_plan_date: '2024-04-20', debug_end: '2024-04-05' },
            { contract_no: 'HT2024-003', process_name: '调试工序C', region: '惠州', base: '惠州', customer: '客户C', ship_plan_date: '2024-04-25', debug_end: '2024-04-10' },
            { contract_no: 'HT2024-004', process_name: '发货工序D', region: '溧阳', base: '溧阳', customer: '客户D', ship_plan_date: '2024-04-30', debug_end: '2024-04-15' },
            { contract_no: 'HT2024-005', process_name: '设计工序E', region: '惠州', base: '惠州', customer: '客户E', ship_plan_date: '2024-05-05', debug_end: '2024-04-20' }
        ];

        compareProjects = [
            // 移除 HT2024-005
            { contract_no: 'HT2024-001', process_name: '机加工序A', region: '惠州', base: '惠州', customer: '客户A', ship_plan_date: '2024-04-18', debug_end: '2024-04-03' }, // 延后3天
            { contract_no: 'HT2024-002', process_name: '电装工序B', region: '溧阳', base: '溧阳', customer: '客户B', ship_plan_date: '2024-04-18', debug_end: '2024-04-05' }, // 提前2天
            { contract_no: 'HT2024-003', process_name: '调试工序C', region: '惠州', base: '惠州', customer: '客户C', ship_plan_date: '2024-04-28', debug_end: '2024-04-12' }, // 延后3天
            { contract_no: 'HT2024-004', process_name: '发货工序D', region: '溧阳', base: '溧阳', customer: '客户D', ship_plan_date: '2024-04-30', debug_end: '2024-04-15' },
            // 新增
            { contract_no: 'HT2024-006', process_name: '新机装F', region: '惠州', base: '惠州', customer: '客户F', ship_plan_date: '2024-05-10', debug_end: '2024-04-25' }
        ];
    }

    // 生成唯一键
    const getProjectKey = getProjectIdentity;

    // 构建周次项目映射
    const baseMap = new Map(baseProjects.map(p => [getProjectKey(p), p]));
    const compareMap = new Map(compareProjects.map(p => [getProjectKey(p), p]));

    const added = [];
    const removed = [];
    const changed = [];

    // 找出新增项目（在对比周存在，但在基准周不存在）
    compareProjects.forEach(proj => {
        const key = getProjectKey(proj);
        if (!baseMap.has(key)) {
            added.push({
                contract_no: proj.contract_no,
                process_name: proj.process_name,
                region: proj.region,
                base: proj.base,
                customer: proj.customer,
                change_type: 'added'
            });
        }
    });

    // 找出移除项目（在基准周存在，但在对比周不存在）
    baseProjects.forEach(proj => {
        const key = getProjectKey(proj);
        if (!compareMap.has(key)) {
            removed.push({
                contract_no: proj.contract_no,
                process_name: proj.process_name,
                region: proj.region,
                base: proj.base,
                customer: proj.customer,
                change_type: 'removed'
            });
        }
    });

    // 找出变化项目（都存在，但某些字段有变化）
    baseProjects.forEach(baseProj => {
        const key = getProjectKey(baseProj);
        const compareProj = compareMap.get(key);

        if (compareProj) {
            const nodeChanges = [];

            // 检查各阶段日期变化
            const dateFields = [
                { field: 'design_end', label: 'BOM清单' },
                { field: 'machine_install_start', label: '机装开始' },
                { field: 'machine_install_end', label: '机装完成' },
                { field: 'elec_install_start', label: '电装开始' },
                { field: 'elec_install_end', label: '电装完成' },
                { field: 'debug_end', label: '调试完成' },
                { field: 'ship_plan_date', label: '出货计划' }
            ];

            dateFields.forEach(({ field, label }) => {
                const baseDate = baseProj[field];
                const compareDate = compareProj[field];

                if (baseDate && compareDate && baseDate !== compareDate) {
                    const baseTime = new Date(baseDate).getTime();
                    const compareTime = new Date(compareDate).getTime();
                    const diffDays = Math.round((compareTime - baseTime) / (1000 * 60 * 60 * 24));

                    nodeChanges.push({
                        field: label,
                        fieldName: field,
                        old_date: baseDate,
                        new_date: compareDate,
                        type: diffDays > 0 ? 'delayed' : 'advanced',
                        days: Math.abs(diffDays)
                    });
                }
            });

            if (nodeChanges.length > 0) {
                // 判断整体变化类型（有延后则标记为延后，否则为提前）
                const hasDelayed = nodeChanges.some(n => n.type === 'delayed');
                const hasAdvanced = nodeChanges.some(n => n.type === 'advanced');
                let changeType = 'changed';
                if (hasDelayed && !hasAdvanced) changeType = 'delayed';
                else if (hasAdvanced && !hasDelayed) changeType = 'advanced';

                changed.push({
                    contract_no: baseProj.contract_no,
                    process_name: baseProj.process_name,
                    region: baseProj.region,
                    base: baseProj.base,
                    customer: baseProj.customer,
                    project_key: key,
                    change_type: changeType,
                    old_date: nodeChanges[0].old_date,
                    new_date: nodeChanges[0].new_date,
                    node_changes: nodeChanges
                });
            }
        }
    });

    // 将changed拆分为delayed和advanced，并按合同分组
    const delayedMap = new Map();
    const advancedMap = new Map();

    changed.forEach(item => {
        if (item.node_changes) {
            item.node_changes.forEach(nc => {
                const key = item.project_key;
                const isDelayed = nc.type === 'delayed';
                const targetMap = isDelayed ? delayedMap : advancedMap;

                if (!targetMap.has(key)) {
                    targetMap.set(key, {
                        contract_no: item.contract_no,
                        process_name: item.process_name,
                        region: item.region,
                        base: item.base,
                        customer: item.customer,
                        line: item.line || item.region, // 拉线
                        changes: []
                    });
                }

                targetMap.get(key).changes.push({
                    field: nc.field,
                    oldDate: nc.old_date,
                    newDate: nc.new_date,
                    days: nc.days,
                    type: nc.type
                });
            });
        }
    });

    // 转换为数组
    const delayed = Array.from(delayedMap.values());
    const advanced = Array.from(advancedMap.values());

    const result = {
        base_week: base_week,
        compare_week: compare_week,
        base_project_count: baseProjects.length,
        compare_project_count: compareProjects.length,
        added,
        removed,
        delayed,
        advanced
    };

    success(res, result, '对比成功');
}));

module.exports = router;
