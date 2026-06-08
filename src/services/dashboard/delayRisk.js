/**
 * 延期风险检测服务
 * 适配计划数据（所有项目都有完整计划日期）
 */

const db = require('../../models/database');
const { matchBaseFilter } = require('../../utils/baseUtils');
const { isFormalContractNo, normalizeContractNo } = require('../../utils/projectIdentity');

// 标准工期配置（天）
const DEFAULT_STAGE_DURATIONS = {
    machine: 30,  // 机装标准工期30天
    elec: 15,     // 电装标准工期15天
    debug: 20     // 调试标准工期20天
};

// 阶段空档阈值（天）
const STAGE_GAP_THRESHOLD = 3;

function toDateOnly(value) {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/**
 * 检测延期风险
 * @param {Object} params - 查询参数
 * @param {string} params.base - 基地
 * @param {Array} params.riskTypes - 风险类型列表
 * @returns {Object} 风险检测结果
 */
function detectDelayRisks(params = {}) {
    const { base = 'all', riskTypes = ['overdue-ship', 'stage-timeout', 'stage-gap'] } = params;

    const projects = db.getProjectsForDashboard?.('latest') || db.getAllProjects();

    // 过滤基地
    let filtered = projects.filter(p => {
        if (base !== 'all' && !matchBaseFilter(p.base, base)) return false;
        return true;
    });

    const result = {
        totalRisks: 0,
        totalProjectsAtRisk: 0,
        byType: {},
        highPriority: [],
        mediumPriority: [],
        lowPriority: []
    };

    const today = new Date();

    // 检测各类风险
    if (riskTypes.includes('overdue-ship')) {
        result.byType['overdue-ship'] = detectOverdueShipments(filtered, today);
    }

    if (riskTypes.includes('stage-timeout')) {
        result.byType['stage-timeout'] = detectStageTimeout(filtered, today);
    }

    if (riskTypes.includes('stage-gap')) {
        result.byType['stage-gap'] = detectStageGap(filtered, today);
    }

    // 汇总风险
    Object.values(result.byType).forEach(risks => {
        result.totalRisks += risks.length;
    });

    // 按优先级分类
    const allRisks = Object.entries(result.byType).flatMap(([type, risks]) =>
        risks.map(r => ({ ...r, riskType: type }))
    );
    result.totalProjectsAtRisk = new Set(
        allRisks.map(risk => isFormalContractNo(risk.contract_no)
            ? `contract:${normalizeContractNo(risk.contract_no)}`
            : `project:${risk.id}`)
    ).size;

    allRisks.forEach(risk => {
        if (risk.severity === 'high') {
            result.highPriority.push(risk);
        } else if (risk.severity === 'medium') {
            result.mediumPriority.push(risk);
        } else {
            result.lowPriority.push(risk);
        }
    });

    // 按严重程度排序
    result.highPriority.sort((a, b) => b.daysOverdue - a.daysOverdue);
    result.mediumPriority.sort((a, b) => b.daysOverdue - a.daysOverdue);

    return result;
}

/**
 * 检测类型1：超期未出货
 * 计划发货日期 < 今天 且 未出货（current_stage !== '已出货'）
 */
function detectOverdueShipments(projects, today = new Date()) {
    const todayDate = toDateOnly(today);
    return projects
        .filter(p => {
            if (!p.ship_plan_date) return false;
            if (p.lifecycle_status === 'shipped' || p.current_stage === 'done') return false;

            const shipDate = toDateOnly(p.ship_plan_date);
            return shipDate && shipDate < todayDate;
        })
        .map(p => {
            const shipDate = toDateOnly(p.ship_plan_date);
            const daysOverdue = Math.floor((todayDate - shipDate) / 86400000);

            return {
                id: p.id,
                contract_no: p.contract_no,
                customer: p.customer,
                process_name: p.process_name,
                base: p.base,
                ship_plan_date: p.ship_plan_date,
                daysOverdue,
                severity: daysOverdue > 30 ? 'high' : daysOverdue > 7 ? 'medium' : 'low',
                riskCategory: '超期未出货',
                description: `计划发货已超期 ${daysOverdue} 天`
            };
        })
        .sort((a, b) => b.daysOverdue - a.daysOverdue);
}

/**
 * 检测类型2：阶段超时
 * 基于 current_stage 判断当前阶段，检查该阶段是否已超时
 */
function detectStageTimeout(projects, today = new Date()) {
    const risks = [];

    projects.forEach(p => {
        const stage = p.current_stage;
        if (!stage || stage === 'done') return;

        // 根据当前阶段获取对应的开始日期
        let startDate = null;
        let stageName = '';
        let standardDuration = 0;

        if (stage === 'design') {
            // 设计阶段通常不检测超时（周期不固定）
            return;
        } else if (stage === 'purchase') {
            // 采购阶段通常不检测超时（周期不固定）
            return;
        } else if (stage === 'machine' || stage === 'elec') {
            // 装配中可能处于机装或电装
            // 如果机装已完成（有结束日期）且电装已开始但未结束，检测电装
            if (p.machine_install_end && p.elec_install_start && !p.elec_install_end) {
                startDate = p.elec_install_start;
                stageName = '电装';
                standardDuration = DEFAULT_STAGE_DURATIONS.elec;
            } else {
                // 否则检测机装
                startDate = p.machine_install_start;
                stageName = '机装';
                standardDuration = DEFAULT_STAGE_DURATIONS.machine;
            }
        } else if (stage === 'debug') {
            startDate = p.debug_start;
            stageName = '调试';
            standardDuration = DEFAULT_STAGE_DURATIONS.debug;
        } else if (stage === 'fat' || stage === 'ship') {
            // 待发货阶段，检查从调试结束到今天的间隔
            if (p.debug_end) {
                startDate = p.debug_end;
                stageName = '待发货';
                standardDuration = 7; // 待发货标准周期7天
            }
        }

        if (!startDate) return;

        const start = new Date(startDate);
        const duration = Math.floor((today - start) / 86400000);

        if (duration > standardDuration) {
            risks.push({
                id: p.id,
                contract_no: p.contract_no,
                customer: p.customer,
                process_name: p.process_name,
                base: p.base,
                stage: stageName,
                startDate,
                duration,
                standardDuration,
                daysOverdue: duration - standardDuration,
                severity: duration > standardDuration * 2 ? 'high' : 'medium',
                riskCategory: '阶段超时',
                description: `${stageName}阶段已进行 ${duration} 天，超标准工期 ${duration - standardDuration} 天`
            });
        }
    });

    return risks;
}

/**
 * 检测类型3：阶段空档
 * 当前阶段结束日期 < 今天，但下一阶段未开始（或项目卡在非活跃状态）
 */
function detectStageGap(projects, today = new Date()) {
    const risks = [];
    const todayDate = toDateOnly(today);

    projects.forEach(p => {
        const stage = p.current_stage;
        if (!stage || stage === 'done') return;

        let endDate = null;
        let fromStage = '';
        let toStage = '';

        // 检查各阶段结束后的空档
        if (p.machine_install_end && p.elec_install_start) {
            const machineEnd = toDateOnly(p.machine_install_end);
            const elecStart = toDateOnly(p.elec_install_start);
            const gap = Math.floor((todayDate - machineEnd) / 86400000);
            if (gap > STAGE_GAP_THRESHOLD && machineEnd < todayDate && elecStart > todayDate) {
                risks.push({
                    id: p.id,
                    contract_no: p.contract_no,
                    customer: p.customer,
                    process_name: p.process_name,
                    base: p.base,
                    fromStage: '机装',
                    toStage: '电装',
                    endDate: p.machine_install_end,
                    gap,
                    daysOverdue: gap,
                    severity: gap > 7 ? 'high' : gap > 5 ? 'medium' : 'low',
                    riskCategory: '阶段空档',
                    description: `机装计划完成后已空档 ${gap} 天，电装计划尚未开始`
                });
            }
        }

        if (p.elec_install_end && p.debug_start) {
            const elecEnd = toDateOnly(p.elec_install_end);
            const debugStart = toDateOnly(p.debug_start);
            const gap = Math.floor((todayDate - elecEnd) / 86400000);
            if (gap > STAGE_GAP_THRESHOLD && elecEnd < todayDate && debugStart > todayDate) {
                risks.push({
                    id: p.id,
                    contract_no: p.contract_no,
                    customer: p.customer,
                    process_name: p.process_name,
                    base: p.base,
                    fromStage: '电装',
                    toStage: '调试',
                    endDate: p.elec_install_end,
                    gap,
                    daysOverdue: gap,
                    severity: gap > 7 ? 'high' : gap > 5 ? 'medium' : 'low',
                    riskCategory: '阶段空档',
                    description: `电装计划完成后已空档 ${gap} 天，调试计划尚未开始`
                });
            }
        }

        if (p.debug_end && p.ship_plan_date) {
            const debugEnd = toDateOnly(p.debug_end);
            const shipDate = toDateOnly(p.ship_plan_date);
            const gap = Math.floor((todayDate - debugEnd) / 86400000);
            if (gap > STAGE_GAP_THRESHOLD && debugEnd < todayDate && shipDate > todayDate
                && p.lifecycle_status !== 'shipped') {
                risks.push({
                    id: p.id,
                    contract_no: p.contract_no,
                    customer: p.customer,
                    process_name: p.process_name,
                    base: p.base,
                    fromStage: '调试',
                    toStage: '出货',
                    endDate: p.debug_end,
                    gap,
                    daysOverdue: gap,
                    severity: gap > 7 ? 'high' : gap > 5 ? 'medium' : 'low',
                    riskCategory: '阶段空档',
                    description: `调试计划完成后已空档 ${gap} 天，计划发货尚未开始`
                });
            }
        }
    });

    return risks;
}

module.exports = {
    detectDelayRisks,
    detectOverdueShipments,
    detectStageTimeout,
    detectStageGap,
    DEFAULT_STAGE_DURATIONS
};
