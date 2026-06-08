/**
 * 图表数据路由模块
 * 处理图表数据查询和配置
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const db = require('../models/database');
const { matchBaseFilter } = require('../utils/baseUtils');
const { inferMachineType } = require('../services/machineType/matcher');

/**
 * GET /api/chart/data
 * 获取图表数据
 */
router.get('/data', asyncHandler(async (req, res) => {
    const { datasetId, dimensions = [], measures = [], filters = '{}' } = req.query;

    if (datasetId !== 'ds_projects') {
        return error(res, '数据集不存在', 404);
    }

    // 解析参数
    const dims = Array.isArray(dimensions) ? dimensions : [dimensions].filter(Boolean);
    const meas = Array.isArray(measures) ? measures : [measures].filter(Boolean);

    let filts = {};
    try {
        filts = JSON.parse(filters || '{}');
    } catch (e) {
        return error(res, 'filters 参数格式错误，必须是有效的 JSON 字符串', 400);
    }

    let projects = db.getAllProjects();

    // 应用过滤器
    if (filts.base && filts.base !== 'all') {
        projects = projects.filter(p => matchBaseFilter(p.base, filts.base));
    }
    if (filts.weekNumber) {
        projects = projects.filter(p => p.week_number === filts.weekNumber);
    }
    if (filts.stage && filts.stage !== 'all') {
        projects = projects.filter(p => p.current_stage === filts.stage);
    }

    // 聚合数据
    const data = aggregateData(projects, dims, meas);

    success(res, {
        dimensions: dims,
        measures: meas,
        data
    }, '获取成功');
}));

/**
 * POST /api/chart/config
 * 保存图表配置
 */
router.post('/config', asyncHandler(async (req, res) => {
    const config = req.body;
    // 这里可以保存到数据库
    success(res, { message: '图表配置保存成功', id: config.id }, '保存成功');
}));

/**
 * GET /api/chart/configs
 * 获取图表配置列表
 */
router.get('/configs', asyncHandler(async (req, res) => {
    success(res, [], '获取成功');
}));

/**
 * 解析维度值
 */
function resolveDimensionValue(item, dimension) {
    if (dimension === 'machine_type') {
        const inferred = inferMachineType(item.process_name || item.machine_type || item.project_name || '');
        return item.machine_type || inferred.machineType || '其他';
    }

    return item[dimension] || '未指定';
}

/**
 * 聚合数据
 */
function aggregateData(data, dimensions, measures) {
    if (dimensions.length === 0) {
        const row = {};
        measures.forEach(m => {
            row[m] = data.length;
        });
        return [row];
    }

    // 按维度分组
    const groups = {};

    data.forEach(item => {
        const key = dimensions.map(d => resolveDimensionValue(item, d)).join('|');
        if (!groups[key]) {
            groups[key] = { _count: 0, _items: [] };
            dimensions.forEach(d => {
                groups[key][d] = resolveDimensionValue(item, d);
            });
        }
        groups[key]._count++;
        groups[key]._items.push(item);
    });

    // 计算度量
    const result = Object.values(groups).map(group => {
        const row = {};
        dimensions.forEach(d => {
            row[d] = group[d];
        });
        measures.forEach(m => {
            if (m === 'quantity') {
                row[m] = group._count;
            } else if (m === 'ship_quantity') {
                row[m] = group._items.reduce((sum, p) => sum + (parseInt(p.ship_quantity) || 0), 0);
            } else {
                row[m] = group._count;
            }
        });
        return row;
    });

    return result;
}

module.exports = router;
