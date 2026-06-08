/**
 * Excel导出服务
 * 支持产能趋势报告、周报、人力分析等多种模板的导出
 * 优先使用ExcelJS，如不可用则使用xlsx作为备选
 */
let ExcelJS;
let XLSX;

try {
    ExcelJS = require('exceljs');
} catch (e) {
    // ExcelJS未安装，将使用xlsx库作为备选
}

XLSX = require('xlsx');
const { query, get } = require('../../models/database');

class ExcelExportService {
    constructor() {
        // 导出模板定义
        this.templates = [
            {
                id: 'capacityTrend',
                name: '产能趋势报告',
                description: '包含各阶段机台数趋势、人力需求分析的完整报告',
                icon: '📊'
            },
            {
                id: 'weeklyReport',
                name: '周报数据',
                description: '项目关键节点变化追踪周报',
                icon: '📋'
            },
            {
                id: 'manpowerAnalysis',
                name: '人力分析报告',
                description: '各部门人力需求与缺口分析',
                icon: '👥'
            },
            {
                id: 'departmentStats',
                name: '部门统计报告',
                description: '生产部、研发部、采购物料部统计数据',
                icon: '🏭'
            }
        ];
        
        this.useExcelJS = !!ExcelJS;
    }

    /**
     * 获取可用导出模板列表
     */
    getTemplates() {
        return this.templates;
    }

    /**
     * 根据模板ID执行导出
     * @param {string} templateId - 模板ID
     * @param {Object} options - 导出选项
     * @returns {Promise<Workbook|Buffer>}
     */
    async exportByTemplate(templateId, options = {}) {
        switch (templateId) {
            case 'capacityTrend':
                return this.exportCapacityTrend(options);
            case 'weeklyReport':
                return this.exportWeeklyReport(options);
            case 'manpowerAnalysis':
                return this.exportManpowerAnalysis(options);
            case 'departmentStats':
                return this.exportDepartmentStats(options);
            default:
                throw new Error(`未知的导出模板: ${templateId}`);
        }
    }

    /**
     * 导出产能趋势报告
     */
    async exportCapacityTrend(options = {}) {
        const { dateRange = {}, filters = {} } = options;
        const { startDate, endDate } = dateRange;

        const capacityData = await this.fetchCapacityData(startDate, endDate, filters);
        const stats = this.calculateStats(capacityData);

        if (this.useExcelJS) {
            return this._exportCapacityTrendExcelJS(stats, capacityData);
        } else {
            return this._exportCapacityTrendXLSX(stats, capacityData);
        }
    }

    /**
     * 使用ExcelJS导出产能趋势报告
     */
    async _exportCapacityTrendExcelJS(stats, capacityData) {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = '产能规划系统';
        workbook.created = new Date();

        // Sheet1: 概览
        const summarySheet = workbook.addWorksheet('概览');
        this._createSummarySheetExcelJS(summarySheet, stats);

        // Sheet2: 明细数据
        const detailSheet = workbook.addWorksheet('明细数据');
        this._createCapacityDetailSheetExcelJS(detailSheet, capacityData);

        // Sheet3: 人力需求
        const manpowerSheet = workbook.addWorksheet('人力需求');
        await this._createManpowerSheetExcelJS(manpowerSheet, capacityData);

        return workbook;
    }

    /**
     * 使用XLSX导出产能趋势报告
     */
    _exportCapacityTrendXLSX(stats, capacityData) {
        const wb = XLSX.utils.book_new();

        // Sheet1: 概览
        const summaryData = [
            ['产能趋势报告'],
            [`生成时间: ${new Date().toLocaleString('zh-CN')}`],
            [],
            ['统计项', '数值'],
            ['总项目数', stats.totalProjects],
            ['平均日产量', stats.avgDailyProduction],
            ['设计阶段', stats.designCount],
            ['机装阶段', stats.machineCount],
            ['电装阶段', stats.elecCount],
            ['调试阶段', stats.debugCount],
            ['最大产能日期', stats.maxCapacityDate],
            ['最大产能', stats.maxCapacity]
        ];
        const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, ws1, '概览');

        // Sheet2: 明细数据
        const detailData = [
            ['日期', '设计阶段', '采购阶段', '发料阶段', '机装阶段', '电装阶段', '调试阶段', '发货阶段', '总计']
        ];
        capacityData.forEach(row => {
            detailData.push([
                row.date,
                row.design_count || row.design || 0,
                row.purchase_count || row.purchase || 0,
                row.material_issue_count || row.material || 0,
                row.machine_install_count || row.machine || 0,
                row.elec_install_count || row.elec || 0,
                row.debug_count || row.debug || 0,
                row.ship_count || row.ship || 0,
                row.total_count || row.total || 0
            ]);
        });
        const ws2 = XLSX.utils.aoa_to_sheet(detailData);
        XLSX.utils.book_append_sheet(wb, ws2, '明细数据');

