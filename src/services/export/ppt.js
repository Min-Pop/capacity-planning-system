/**
 * PPT导出服务
 * 用于生成产能规划周报和分析报告的PPT文件
 */
const PptxGenJS = require('pptxgenjs');

class PPTExportService {
    constructor() {
        // 定义主题色
        this.theme = {
            colors: {
                primary: '003366',    // 深蓝
                secondary: '0066CC',  // 蓝色
                accent: '00D4FF',     // 青色
                text: '333333',       // 深灰
                light: 'F5F5F5',      // 浅灰
                white: 'FFFFFF',
                success: '4ECDC4',    // 绿色
                warning: 'F38181',    // 红色
                cyan: '00FFCC'        // 青色
            }
        };
    }

    /**
     * 创建基础PPT
     * @returns {PptxGenJS} PPT实例
     */
    createBasePPT() {
        const pptx = new PptxGenJS();
        pptx.layout = 'LAYOUT_16x9';
        pptx.author = '产能规划系统';
        pptx.company = '新能源装备事业部';
        pptx.subject = '产能规划周报';
        pptx.title = '产能规划周报';

        // 定义母版
        pptx.defineSlideMaster({
            title: 'MASTER_SLIDE',
            background: { color: this.theme.colors.light },
            objects: [
                {
                    rect: {
                        x: 0, y: 0, w: '100%', h: 0.8,
                        fill: { color: this.theme.colors.primary }
                    }
                },
                {
                    text: {
                        text: '产能规划系统',
                        options: {
                            x: 0.5, y: 0.2, w: 5, h: 0.4,
                            color: this.theme.colors.white,
                            fontSize: 18,
                            fontFace: '微软雅黑'
                        }
                    }
                },
                {
                    text: {
                        text: '新能源装备事业部',
                        options: {
                            x: 0.5, y: 6.8, w: 5, h: 0.3,
                            color: '666666',
                            fontSize: 10,
                            fontFace: '微软雅黑'
                        }
                    }
                },
                {
                    line: {
                        x: 0.5, y: 6.7, w: 9, h: 0,
                        line: { color: 'CCCCCC', width: 1 }
                    }
                }
            ]
        });

        return pptx;
    }

