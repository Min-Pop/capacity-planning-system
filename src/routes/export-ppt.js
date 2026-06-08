/**
 * PPT导出路由
 * 提供PPT导出相关的API端点
 */
const express = require('express');
const router = express.Router();
const pptService = require('../services/export/ppt');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

/**
 * POST /api/export/ppt
 * 导出PPT文件
 *
 * 请求体：
 * {
 *   template: 'weeklyReport' | 'capacityReport',
 *   data: { ... },
 *   charts: {
 *     trend: 'base64...',
 *     manpower: 'base64...',
 *     phase: 'base64...'
 *   }
 * }
 */
router.post('/ppt', asyncHandler(async (req, res) => {
    const { template, data, charts } = req.body;

    // 参数验证
    if (!template) {
        return error(res, '请指定模板类型', 400);
    }

    if (!data) {
        return error(res, '缺少数据参数', 400);
    }

    let pptx;
    let fileName;
    const dateStr = new Date().toISOString().slice(0, 10);

    // 根据模板类型生成不同的PPT
    switch (template) {
        case 'weeklyReport':
            pptx = await pptService.exportWeeklyReport(data, charts || {});
            fileName = '周报_' + (data.week_number || dateStr) + '.pptx';
            break;

        case 'capacityReport':
            pptx = await pptService.exportCapacityReport(data, charts || {});
            const startDate = data.dateRange?.start || dateStr;
            const endDate = data.dateRange?.end || dateStr;
            fileName = '产能分析报告_' + startDate + '_' + endDate + '.pptx';
            break;

        default:
            return error(res, '未知的模板类型，支持的模板：weeklyReport, capacityReport', 400);
    }

    // 设置响应头
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', 'attachment; filename="' + encodeURIComponent(fileName) + '"');
    res.setHeader('Cache-Control', 'no-cache');

    // 生成并发送文件
    await pptx.write(res);
    res.end();
}));

/**
 * GET /api/export/ppt/templates
 * 获取可用的PPT模板列表
 */
router.get('/ppt/templates', (req, res) => {
    success(res, [
        {
            id: 'weeklyReport',
            name: '周报模板',
            description: '适用于周例会汇报，包含关键指标、变化趋势、重点关注',
            pages: ['标题页', '关键指标', '变化趋势', '变更明细', '重点关注'],
            icon: '📋'
        },
        {
            id: 'capacityReport',
            name: '产能分析模板',
            description: '适用于月度产能分析，包含人力缺口、阶段分布、建议措施',
            pages: ['标题页', '产能概况', '人力分析', '阶段分布', '建议措施'],
            icon: '📊'
        }
    ], '获取成功');
});

/**
 * GET /api/export/ppt/preview/:template
 * 获取PPT模板预览信息
 */
router.get('/ppt/preview/:template', (req, res) => {
    const { template } = req.params;

    const previews = {
        weeklyReport: {
            title: '产能规划周报',
            colors: {
                primary: '003366',
                accent: '00D4FF'
            },
            sampleData: {
                summary: {
                    changed_projects: 5,
                    new_projects: 3,
                    advanced_nodes: 8,
                    delayed_nodes: 2
                }
            }
        },
        capacityReport: {
            title: '产能规划分析报告',
            colors: {
                primary: '003366',
                accent: '00D4FF'
            },
            sampleData: {
                overview: {
                    total_projects: 25,
                    total_capacity: 1200,
                    manpower_gap: 15,
                    saturation: 85
                }
            }
        }
    };

    const preview = previews[template];
    if (!preview) {
        return error(res, '模板不存在', 404);
    }

    success(res, preview, '获取成功');
});

module.exports = router;
