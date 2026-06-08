/**
 * 导出功能路由模块
 * 提供Excel、图片等导出API
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

// 检查ExcelJS是否可用
let ExcelJS;
try {
    ExcelJS = require('exceljs');
} catch (e) {
    // ExcelJS未安装，使用XLSX作为备选
}

// ==================== 周报导出（简化版）====================

/**
 * 导出周报 - 直接导出当前对比数据
 * POST /api/export/weekly-report
 */
router.post('/weekly-report', asyncHandler(async (req, res) => {
    const { baseWeek, compareWeek, changes } = req.body;

    if (!baseWeek || !changes) {
        return error(res, '缺少必要参数', 400);
    }

    const XLSX = require('xlsx');

    // 准备数据
    const data = [];

    // 新增项目
    (changes.added || []).forEach(item => {
        data.push({
            '类型': '新增',
            '客户': item.customer || '-',
            '基地': item.base || '-',
            '区域': item.region || '-',
            '合同号': item.contract_no || '-',
            '项目名称': item.process_name || '-',
            '变化节点': '新增项目',
            '原日期': '',
            '新日期': item.ship_plan_date || '',
            '变化天数': ''
        });
    });

    // 移除项目
    (changes.removed || []).forEach(item => {
        data.push({
            '类型': '移除',
            '客户': item.customer || '-',
            '基地': item.base || '-',
            '区域': item.region || '-',
            '合同号': item.contract_no || '-',
            '项目名称': item.process_name || '-',
            '变化节点': '移除项目',
            '原日期': item.ship_plan_date || '',
            '新日期': '',
            '变化天数': ''
        });
    });

    // 变化项目
    (changes.changed || []).forEach(item => {
        if (item.node_changes) {
            item.node_changes.forEach(node => {
                const days = node.days || 0;
                data.push({
                    '类型': node.type === 'delayed' ? '延后' : '提前',
                    '客户': item.customer || '-',
                    '基地': item.base || '-',
                    '区域': item.region || '-',
                    '合同号': item.contract_no || '-',
                    '项目名称': item.process_name || '-',
                    '变化节点': node.field || '',
                    '原日期': node.old_date || '',
                    '新日期': node.new_date || '',
                    '变化天数': days > 0 ? `${days}天` : ''
                });
            });
        }
    });

    // 创建工作簿
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(data);

    // 设置列宽
    ws['!cols'] = [
        { wch: 8 },   // 类型
        { wch: 12 },  // 客户
        { wch: 10 },  // 基地
        { wch: 12 },  // 区域
        { wch: 15 },  // 合同号
        { wch: 20 },  // 项目名称
        { wch: 12 },  // 变化节点
        { wch: 12 },  // 原日期
        { wch: 12 },  // 新日期
        { wch: 10 }   // 变化天数
    ];

    XLSX.utils.book_append_sheet(wb, ws, '周报对比');

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    const filename = `周报对比_${baseWeek}.xlsx`;

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.send(buffer);
}));

module.exports = router;
