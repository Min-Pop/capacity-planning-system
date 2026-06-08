/**
 * 计算工具模块 - 人力需求和产能计算逻辑
 */

/**
 * 计算阶段统计
 * @param {Array} projects - 项目数组
 * @param {Date} date - 检查日期
 * @returns {Object} - 各阶段统计
 */
function calculateStageStats(projects, date) {
    const stats = {
        design: 0,
        purchase: 0,
        material: 0,
        machine: 0,
        elec: 0,
        debug: 0,
        ship: 0
    };
    
    const checkDate = new Date(date);
    
    projects.forEach(proj => {
        // 设计阶段
        if (proj.design_start && proj.design_end) {
            const start = new Date(proj.design_start);
            const end = new Date(proj.design_end);
            if (checkDate >= start && checkDate <= end) stats.design++;
        }
        
        // 采购阶段
        if (proj.design_end && proj.purchase_end) {
            const start = new Date(proj.design_end);
            const end = new Date(proj.purchase_end);
            if (checkDate >= start && checkDate <= end) stats.purchase++;
        }
        
        // 发料阶段
        if (proj.material_issue_start && proj.material_issue_end) {
            const start = new Date(proj.material_issue_start);
            const end = new Date(proj.material_issue_end);
            if (checkDate >= start && checkDate <= end) stats.material++;
        }
        
        // 机装阶段
        if (proj.machine_install_start && proj.machine_install_end) {
            const start = new Date(proj.machine_install_start);
            const end = new Date(proj.machine_install_end);
            if (checkDate >= start && checkDate <= end) stats.machine++;
        }
        
        // 电装阶段
        if (proj.elec_install_start && proj.elec_install_end) {
            const start = new Date(proj.elec_install_start);
            const end = new Date(proj.elec_install_end);
            if (checkDate >= start && checkDate <= end) stats.elec++;
        }
        
        // 调试阶段
        if (proj.debug_end) {
            const start = new Date(proj.elec_install_end || proj.machine_install_end);
            const end = new Date(proj.debug_end);
            if (checkDate >= start && checkDate <= end) stats.debug++;
        }
        
        // 发货阶段
        if (proj.ship_plan_date) {
            const start = new Date(proj.debug_end || proj.assembly_end);
            const end = new Date(proj.ship_plan_date);
            if (checkDate >= start && checkDate <= end) stats.ship++;
        }
    });
    
    return stats;
}

/**
 * 数据聚合函数（按日/周/月）
 * @param {Array} data - 原始数据
 * @param {string} range - 聚合范围 (day/week/month)
 * @returns {Array} - 聚合后的数据
 */
function aggregateData(data, range) {
    if (range === 'day') return data;
    
    const result = [];
    let currentGroup = [];
    let currentLabel = '';
    
    data.forEach((item) => {
        const date = new Date(item.date);
        let label;
        
        if (range === 'week') {
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            label = weekStart.toISOString().slice(0, 10);
        } else if (range === 'month') {
            label = item.date.slice(0, 7); // YYYY-MM
        }
        
        if (label !== currentLabel && currentGroup.length > 0) {
            result.push(averageGroup(currentGroup, currentLabel));
            currentGroup = [];
        }
        
        currentLabel = label;
        currentGroup.push(item);
    });
    
    if (currentGroup.length > 0) {
        result.push(averageGroup(currentGroup, currentLabel));
    }
    
    return result;
}

/**
 * 计算平均值
 * @param {Array} group - 数据组
 * @param {string} label - 标签
 * @returns {Object} - 平均后的数据
 */
function averageGroup(group, label) {
    const avg = (key) => Math.round(group.reduce((sum, item) => sum + (item[key] || 0), 0) / group.length);
    return {
        date: label,
        design_count: avg('design_count'),
        purchase_count: avg('purchase_count'),
        material_issue_count: avg('material_issue_count'),
        machine_install_count: avg('machine_install_count'),
        elec_install_count: avg('elec_install_count'),
        debug_count: avg('debug_count'),
        ship_count: avg('ship_count'),
        total_count: avg('total_count')
    };
}

/**
 * 计算人力需求
 * @param {number} machineCount - 机台数
 * @param {number} ratio - 人力系数
 * @returns {number} - 人力需求
 */
function calculateManpower(machineCount, ratio) {
    return Math.round(machineCount * ratio);
}

/**
 * 计算人力缺口
 * @param {number} required - 需求人力
 * @param {number} current - 现有人力
 * @returns {number} - 人力缺口（负数表示缺口）
 */
function calculateGap(required, current) {
    return current - required;
}

/**
 * 计算产能利用率
 * @param {number} required - 需求人力
 * @param {number} current - 现有人力
 * @returns {number} - 利用率百分比
 */
function calculateUtilization(required, current) {
    if (current === 0) return 0;
    return Math.round((required / current) * 100);
}

// ==================== 周报系统 - 关键节点变化检测 ====================

/**
 * 关键节点定义
 */
