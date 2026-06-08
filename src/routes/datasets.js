/**
 * 数据集路由模块
 * 处理数据集字段配置和查询
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { success, error } = require('../utils/response');
const db = require('../models/database');
const { matchBaseFilter } = require('../utils/baseUtils');
const { inferMachineType } = require('../services/machineType/matcher');

/**
 * 项目字段定义
 */
const PROJECT_FIELDS = [
    { key: 'id', name: 'ID', type: 'number', role: 'dimension', hidden: true },
    { key: 'contract_no', name: '合同号', type: 'string', role: 'dimension' },
    { key: 'process_name', name: '工序名称', type: 'string', role: 'dimension' },
    { key: 'machine_type', name: '机型', type: 'string', role: 'dimension' },
    { key: 'region', name: '区域/拉线', type: 'string', role: 'dimension' },
    { key: 'base', name: '基地', type: 'string', role: 'dimension' },
    { key: 'customer', name: '客户', type: 'string', role: 'dimension' },
    { key: 'current_stage', name: '当前阶段', type: 'string', role: 'dimension' },
    { key: 'design_start', name: '设计开始', type: 'date', role: 'dimension' },
    { key: 'design_end', name: '设计完成', type: 'date', role: 'dimension' },
    { key: 'purchase_end', name: '采购完成', type: 'date', role: 'dimension' },
    { key: 'material_end', name: '发料完成', type: 'date', role: 'dimension' },
    { key: 'machine_install_start', name: '机装开始', type: 'date', role: 'dimension' },
    { key: 'machine_install_end', name: '机装完成', type: 'date', role: 'dimension' },
    { key: 'elec_install_start', name: '电装开始', type: 'date', role: 'dimension' },
    { key: 'elec_install_end', name: '电装完成', type: 'date', role: 'dimension' },
    { key: 'debug_end', name: '调试完成', type: 'date', role: 'dimension' },
    { key: 'ship_ready_date', name: '满足发货时间', type: 'date', role: 'dimension' },
    { key: 'ship_plan_date', name: '计划发货时间', type: 'date', role: 'dimension' },
    { key: 'ship_quantity', name: '发货数量', type: 'number', role: 'measure' },
    { key: 'quantity', name: '数量', type: 'number', role: 'measure' },
    { key: 'week_number', name: '周次', type: 'string', role: 'dimension' },
    { key: 'imported_at', name: '导入时间', type: 'date', role: 'dimension' }
];

/**
 * GET /api/datasets
 * 获取数据集列表
 */
router.get('/', asyncHandler(async (req, res) => {
    success(res, [
        {
            id: 'ds_projects',
            name: '项目交付计划',
            description: '项目交付计划数据',
            recordCount: db.getProjectsForPlanning('latest').length,
            fields: PROJECT_FIELDS
        }
    ]);
}));

/**
 * GET /api/datasets/:id
 * 获取单个数据集信息
 */
router.get('/:id', asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    if (id === 'ds_projects') {
        success(res, {
            id: 'ds_projects',
            name: '项目交付计划',
            description: '项目交付计划数据',
            recordCount: db.getProjectsForPlanning('latest').length,
            fields: PROJECT_FIELDS
        });
    } else {
        error(res, '数据集不存在', 404);
    }
}));

/**
 * GET /api/datasets/:id/fields
 * 获取数据集字段列表
 */
router.get('/:id/fields', asyncHandler(async (req, res) => {
    const { id } = req.params;
    
    if (id === 'ds_projects') {
        success(res, PROJECT_FIELDS);
    } else {
        error(res, '数据集不存在', 404);
    }
}));

/**
 * POST /api/datasets/:id/fields
 * 保存数据集字段配置
 */
router.post('/:id/fields', asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { fields } = req.body;
    
    if (id === 'ds_projects') {
        // 这里可以保存字段配置到数据库
        success(res, { message: '字段配置保存成功', fields });
    } else {
        error(res, '数据集不存在', 404);
    }
}));

/**
 * POST /api/datasets/:id/query
 * 查询数据集数据
 */
router.post('/:id/query', asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { dimensions = [], measures = [], filters = {} } = req.body;
    
    if (id !== 'ds_projects') {
        return error(res, '数据集不存在', 404);
    }
    
    let projects = db.getProjectsForPlanning(filters.weekNumber || 'latest');
    
    // 应用过滤器
    if (filters.base && filters.base !== 'all') {
        projects = projects.filter(p => matchBaseFilter(p.base, filters.base));
    }
    if (filters.stage && filters.stage !== 'all') {
        projects = projects.filter(p => p.current_stage === filters.stage);
    }
    
    // 聚合数据
    const result = aggregateData(projects, dimensions, measures);
    
    success(res, {
        dimensions,
        measures,
        data: result
    });
}));

/**
 * 聚合数据
 */
function resolveDimensionValue(item, dimension) {
    if (dimension === 'machine_type') {
        const inferred = inferMachineType(item.process_name || item.machine_type || item.project_name || '');
        return item.machine_type || inferred.machineType || '其他';
    }

    return item[dimension] || '未指定';
}

function aggregateData(data, dimensions, measures) {
    if (dimensions.length === 0) {
        // 无维度，直接计算度量
        const row = {};
        measures.forEach(m => {
            if (m === 'quantity') {
                row[m] = data.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
            } else if (m === 'ship_quantity') {
                row[m] = data.reduce((sum, p) => sum + (parseInt(p.ship_quantity) || 0), 0);
            } else {
                row[m] = data.length;
            }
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
                row[m] = group._items.reduce((sum, p) => sum + (Number(p.quantity) || 0), 0);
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