        return wb;
    }

    /**
     * 导出周报数据
     * 支持从数据库查询或使用传入的数据直接导出
     */
    async exportWeeklyReport(options = {}) {
        const { weekNumber, data } = options;

        if (!weekNumber) {
            throw new Error('请提供周次参数');
        }

        // 如果传入了数据，直接使用（前端对比后的数据）
        if (data && data.changes) {
            return this._exportWeeklyReportFromData(weekNumber, data);
        }

        // 否则从数据库查询
        const report = await get(`
            SELECT week_number, base_week, compare_week, summary, generated_at 
            FROM weekly_reports 
            WHERE week_number = ?
        `, [weekNumber]);

        if (!report) {
            throw new Error(`周报不存在: ${weekNumber}`);
        }

        const summary = JSON.parse(report.summary || '{}');
        const changes = await query(`
            SELECT * FROM node_changes 
            WHERE week_number = ? 
            ORDER BY region, contract_no, node_name
        `, [weekNumber]);

        if (this.useExcelJS) {
            return this._exportWeeklyReportExcelJS(report, summary, changes);
        } else {
            return this._exportWeeklyReportXLSX(report, summary, changes);
        }
    }

    /**
     * 使用传入的数据直接导出周报（无需数据库）
     */
    _exportWeeklyReportFromData(weekNumber, data) {
        const { added = [], removed = [], changed = [] } = data.changes || {};
        
        // 构建报表数据
        const report = {
            week_number: weekNumber,
            base_week: data.base_week || weekNumber,
            compare_week: data.compare_week || '',
            generated_at: new Date().toISOString()
        };

        // 计算统计
        const summary = {
            added: added.length,
            removed: removed.length,
            changed: changed.length,
            total: added.length + removed.length + changed.length
        };

        // 转换 changes 格式
        const changes = [];
        
        // 处理新增项目
        added.forEach(item => {
            changes.push({
                contract_no: item.contract_no,
                customer: item.customer,
                region: item.region,
                process_name: item.process_name,
                node_name: '新增项目',
                change_type: 'added',
                old_date: '',
                new_date: item.ship_plan_date || ''
            });
        });

        // 处理移除项目
        removed.forEach(item => {
            changes.push({
                contract_no: item.contract_no,
                customer: item.customer,
                region: item.region,
                process_name: item.process_name,
                node_name: '移除项目',
                change_type: 'removed',
                old_date: item.ship_plan_date || '',
                new_date: ''
            });
        });

        // 处理变化项目
        changed.forEach(item => {
            if (item.node_changes) {
                item.node_changes.forEach(node => {
                    changes.push({
                        contract_no: item.contract_no,
                        customer: item.customer,
                        region: item.region,
                        process_name: item.process_name,
                        node_name: node.field || '',
                        change_type: node.type || '',
                        old_date: node.old_date || '',
                        new_date: node.new_date || ''
                    });
                });
            }
        });

        if (this.useExcelJS) {
            return this._exportWeeklyReportExcelJS(report, summary, changes);
        } else {
            return this._exportWeeklyReportXLSX(report, summary, changes);
        }
    }

    /**
     * 使用ExcelJS导出周报
     */
    _exportWeeklyReportExcelJS(report, summary, changes) {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = '产能规划系统';
        workbook.created = new Date();

        const summarySheet = workbook.addWorksheet('统计概览');
        this._createWeeklySummarySheetExcelJS(summarySheet, report, summary);

        const detailSheet = workbook.addWorksheet('变更明细');
        this._createWeeklyDetailSheetExcelJS(detailSheet, changes);

        const newProjectsSheet = workbook.addWorksheet('新增项目');
        this._createNewProjectsSheetExcelJS(newProjectsSheet, changes);

        return workbook;
    }

    /**
     * 使用XLSX导出周报
     */
    _exportWeeklyReportXLSX(report, summary, changes) {
        const wb = XLSX.utils.book_new();

        // Sheet1: 统计概览
        const summaryData = [
            ['周报统计概览'],
            ['周次', report.week_number],
            ['变更项目数', summary.changed_projects || 0],
            ['新增项目数', summary.new_projects || 0],
            ['提前节点数', summary.advanced_nodes || 0],
            ['延后节点数', summary.delayed_nodes || 0],
            ['总变化节点数', summary.total_nodes_changed || 0]
        ];
        const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, ws1, '统计概览');

        // Sheet2: 变更明细
        const detailData = [['区域', '合同号', '项目名称', '节点名称', '原日期', '新日期', '变化类型', '变化天数']];
        const changedNodes = changes.filter(c => c.old_value);
        changedNodes.forEach(change => {
            detailData.push([
                change.region || '未分类',
                change.contract_no,
                change.project_name,
                change.node_name,
                change.old_value || '-',
                change.new_value || '-',
                change.change_type,
                change.days_changed || 0
            ]);
        });
        const ws2 = XLSX.utils.aoa_to_sheet(detailData);
        XLSX.utils.book_append_sheet(wb, ws2, '变更明细');

        // Sheet3: 新增项目
        const newProjects = changes.filter(c => !c.old_value);
        const newData = [['区域', '合同号', '项目名称', '节点名称', '计划日期']];
        newProjects.forEach(change => {
            newData.push([
                change.region || '未分类',
                change.contract_no,
                change.project_name,
                change.node_name,
                change.new_value
            ]);
        });
        const ws3 = XLSX.utils.aoa_to_sheet(newData);
        XLSX.utils.book_append_sheet(wb, ws3, '新增项目');

        return wb;
    }

    /**
     * 导出人力分析报告
     */
    async exportManpowerAnalysis(options = {}) {
        const { dateRange = {}, department } = options;
        const { startDate, endDate } = dateRange;

        const manpowerData = await this.fetchManpowerData(startDate, endDate, department);

        if (this.useExcelJS) {
            return this._exportManpowerAnalysisExcelJS(manpowerData, department);
        } else {
            return this._exportManpowerAnalysisXLSX(manpowerData, department);
        }
    }

    /**
     * 使用ExcelJS导出人力分析
     */
    _exportManpowerAnalysisExcelJS(data, department) {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = '产能规划系统';
        workbook.created = new Date();

        const summarySheet = workbook.addWorksheet('人力概览');
        this._createManpowerSummarySheetExcelJS(summarySheet, data);

        const gapSheet = workbook.addWorksheet('缺口明细');
        this._createManpowerGapSheetExcelJS(gapSheet, data);

        if (!department) {
            const deptSheet = workbook.addWorksheet('部门统计');
            this._createDepartmentSummarySheetExcelJS(deptSheet, data);
        }

        return workbook;
    }

    /**
     * 使用XLSX导出人力分析
     */
    _exportManpowerAnalysisXLSX(data, department) {
        const wb = XLSX.utils.book_new();

        // 计算汇总
        let totalRequired = 0, totalCurrent = 0, totalGap = 0, count = 0;
        data.forEach(dept => {
            dept.dates.forEach(item => {
                totalRequired += item.required;
                totalCurrent += item.current;
                totalGap += item.gap;
                count++;
            });
        });
        const avgUtilization = count > 0 ? Math.round((totalRequired / totalCurrent) * 100) : 0;

        // Sheet1: 人力概览
        const summaryData = [
            ['人力分析报告'],
            ['统计项', '数值'],
            ['总需求人数', Math.round(totalRequired)],
            ['现有总人数', totalCurrent],
            ['总缺口人数', Math.round(totalGap)],
            ['平均利用率', `${avgUtilization}%`]
        ];
        const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(wb, ws1, '人力概览');

        // Sheet2: 缺口明细
        const detailData = [['日期', '部门', '阶段', '岗位', '机台数', '需求人数', '现有人数', '缺口', '状态']];
        data.forEach(dept => {
            dept.dates.forEach(item => {
                detailData.push([
                    item.date, item.department, item.stage, item.job_type,
                    item.machine_count, item.required, item.current, item.gap, item.status
                ]);
            });
        });
        const ws2 = XLSX.utils.aoa_to_sheet(detailData);
        XLSX.utils.book_append_sheet(wb, ws2, '缺口明细');

        return wb;
    }

    /**
     * 导出部门统计报告
     */
    async exportDepartmentStats(options = {}) {
        const { dateRange = {} } = options;
        const { startDate, endDate } = dateRange;

        const productionData = await this.fetchDepartmentData('production', startDate, endDate);
        const rdData = await this.fetchDepartmentData('rd', startDate, endDate);
        const procurementData = await this.fetchDepartmentData('procurement', startDate, endDate);

        if (this.useExcelJS) {
            return this._exportDepartmentStatsExcelJS(productionData, rdData, procurementData);
        } else {
            return this._exportDepartmentStatsXLSX(productionData, rdData, procurementData);
        }
    }

    /**
     * 使用ExcelJS导出部门统计
     */
    _exportDepartmentStatsExcelJS(productionData, rdData, procurementData) {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = '产能规划系统';
        workbook.created = new Date();

        const prodSheet = workbook.addWorksheet('生产部');
        this._createProductionSheetExcelJS(prodSheet, productionData);

        const rdSheet = workbook.addWorksheet('研发部');
        this._createRDSheetExcelJS(rdSheet, rdData);

        const procSheet = workbook.addWorksheet('采购物料部');
        this._createProcurementSheetExcelJS(procSheet, procurementData);

        return workbook;
    }

    /**
     * 使用XLSX导出部门统计
     */
    _exportDepartmentStatsXLSX(productionData, rdData, procurementData) {
        const wb = XLSX.utils.book_new();

        // 生产部
        const prodData = [['日期', '机装数', '电装数', '调试数', '电工需求', '电工缺口', '钳工需求', '钳工缺口']];
        productionData.forEach(row => {
            const elecNeed = Math.round((row.machine_install_count || 0) * 0.5 + (row.elec_install_count || 0) * 1.5 + (row.debug_count || 0) * 0.5);
            const fitterNeed = Math.round((row.machine_install_count || 0) * 1.5 + (row.debug_count || 0) * 0.5);
            prodData.push([
                row.date, row.machine_install_count || 0, row.elec_install_count || 0, row.debug_count || 0,
                elecNeed, 150 - elecNeed, fitterNeed, 200 - fitterNeed
            ]);
        });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(prodData), '生产部');

        // 研发部
        const rdDataSheet = [['日期', '设计数', '调试数', '机械需求', '机械缺口', '电气需求', '电气缺口']];
        rdData.forEach(row => {
            const meNeed = Math.round((row.design_count || 0) * 0.3 + (row.debug_count || 0) * 0.2);
            const eeNeed = Math.round((row.design_count || 0) * 0.2 + (row.debug_count || 0) * 0.2);
            rdDataSheet.push([
                row.date, row.design_count || 0, row.debug_count || 0,
                meNeed, 20 - meNeed, eeNeed, 15 - eeNeed
            ]);
        });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rdDataSheet), '研发部');

        // 采购物料部
        const maxCapacity = 80;
        const procData = [['日期', '采购数', '来料数', '总计', '最大负荷', '利用率(%)', '是否超载']];
        procurementData.forEach(row => {
            const total = (row.purchase_count || 0) + (row.material_issue_count || 0);
            const utilization = Math.round((total / maxCapacity) * 100);
            procData.push([
                row.date, row.purchase_count || 0, row.material_issue_count || 0,
                total, maxCapacity, utilization, total > maxCapacity ? '是' : '否'
            ]);
        });
        XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(procData), '采购物料部');

        return wb;
    }

    // ==================== ExcelJS Sheet创建方法 ====================

    _createSummarySheetExcelJS(sheet, stats) {
        sheet.mergeCells('A1:F1');
        const titleCell = sheet.getCell('A1');
        titleCell.value = '产能趋势报告';
        titleCell.font = { size: 18, bold: true, color: { argb: '0066CC' } };
        titleCell.alignment = { horizontal: 'center' };
        sheet.getRow(1).height = 30;

        sheet.mergeCells('A2:F2');
        const timeCell = sheet.getCell('A2');
        timeCell.value = `生成时间: ${new Date().toLocaleString('zh-CN')}`;
        timeCell.font = { size: 11, color: { argb: '666666' } };
        timeCell.alignment = { horizontal: 'center' };

        sheet.addRow([]);
        sheet.addRow(['统计项', '数值', '', '统计项', '数值', '']);
        
        const statsRows = [
            ['总项目数', stats.totalProjects, '', '平均日产量', stats.avgDailyProduction],
            ['设计阶段', stats.designCount, '', '机装阶段', stats.machineCount],
            ['电装阶段', stats.elecCount, '', '调试阶段', stats.debugCount],
            ['最大产能日期', stats.maxCapacityDate, '', '最大产能', stats.maxCapacity],
        ];
        
        statsRows.forEach(row => sheet.addRow(row));

        for (let i = 4; i <= 8; i++) {
            const row = sheet.getRow(i);
            row.getCell(1).font = { bold: true };
            row.getCell(2).font = { color: { argb: '0066CC' } };
            row.getCell(4).font = { bold: true };
            row.getCell(5).font = { color: { argb: '0066CC' } };
        }

        sheet.columns = [
            { width: 15 }, { width: 15 }, { width: 5 },
            { width: 15 }, { width: 15 }, { width: 5 }
        ];
    }

    _createCapacityDetailSheetExcelJS(sheet, data) {
        sheet.columns = [
            { header: '日期', key: 'date', width: 15 },
            { header: '设计阶段', key: 'design', width: 12 },
            { header: '采购阶段', key: 'purchase', width: 12 },
            { header: '发料阶段', key: 'material', width: 12 },
            { header: '机装阶段', key: 'machine', width: 12 },
            { header: '电装阶段', key: 'elec', width: 12 },
            { header: '调试阶段', key: 'debug', width: 12 },
            { header: '发货阶段', key: 'ship', width: 12 },
            { header: '总计', key: 'total', width: 12 }
        ];

        data.forEach(row => {
            sheet.addRow({
                date: row.date,
                design: row.design_count || row.design || 0,
                purchase: row.purchase_count || row.purchase || 0,
                material: row.material_issue_count || row.material || 0,
                machine: row.machine_install_count || row.machine || 0,
                elec: row.elec_install_count || row.elec || 0,
                debug: row.debug_count || row.debug || 0,
                ship: row.ship_count || row.ship || 0,
                total: row.total_count || row.total || 0
            });
        });

        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
        headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0066CC' } };
        headerRow.alignment = { horizontal: 'center' };

        sheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                row.alignment = { horizontal: 'center' };
                if (rowNumber % 2 === 0) {
                    row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F5F5F5' } };
                }
            }
        });

        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    async _createManpowerSheetExcelJS(sheet, capacityData) {
        const configs = await query('SELECT * FROM manpower_config ORDER BY id');

        const columns = [
            { header: '日期', key: 'date', width: 15 },
            { header: '机台数', key: 'machine', width: 12 },
            { header: '电工需求', key: 'elec_need', width: 12 },
            { header: '电工现有', key: 'elec_current', width: 12 },
            { header: '电工缺口', key: 'elec_gap', width: 12 },
            { header: '钳工需求', key: 'fitter_need', width: 12 },
            { header: '钳工现有', key: 'fitter_current', width: 12 },
            { header: '钳工缺口', key: 'fitter_gap', width: 12 }
        ];
        sheet.columns = columns;

        const machineElecRatio = configs.find(c => c.stage_code === 'machine')?.manpower_per_machine || 0.5;
        const machineFitterRatio = configs.find(c => c.stage_code === 'machine')?.manpower_per_machine_fitter || 1.5;
        const elecElecRatio = configs.find(c => c.stage_code === 'elec')?.manpower_per_machine || 1.5;
        const debugElecRatio = configs.find(c => c.stage_code === 'debug')?.manpower_per_machine || 0.5;
        const debugFitterRatio = configs.find(c => c.stage_code === 'debug')?.manpower_per_machine_fitter || 0.5;

        const currentElec = 150;
        const currentFitter = 200;

        capacityData.forEach(row => {
            const machineCount = row.machine_install_count || row.machine || 0;
            const elecCount = row.elec_install_count || row.elec || 0;
            const debugCount = row.debug_count || row.debug || 0;

            const elecNeed = Math.round(machineCount * machineElecRatio + elecCount * elecElecRatio + debugCount * debugElecRatio);
            const fitterNeed = Math.round(machineCount * machineFitterRatio + debugCount * debugFitterRatio);

            sheet.addRow({
                date: row.date,
                machine: machineCount + elecCount + debugCount,
                elec_need: elecNeed,
                elec_current: currentElec,
                elec_gap: currentElec - elecNeed,
                fitter_need: fitterNeed,
                fitter_current: currentFitter,
                fitter_gap: currentFitter - fitterNeed
            });
        });

        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
        headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0066CC' } };

        sheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                const elecGap = row.getCell('elec_gap').value;
                const fitterGap = row.getCell('fitter_gap').value;
                
                if (elecGap < 0) row.getCell('elec_gap').font = { color: { argb: 'FF0000' }, bold: true };
                else row.getCell('elec_gap').font = { color: { argb: '00AA00' } };
                
                if (fitterGap < 0) row.getCell('fitter_gap').font = { color: { argb: 'FF0000' }, bold: true };
                else row.getCell('fitter_gap').font = { color: { argb: '00AA00' } };
            }
        });

        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    _createWeeklySummarySheetExcelJS(sheet, report, summary) {
        sheet.mergeCells('A1:D1');
        const titleCell = sheet.getCell('A1');
        titleCell.value = `周报 - ${report.week_number}`;
        titleCell.font = { size: 18, bold: true, color: { argb: '0066CC' } };
        titleCell.alignment = { horizontal: 'center' };

        sheet.addRow([]);
        sheet.addRow(['统计项', '数值', '', '']);
        sheet.addRow(['变更项目数', summary.changed_projects || 0, '', '']);
        sheet.addRow(['新增项目数', summary.new_projects || 0, '', '']);
        sheet.addRow(['提前节点数', summary.advanced_nodes || 0, '', '']);
        sheet.addRow(['延后节点数', summary.delayed_nodes || 0, '', '']);
        sheet.addRow(['总变化节点数', summary.total_nodes_changed || 0, '', '']);

        for (let i = 3; i <= 8; i++) {
            const row = sheet.getRow(i);
            row.getCell(1).font = { bold: true };
            row.getCell(2).font = { color: { argb: '0066CC' }, bold: true };
        }

        sheet.columns = [{ width: 20 }, { width: 15 }, { width: 15 }, { width: 15 }];
    }

    _createWeeklyDetailSheetExcelJS(sheet, changes) {
        sheet.columns = [
            { header: '区域/拉线', key: 'region', width: 15 },
            { header: '合同号', key: 'contract_no', width: 20 },
            { header: '项目名称', key: 'project_name', width: 25 },
            { header: '节点名称', key: 'node_name', width: 15 },
            { header: '原日期', key: 'old_value', width: 15 },
            { header: '新日期', key: 'new_value', width: 15 },
            { header: '变化类型', key: 'change_type', width: 12 },
            { header: '变化天数', key: 'days_changed', width: 12 }
        ];

        const changedNodes = changes.filter(c => c.old_value);
        changedNodes.forEach(change => {
            sheet.addRow({
                region: change.region || '未分类',
                contract_no: change.contract_no,
                project_name: change.project_name,
                node_name: change.node_name,
                old_value: change.old_value,
                new_value: change.new_value,
                change_type: change.change_type,
                days_changed: change.days_changed
            });
        });

        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
        headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0066CC' } };

        sheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                const changeType = row.getCell('change_type').value;
                if (changeType === '延后') {
                    row.getCell('change_type').font = { color: { argb: 'FF0000' }, bold: true };
                } else if (changeType === '提前') {
                    row.getCell('change_type').font = { color: { argb: '00AA00' }, bold: true };
                }
            }
        });

        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    _createNewProjectsSheetExcelJS(sheet, changes) {
        sheet.columns = [
            { header: '区域/拉线', key: 'region', width: 15 },
            { header: '合同号', key: 'contract_no', width: 20 },
            { header: '项目名称', key: 'project_name', width: 25 },
            { header: '节点名称', key: 'node_name', width: 15 },
            { header: '计划日期', key: 'new_value', width: 15 }
        ];

        const newProjects = changes.filter(c => !c.old_value);
        newProjects.forEach(change => {
            sheet.addRow({
                region: change.region || '未分类',
                contract_no: change.contract_no,
                project_name: change.project_name,
                node_name: change.node_name,
                new_value: change.new_value
            });
        });

        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
        headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '00AA00' } };
        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    _createManpowerSummarySheetExcelJS(sheet, data) {
        let totalRequired = 0, totalCurrent = 0, totalGap = 0, count = 0;
        data.forEach(dept => {
            dept.dates.forEach(item => {
                totalRequired += item.required;
                totalCurrent += item.current;
                totalGap += item.gap;
                count++;
            });
        });
        const avgUtilization = count > 0 ? Math.round((totalRequired / totalCurrent) * 100) : 0;

        sheet.mergeCells('A1:D1');
        const titleCell = sheet.getCell('A1');
        titleCell.value = '人力分析报告';
        titleCell.font = { size: 18, bold: true, color: { argb: '0066CC' } };
        titleCell.alignment = { horizontal: 'center' };

        sheet.addRow([]);
        sheet.addRow(['统计项', '数值', '', '']);
        sheet.addRow(['总需求人数', Math.round(totalRequired), '', '']);
        sheet.addRow(['现有总人数', totalCurrent, '', '']);
        sheet.addRow(['总缺口人数', Math.round(totalGap), '', '']);
        sheet.addRow(['平均利用率', `${avgUtilization}%`, '', '']);

        for (let i = 3; i <= 7; i++) {
            const row = sheet.getRow(i);
            row.getCell(1).font = { bold: true };
            row.getCell(2).font = { color: { argb: '0066CC' }, bold: true };
        }

        sheet.columns = [{ width: 20 }, { width: 15 }];
    }

    _createManpowerGapSheetExcelJS(sheet, data) {
        sheet.columns = [
            { header: '日期', key: 'date', width: 15 },
            { header: '部门', key: 'department', width: 15 },
            { header: '阶段', key: 'stage', width: 12 },
            { header: '岗位', key: 'job_type', width: 12 },
            { header: '机台数', key: 'machine_count', width: 10 },
            { header: '需求人数', key: 'required', width: 12 },
            { header: '现有人数', key: 'current', width: 12 },
            { header: '缺口', key: 'gap', width: 12 },
            { header: '状态', key: 'status', width: 10 }
        ];

        data.forEach(dept => {
            dept.dates.forEach(item => {
                sheet.addRow({
                    date: item.date,
                    department: item.department,
                    stage: item.stage,
                    job_type: item.job_type,
                    machine_count: item.machine_count,
                    required: item.required,
                    current: item.current,
                    gap: item.gap,
                    status: item.status
                });
            });
        });

        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
        headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0066CC' } };

        sheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                const gap = row.getCell('gap').value;
                const status = row.getCell('status').value;
                if (status === '缺口') {
                    row.getCell('gap').font = { color: { argb: 'FF0000' }, bold: true };
                    row.getCell('status').font = { color: { argb: 'FF0000' }, bold: true };
                } else {
                    row.getCell('gap').font = { color: { argb: '00AA00' } };
                    row.getCell('status').font = { color: { argb: '00AA00' } };
                }
            }
        });

        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    _createDepartmentSummarySheetExcelJS(sheet, data) {
        this._applyHeaderStyle(sheet);
    }

    _createProductionSheetExcelJS(sheet, data) {
        sheet.columns = [
            { header: '日期', key: 'date', width: 15 },
            { header: '机装数', key: 'machine', width: 12 },
            { header: '电装数', key: 'elec', width: 12 },
            { header: '调试数', key: 'debug', width: 12 },
            { header: '电工需求', key: 'elec_need', width: 12 },
            { header: '电工缺口', key: 'elec_gap', width: 12 },
            { header: '钳工需求', key: 'fitter_need', width: 12 },
            { header: '钳工缺口', key: 'fitter_gap', width: 12 }
        ];

        data.forEach(row => {
            const elecNeed = Math.round((row.machine_install_count || 0) * 0.5 + (row.elec_install_count || 0) * 1.5 + (row.debug_count || 0) * 0.5);
            const fitterNeed = Math.round((row.machine_install_count || 0) * 1.5 + (row.debug_count || 0) * 0.5);
            sheet.addRow({
                date: row.date,
                machine: row.machine_install_count || 0,
                elec: row.elec_install_count || 0,
                debug: row.debug_count || 0,
                elec_need: elecNeed,
                elec_gap: 150 - elecNeed,
                fitter_need: fitterNeed,
                fitter_gap: 200 - fitterNeed
            });
        });

        this._applyHeaderStyle(sheet);
        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    _createRDSheetExcelJS(sheet, data) {
        sheet.columns = [
            { header: '日期', key: 'date', width: 15 },
            { header: '设计数', key: 'design', width: 12 },
            { header: '调试数', key: 'debug', width: 12 },
            { header: '机械需求', key: 'me_need', width: 12 },
            { header: '机械缺口', key: 'me_gap', width: 12 },
            { header: '电气需求', key: 'ee_need', width: 12 },
            { header: '电气缺口', key: 'ee_gap', width: 12 }
        ];

        data.forEach(row => {
            const meNeed = Math.round((row.design_count || 0) * 0.3 + (row.debug_count || 0) * 0.2);
            const eeNeed = Math.round((row.design_count || 0) * 0.2 + (row.debug_count || 0) * 0.2);
            sheet.addRow({
                date: row.date,
                design: row.design_count || 0,
                debug: row.debug_count || 0,
                me_need: meNeed,
                me_gap: 20 - meNeed,
                ee_need: eeNeed,
                ee_gap: 15 - eeNeed
            });
        });

        this._applyHeaderStyle(sheet);
        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    _createProcurementSheetExcelJS(sheet, data) {
        const maxCapacity = 80;
        sheet.columns = [
            { header: '日期', key: 'date', width: 15 },
            { header: '采购数', key: 'purchase', width: 12 },
            { header: '来料数', key: 'material', width: 12 },
            { header: '总计', key: 'total', width: 12 },
            { header: '最大负荷', key: 'max', width: 12 },
            { header: '利用率(%)', key: 'utilization', width: 12 },
            { header: '是否超载', key: 'overload', width: 12 }
        ];

        data.forEach(row => {
            const total = (row.purchase_count || 0) + (row.material_issue_count || 0);
            const utilization = Math.round((total / maxCapacity) * 100);
            sheet.addRow({
                date: row.date,
                purchase: row.purchase_count || 0,
                material: row.material_issue_count || 0,
                total: total,
                max: maxCapacity,
                utilization: utilization,
                overload: total > maxCapacity ? '是' : '否'
            });
        });

        this._applyHeaderStyle(sheet);

        sheet.eachRow((row, rowNumber) => {
            if (rowNumber > 1) {
                const overload = row.getCell('overload').value;
                const utilization = row.getCell('utilization').value;
                if (overload === '是') {
                    row.getCell('overload').font = { color: { argb: 'FF0000' }, bold: true };
                    row.getCell('utilization').font = { color: { argb: 'FF0000' } };
                }
                if (utilization >= 100) {
                    row.getCell('utilization').font = { color: { argb: 'FF0000' }, bold: true };
                } else if (utilization >= 80) {
                    row.getCell('utilization').font = { color: { argb: 'FF9900' } };
                }
            }
        });

        sheet.views = [{ state: 'frozen', ySplit: 1 }];
    }

    _applyHeaderStyle(sheet) {
        const headerRow = sheet.getRow(1);
        headerRow.font = { bold: true, color: { argb: 'FFFFFF' } };
        headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '0066CC' } };
        headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
    }

    // ==================== 数据获取方法 ====================

    async fetchCapacityData(startDate, endDate, filters = {}) {
        let sql = 'SELECT * FROM daily_capacity';
        let params = [];
        const conditions = [];

        if (startDate && endDate) {
            conditions.push('date BETWEEN ? AND ?');
            params.push(startDate, endDate);
        }

        if (conditions.length > 0) {
            sql += ' WHERE ' + conditions.join(' AND ');
        }
        sql += ' ORDER BY date';

        return await query(sql, params);
    }

    async fetchManpowerData(startDate, endDate, department) {
        const capacityData = await this.fetchCapacityData(startDate, endDate);
        
        let configSql = 'SELECT * FROM manpower_config_v2';
        let configParams = [];
        if (department) {
            configSql += ' WHERE department = ?';
            configParams.push(department);
        }
        const configs = await query(configSql, configParams);

        const deptConfigs = {};
        configs.forEach(cfg => {
            if (!deptConfigs[cfg.department]) {
                deptConfigs[cfg.department] = [];
            }
            deptConfigs[cfg.department].push(cfg);
        });

        const result = [];
        for (const [deptName, deptCfgList] of Object.entries(deptConfigs)) {
            const deptData = { department: deptName, dates: [] };

            for (const dateData of capacityData) {
                for (const cfg of deptCfgList) {
                    let required = 0;
                    let machineCount = 0;

                    switch(cfg.stage) {
                        case '设计':
                            machineCount = dateData.design_count;
                            required = Math.round(machineCount * cfg.headcount_per_project * 10) / 10;
                            break;
                        case '机装':
                            machineCount = dateData.machine_install_count;
                            required = Math.round(machineCount * cfg.headcount_per_project * 10) / 10;
                            break;
                        case '电装':
                            machineCount = dateData.elec_install_count;
                            required = Math.round(machineCount * cfg.headcount_per_project * 10) / 10;
                            break;
                        case '调试':
                            machineCount = dateData.debug_count;
                            required = Math.round(machineCount * cfg.headcount_per_project * 10) / 10;
                            break;
                    }

                    const gap = (cfg.current_headcount || 0) - required;
                    deptData.dates.push({
                        date: dateData.date,
                        department: deptName,
                        stage: cfg.stage,
                        job_type: cfg.job_type,
                        machine_count: machineCount,
                        required: required,
                        current: cfg.current_headcount || 0,
                        gap: Math.round(gap * 10) / 10,
                        status: gap >= 0 ? '充足' : '缺口'
                    });
                }
            }
            result.push(deptData);
        }

        return result;
    }

    async fetchDepartmentData(department, startDate, endDate) {
        let sql = 'SELECT * FROM daily_capacity';
        let params = [];

        if (startDate && endDate) {
            sql += ' WHERE date BETWEEN ? AND ?';
            params.push(startDate, endDate);
        }
        sql += ' ORDER BY date';

        return await query(sql, params);
    }

    calculateStats(data) {
        if (!data || data.length === 0) {
            return {
                totalProjects: 0, avgDailyProduction: 0, designCount: 0,
                machineCount: 0, elecCount: 0, debugCount: 0,
                maxCapacityDate: '-', maxCapacity: 0
            };
        }

        const totalProjects = data.reduce((sum, row) => sum + (row.total_count || 0), 0);
        const avgDailyProduction = Math.round(totalProjects / data.length);
        const latest = data[data.length - 1];

        let maxCapacity = 0;
        let maxCapacityDate = '-';
        data.forEach(row => {
            const total = row.total_count || 0;
            if (total > maxCapacity) {
                maxCapacity = total;
                maxCapacityDate = row.date;
            }
        });

        return {
            totalProjects, avgDailyProduction,
            designCount: latest.design_count || 0,
            machineCount: latest.machine_install_count || 0,
            elecCount: latest.elec_install_count || 0,
            debugCount: latest.debug_count || 0,
            maxCapacityDate, maxCapacity
        };
    }
}

module.exports = new ExcelExportService();