const KEY_NODES = [
    { name: 'BOM清单', field: 'design_end', source: '2D出图/BOM' },
    { name: '采购标准件回料', field: 'purchase_end', source: '外购件齐料时间' },
    { name: '装配启动', field: 'machine_install_start', source: '机装开始时间' },
    { name: '装配完成', field: 'machine_install_end', source: '机装完成时间' },
    { name: '调试完成', field: 'debug_end', source: '调试完成时间' },
    { name: '满足发货', field: 'ship_ready_date', source: '满足发货时间' },
    { name: '计划发货', field: 'ship_plan_date', source: '计划发货时间' }
];

/**
 * 计算日期差（提前为正，延后为负）
 * @param {string} oldDate - 旧日期
 * @param {string} newDate - 新日期
 * @returns {number} - 天数差
 */
function calculateDaysDiff(oldDate, newDate) {
    if (!oldDate || !newDate) return 0;
    const oldTime = new Date(oldDate).getTime();
    const newTime = new Date(newDate).getTime();
    const diffTime = oldTime - newTime; // 提前为正，延后为负
    return Math.floor(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * 格式化日期为YYYY-MM-DD
 * @param {string|Date} date - 日期
 * @returns {string} - 格式化后的日期
 */
function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
}

/**
 * 检测项目关键节点变化
 * @param {Array} newData - 新数据
 * @param {Array} oldData - 旧数据
 * @param {string} weekNumber - 周次
 * @returns {Array} - 变化记录
 */
function detectChanges(newData, oldData, weekNumber) {
    const changes = [];
    
    for (const project of newData) {
        const oldProject = oldData.find(p => p.contract_no === project.contract_no);
        
        if (!oldProject) {
            // 新增项目
            const nodeChanges = KEY_NODES
                .filter(n => project[n.field])
                .map(n => ({
                    node_name: n.name,
                    old_value: '',
                    new_value: formatDate(project[n.field]),
                    change_type: '新增',
                    days_changed: 0
                }));
            
            if (nodeChanges.length > 0) {
                changes.push({
                    contract_no: project.contract_no,
                    project_name: project.project_name,
                    region: project.region,
                    change_type: '新增项目',
                    nodes: nodeChanges
                });
            }
        } else {
            // 检查每个节点是否有变化
            const nodeChanges = [];
            
            for (const n of KEY_NODES) {
                const oldValue = formatDate(oldProject[n.field]);
                const newValue = formatDate(project[n.field]);
                
                if (oldValue !== newValue && (oldValue || newValue)) {
                    const daysDiff = calculateDaysDiff(oldValue, newValue);
                    let changeType = '变更';
                    if (daysDiff > 0) changeType = '提前';
                    else if (daysDiff < 0) changeType = '延后';
                    
                    nodeChanges.push({
                        node_name: n.name,
                        old_value: oldValue,
                        new_value: newValue,
                        change_type: changeType,
                        days_changed: daysDiff
                    });
                }
            }
            
            if (nodeChanges.length > 0) {
                changes.push({
                    contract_no: project.contract_no,
                    project_name: project.project_name,
                    region: project.region,
                    change_type: '日期变更',
                    nodes: nodeChanges
                });
            }
        }
    }
    
    return changes;
}

/**
 * 生成周报数据
 * @param {Array} newData - 新数据（本周）
 * @param {Array} oldData - 旧数据（上周）
 * @param {string} weekNumber - 周次
 * @returns {Object} - 周报数据
 */
function generateWeeklyReport(newData, oldData, weekNumber) {
    const changes = detectChanges(newData, oldData, weekNumber);
    
    // 统计
    const summary = {
        changed_projects: 0,
        new_projects: 0,
        advanced_nodes: 0,
        delayed_nodes: 0,
        total_nodes_changed: 0
    };
    
    for (const change of changes) {
        if (change.change_type === '新增项目') {
            summary.new_projects++;
            summary.total_nodes_changed += change.nodes.length;
        } else {
            summary.changed_projects++;
            summary.total_nodes_changed += change.nodes.length;
            
            for (const node of change.nodes) {
                if (node.change_type === '提前') summary.advanced_nodes++;
                else if (node.change_type === '延后') summary.delayed_nodes++;
            }
        }
    }
    
    // 按区域分组
    const regionMap = new Map();
    for (const change of changes) {
        const region = change.region || '未分类';
        if (!regionMap.has(region)) {
            regionMap.set(region, []);
        }
        regionMap.get(region).push(change);
    }
    
    const groupedChanges = Array.from(regionMap.entries()).map(([region, projects]) => ({
        region,
        projects
    }));
    
    return {
        week_number: weekNumber,
        summary,
        changes,
        groupedChanges
    };
}

/**
 * 获取当前周次
 * @returns {string} - 周次（如：2026-W12）
 */
function getCurrentWeekNumber() {
    const now = new Date();
    const year = now.getFullYear();
    const week = getWeekNumber(now);
    return `${year}-W${week.toString().padStart(2, '0')}`;
}

/**
 * 获取日期对应的周次
 * @param {Date} date - 日期
 * @returns {number} - 周数
 */
function getWeekNumber(date) {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

module.exports = {
    calculateStageStats,
    aggregateData,
    averageGroup,
    calculateManpower,
    calculateGap,
    calculateUtilization,
    // 周报系统导出
    KEY_NODES,
    calculateDaysDiff,
    formatDate,
    detectChanges,
    generateWeeklyReport,
    getCurrentWeekNumber,
    getWeekNumber
};