    /**
     * 格式化日期时间
     * @param {Date} date - 日期对象
     * @returns {string} 格式化后的日期时间字符串
     */
    formatDateTime(date = new Date()) {
        return date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * 导出周报PPT
     * @param {Object} weekData - 周报数据
     * @param {Object} charts - 图表图片数据（base64）
     * @returns {PptxGenJS} PPT实例
     */
    async exportWeeklyReport(weekData, charts = {}) {
        const pptx = this.createBasePPT();

        // 第1页：标题页
        this.addTitleSlide(pptx, weekData);

        // 第2页：关键指标
        this.addKpiSlide(pptx, weekData);

        // 第3页：变化趋势图
        if (charts.trend) {
            this.addTrendSlide(pptx, charts.trend);
        }

        // 第4页：变更明细表格
        this.addDetailTableSlide(pptx, weekData);

        // 第5页：重点关注
        this.addFocusSlide(pptx, weekData);

        return pptx;
    }

    /**
     * 添加标题页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {Object} weekData - 周报数据
     */
    addTitleSlide(pptx, weekData) {
        const titleSlide = pptx.addSlide();
        titleSlide.background = { color: this.theme.colors.primary };

        // 主标题
        titleSlide.addText('产能规划周报', {
            x: 1, y: 2.2, w: 8, h: 1,
            fontSize: 48,
            bold: true,
            color: this.theme.colors.white,
            align: 'center',
            fontFace: '微软雅黑'
        });

        // 周次
        titleSlide.addText(weekData.week_number || '本周周报', {
            x: 1, y: 3.3, w: 8, h: 0.6,
            fontSize: 28,
            color: this.theme.colors.accent,
            align: 'center',
            fontFace: '微软雅黑'
        });

        // 装饰线
        titleSlide.addShape(pptx.ShapeType.line, {
            x: 3, y: 4.2, w: 4, h: 0,
            line: { color: this.theme.colors.accent, width: 2 }
        });

        // 生成时间
        titleSlide.addText(`生成时间：${this.formatDateTime()}`, {
            x: 1, y: 4.8, w: 8, h: 0.4,
            fontSize: 14,
            color: 'CCCCCC',
            align: 'center',
            fontFace: '微软雅黑'
        });

        // 部门信息
        titleSlide.addText('新能源装备事业部', {
            x: 1, y: 5.5, w: 8, h: 0.4,
            fontSize: 16,
            color: '999999',
            align: 'center',
            fontFace: '微软雅黑'
        });
    }

    /**
     * 添加关键指标页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {Object} weekData - 周报数据
     */
    addKpiSlide(pptx, weekData) {
        const summary = weekData.summary || {};
        const kpiSlide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        // 页面标题
        kpiSlide.addText('本周关键指标', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        // 指标卡片数据
        const kpis = [
            { 
                label: '变更项目数', 
                value: summary.changed_projects || 0, 
                color: this.theme.colors.secondary,
                icon: '📝'
            },
            { 
                label: '新增项目数', 
                value: summary.new_projects || 0, 
                color: this.theme.colors.cyan,
                icon: '✨'
            },
            { 
                label: '提前节点数', 
                value: summary.advanced_nodes || 0, 
                color: this.theme.colors.success,
                icon: '⏫'
            },
            { 
                label: '延后节点数', 
                value: summary.delayed_nodes || 0, 
                color: this.theme.colors.warning,
                icon: '⏬'
            }
        ];

        // 添加指标卡片
        kpis.forEach((kpi, index) => {
            const x = 0.5 + (index % 2) * 4.8;
            const y = 1.9 + Math.floor(index / 2) * 2.2;

            // 卡片背景
            kpiSlide.addShape(pptx.ShapeType.rect, {
                x, y, w: 4.3, h: 1.8,
                fill: { color: kpi.color + '15' },
                line: { color: kpi.color, width: 2 },
                rectRadius: 0.1
            });

            // 图标
            kpiSlide.addText(kpi.icon, {
                x, y: y + 0.15, w: 0.8, h: 0.5,
                fontSize: 24,
                align: 'center'
            });

            // 数值
            kpiSlide.addText(kpi.value.toString(), {
                x: x + 0.8, y: y + 0.2, w: 3.5, h: 0.8,
                fontSize: 42,
                bold: true,
                color: kpi.color,
                align: 'left',
                fontFace: 'Arial'
            });

            // 标签
            kpiSlide.addText(kpi.label, {
                x, y: y + 1.1, w: 4.3, h: 0.5,
                fontSize: 16,
                color: '666666',
                align: 'center',
                fontFace: '微软雅黑'
            });
        });

        // 添加说明文字
        kpiSlide.addText('注：数据统计基于基准周与对比周的项目节点变化', {
            x: 0.5, y: 6.2, w: 9, h: 0.4,
            fontSize: 11,
            color: '999999',
            italic: true,
            fontFace: '微软雅黑'
        });
    }

    /**
     * 添加趋势图页面
     * @param {PptxGenJS} pptx - PPT实例
     * @param {string} trendChart - 趋势图base64数据
     */
    addTrendSlide(pptx, trendChart) {
        const trendSlide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        // 页面标题
        trendSlide.addText('项目变化趋势', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        // 处理base64图片数据
        let imageData = trendChart;
        if (trendChart.startsWith('data:image')) {
            imageData = trendChart.replace(/^data:image\/png;base64,/, '');
        }

        // 添加图片
        trendSlide.addImage({
            data: imageData,
            x: 0.8, y: 1.8, w: 8.4, h: 4.5,
            sizing: { type: 'contain', w: 8.4, h: 4.5 }
        });

        // 添加注释
        trendSlide.addText('本周项目变化趋势分析：新增项目和变更项目的分布情况', {
            x: 0.5, y: 6.4, w: 9, h: 0.4,
            fontSize: 12,
            color: '666666',
            italic: true,
            fontFace: '微软雅黑'
        });

        // 添加演讲者备注
        trendSlide.addNotes('本周项目变化趋势分析：重点关注新增项目和变更项目的分布情况，以及各区域的变化比例。');
    }

    /**
     * 添加明细表格页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {Object} weekData - 周报数据
     */
    addDetailTableSlide(pptx, weekData) {
        const tableSlide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        // 页面标题
        tableSlide.addText('变更项目明细', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        // 准备表格数据
        const changes = weekData.changes || [];
        const tableData = [
            [
                { text: '区域/拉线', options: { bold: true, fill: this.theme.colors.primary, color: this.theme.colors.white } },
                { text: '合同号', options: { bold: true, fill: this.theme.colors.primary, color: this.theme.colors.white } },
                { text: '项目名称', options: { bold: true, fill: this.theme.colors.primary, color: this.theme.colors.white } },
                { text: '节点', options: { bold: true, fill: this.theme.colors.primary, color: this.theme.colors.white } },
                { text: '变化类型', options: { bold: true, fill: this.theme.colors.primary, color: this.theme.colors.white } }
            ]
        ];

        // 添加数据行（最多10行）
        const displayChanges = changes.slice(0, 10);
        displayChanges.forEach((change, index) => {
            const node = change.nodes && change.nodes[0] ? change.nodes[0] : {};
            const fillColor = index % 2 === 0 ? 'FFFFFF' : 'F8F8F8';
            
            tableData.push([
                { text: change.region || '-', options: { fill: fillColor } },
                { text: change.contract_no || '-', options: { fill: fillColor, fontFace: 'Consolas' } },
                { text: (change.project_name || '未命名项目').substring(0, 20), options: { fill: fillColor } },
                { text: node.node_name || '-', options: { fill: fillColor } },
                { text: node.change_type || '-', options: { fill: fillColor } }
            ]);
        });

        // 如果没有数据，添加空提示
        if (displayChanges.length === 0) {
            tableData.push([
                { text: '本周无变更项目', options: { colspan: 5, align: 'center', fill: 'FFFFFF' } }
            ]);
        }

        // 添加表格
        tableSlide.addTable(tableData, {
            x: 0.5, y: 1.8, w: 9, h: 4.2,
            fontSize: 11,
            fontFace: '微软雅黑',
            border: { pt: 0.5, color: 'CCCCCC' },
            colW: [1.8, 2.2, 2.8, 1.4, 1.8],
            align: 'center',
            valign: 'middle'
        });

        // 添加分页提示
        if (changes.length > 10) {
            tableSlide.addText(`共 ${changes.length} 条记录，当前显示前 10 条`, {
                x: 0.5, y: 6.2, w: 9, h: 0.3,
                fontSize: 10,
                color: '999999',
                align: 'right',
                fontFace: '微软雅黑'
            });
        }
    }

    /**
     * 添加重点关注页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {Object} weekData - 周报数据
     */
    addFocusSlide(pptx, weekData) {
        const focusSlide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        // 页面标题
        focusSlide.addText('下周重点关注', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        // 关注事项列表
        const focusItems = weekData.focus_items || [
            '重点关注延期项目的整改进度',
            '生产部电工人力缺口需补充',
            '惠州基地A线新增项目启动准备',
            '调试阶段资源配置优化',
            '下周计划投产项目进度跟踪'
        ];

        focusItems.forEach((item, index) => {
            const y = 2 + index * 0.9;

            // 圆点标记
            focusSlide.addShape(pptx.ShapeType.ellipse, {
                x: 0.7, y: y + 0.15, w: 0.12, h: 0.12,
                fill: { color: this.theme.colors.accent }
            });

            // 文本内容
            focusSlide.addText(item, {
                x: 1, y, w: 8.5, h: 0.6,
                fontSize: 18,
                color: this.theme.colors.text,
                fontFace: '微软雅黑',
                valign: 'middle'
            });
        });

        // 添加分隔线
        focusSlide.addShape(pptx.ShapeType.line, {
            x: 0.5, y: 5.8, w: 9, h: 0,
            line: { color: 'CCCCCC', width: 1, dashType: 'dash' }
        });

        // 备注信息
        focusSlide.addText('备注：以上关注事项基于本周数据分析得出，请各部门按计划跟进落实。', {
            x: 0.5, y: 6.1, w: 9, h: 0.5,
            fontSize: 12,
            color: '999999',
            italic: true,
            fontFace: '微软雅黑'
        });
    }

    /**
     * 导出产能分析报告PPT
     * @param {Object} data - 产能分析数据
     * @param {Object} charts - 图表图片数据（base64）
     * @returns {PptxGenJS} PPT实例
     */
    async exportCapacityReport(data, charts = {}) {
        const pptx = this.createBasePPT();
        const dateRange = data.dateRange || { start: '-', end: '-' };

        // 第1页：标题页
        const titleSlide = pptx.addSlide();
        titleSlide.background = { color: this.theme.colors.primary };

        titleSlide.addText('产能规划分析报告', {
            x: 1, y: 2.2, w: 8, h: 1,
            fontSize: 48,
            bold: true,
            color: this.theme.colors.white,
            align: 'center',
            fontFace: '微软雅黑'
        });

        titleSlide.addText(`${dateRange.start} 至 ${dateRange.end}`, {
            x: 1, y: 3.3, w: 8, h: 0.6,
            fontSize: 24,
            color: this.theme.colors.accent,
            align: 'center',
            fontFace: '微软雅黑'
        });

        titleSlide.addShape(pptx.ShapeType.line, {
            x: 3, y: 4.2, w: 4, h: 0,
            line: { color: this.theme.colors.accent, width: 2 }
        });

        titleSlide.addText(`生成时间：${this.formatDateTime()}`, {
            x: 1, y: 4.8, w: 8, h: 0.4,
            fontSize: 14,
            color: 'CCCCCC',
            align: 'center',
            fontFace: '微软雅黑'
        });

        // 第2页：产能概况
        this.addCapacityOverviewSlide(pptx, data);

        // 第3页：人力分析（如果有图表）
        if (charts.manpower) {
            this.addManpowerSlide(pptx, charts.manpower);
        }

        // 第4页：阶段分布（如果有图表）
        if (charts.phase) {
            this.addPhaseSlide(pptx, charts.phase);
        }

        // 第5页：建议措施
        this.addSuggestionsSlide(pptx, data);

        return pptx;
    }

    /**
     * 添加产能概况页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {Object} data - 产能数据
     */
    addCapacityOverviewSlide(pptx, data) {
        const slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        slide.addText('产能概况', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        const overview = data.overview || {};
        
        // 关键指标
        const metrics = [
            { label: '总项目数', value: overview.total_projects || 0, unit: '个' },
            { label: '总产能需求', value: overview.total_capacity || 0, unit: '人/天' },
            { label: '人力缺口', value: overview.manpower_gap || 0, unit: '人', warning: true },
            { label: '饱和度', value: (overview.saturation || 0) + '%', unit: '' }
        ];

        metrics.forEach((metric, index) => {
            const x = 0.5 + (index % 2) * 4.8;
            const y = 2 + Math.floor(index / 2) * 2;
            const color = metric.warning ? this.theme.colors.warning : this.theme.colors.secondary;

            slide.addShape(pptx.ShapeType.rect, {
                x, y, w: 4.3, h: 1.6,
                fill: { color: color + '15' },
                line: { color, width: 2 },
                rectRadius: 0.1
            });

            slide.addText(metric.value.toString(), {
                x, y: y + 0.2, w: 4.3, h: 0.8,
                fontSize: 40,
                bold: true,
                color,
                align: 'center',
                fontFace: 'Arial'
            });

            slide.addText(metric.label + (metric.unit ? ` (${metric.unit})` : ''), {
                x, y: y + 1, w: 4.3, h: 0.5,
                fontSize: 14,
                color: '666666',
                align: 'center',
                fontFace: '微软雅黑'
            });
        });
    }

    /**
     * 添加人力分析页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {string} manpowerChart - 人力图表base64数据
     */
    addManpowerSlide(pptx, manpowerChart) {
        const slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        slide.addText('人力需求分析', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        let imageData = manpowerChart;
        if (manpowerChart.startsWith('data:image')) {
            imageData = manpowerChart.replace(/^data:image\/png;base64,/, '');
        }

        slide.addImage({
            data: imageData,
            x: 0.8, y: 1.8, w: 8.4, h: 4.5,
            sizing: { type: 'contain', w: 8.4, h: 4.5 }
        });

        slide.addNotes('人力需求分析：展示各部门、各阶段的人力需求与供给情况，重点关注缺口较大的部门。');
    }

    /**
     * 添加阶段分布页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {string} phaseChart - 阶段图表base64数据
     */
    addPhaseSlide(pptx, phaseChart) {
        const slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        slide.addText('项目阶段分布', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        let imageData = phaseChart;
        if (phaseChart.startsWith('data:image')) {
            imageData = phaseChart.replace(/^data:image\/png;base64,/, '');
        }

        slide.addImage({
            data: imageData,
            x: 0.8, y: 1.8, w: 8.4, h: 4.5,
            sizing: { type: 'contain', w: 8.4, h: 4.5 }
        });
    }

    /**
     * 添加建议措施页
     * @param {PptxGenJS} pptx - PPT实例
     * @param {Object} data - 产能数据
     */
    addSuggestionsSlide(pptx, data) {
        const slide = pptx.addSlide({ masterName: 'MASTER_SLIDE' });

        slide.addText('建议措施', {
            x: 0.5, y: 1, w: 9, h: 0.6,
            fontSize: 28,
            bold: true,
            color: this.theme.colors.primary,
            fontFace: '微软雅黑'
        });

        const suggestions = data.suggestions || [
            { title: '人力调配', content: '根据产能缺口情况，建议从饱和部门调配人力至紧缺部门' },
            { title: '外包策略', content: '对于阶段性人力缺口，可考虑外包部分非核心工作' },
            { title: '培训计划', content: '加强多技能工人培训，提高人员调配灵活性' },
            { title: '设备优化', content: '优化设备利用率，提高单位产能输出' }
        ];

        suggestions.forEach((suggestion, index) => {
            const y = 1.9 + index * 1.2;

            // 序号圆圈
            slide.addShape(pptx.ShapeType.ellipse, {
                x: 0.7, y: y + 0.1, w: 0.4, h: 0.4,
                fill: { color: this.theme.colors.secondary }
            });

            slide.addText((index + 1).toString(), {
                x: 0.7, y: y + 0.1, w: 0.4, h: 0.4,
                fontSize: 16,
                bold: true,
                color: this.theme.colors.white,
                align: 'center',
                valign: 'middle'
            });

            // 标题
            slide.addText(suggestion.title, {
                x: 1.3, y, w: 8, h: 0.5,
                fontSize: 18,
                bold: true,
                color: this.theme.colors.text,
                fontFace: '微软雅黑'
            });

            // 内容
            slide.addText(suggestion.content, {
                x: 1.3, y: y + 0.5, w: 8, h: 0.6,
                fontSize: 14,
                color: '666666',
                fontFace: '微软雅黑'
            });
        });
    }

    /**
     * 生成并下载PPT文件
     * @param {PptxGenJS} pptx - PPT实例
     * @param {string} fileName - 文件名
     * @returns {Promise<Buffer>} PPT文件Buffer
     */
    async generateFile(pptx, fileName) {
        return new Promise((resolve, reject) => {
            pptx.write({ fileName })
                .then(buffer => resolve(buffer))
                .catch(err => reject(err));
        });
    }
}

// 导出单例实例
module.exports = new PPTExportService();
