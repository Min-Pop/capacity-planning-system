const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const db = require('../models/database');
const { matchBaseFilter } = require('../utils/baseUtils');

/**
 * 获取项目列表
 * GET /api/projects
 * 支持按基地、周次筛选
 * weekNumber=latest 或不传时，返回"最新周次 + 已移除有合同号历史记录"的合并结果
 */
router.get('/', asyncHandler(async (req, res) => {
    const { base, weekNumber } = req.query;

    // 从数据库获取真实数据（支持周次过滤）
    let projects;
    if (weekNumber && weekNumber !== 'latest') {
        // 指定了具体周次
        projects = db.getAllProjects();
        projects = projects.filter(p => p.week_number === weekNumber);
    } else {
        // 默认：最新周次 + 已移除有合同号历史记录
        projects = db.getProjectsForDashboard('latest');
    }

    // 按基地筛选
    if (base && base !== 'all') {
        projects = projects.filter(p => matchBaseFilter(p.base, base));
    }

    success(res, projects, '获取成功');
}));

/**
 * 获取周次版本列表
 * GET /api/weekly-versions
 */
router.get('/weekly-versions', asyncHandler(async (req, res) => {
    const versions = db.getAllWeeklyVersions();
    // 按周次降序排列
    versions.sort((a, b) => (b.week_number || '').localeCompare(a.week_number || ''));
    success(res, versions, '获取成功');
}));

/**
 * 获取项目详情
 * GET /api/projects/:id
 */
router.get('/:id', asyncHandler(async (req, res) => {
    const project = db.getProjectById(req.params.id);

    if (!project) {
        return error(res, '项目不存在', 404);
    }

    success(res, project, '获取成功');
}));

/**
 * 获取项目历史基线（同一项目多次导入记录）
 * GET /api/projects/:id/history
 */
router.get('/:id/history', asyncHandler(async (req, res) => {
    const project = db.getProjectById(req.params.id);

    if (!project) {
        return error(res, '项目不存在', 404);
    }

    // 获取所有项目，找到同一合同的所有历史版本
    const allProjects = db.getAllProjects();
    const history = allProjects
        .filter(p => p.contract_no === project.contract_no)
        .map(p => ({
            id: p.id,
            week_number: p.week_number,
            imported_at: p.imported_at,
            customer: p.customer,
            region: p.region,
            line: p.line,
            base: p.base,
            contract_no: p.contract_no,
            process_name: p.process_name,
            current_stage: p.current_stage,
            // 关键日期字段
            design_end: p.design_end,
            purchase_end: p.purchase_end,
            machine_install_start: p.machine_install_start,
            machine_install_end: p.machine_install_end,
            elec_install_start: p.elec_install_start,
            elec_install_end: p.elec_install_end,
            debug_start: p.debug_start,
            debug_end: p.debug_end,
            ship_plan_date: p.ship_plan_date,
        }));

    success(res, history, '获取成功');
}));

module.exports = router;
