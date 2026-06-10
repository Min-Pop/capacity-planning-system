const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const db = require('../models/database');
const { matchBaseFilter } = require('../utils/baseUtils');
const { getProjectIdentity } = require('../utils/projectIdentity');
const { detectChanges, matchProjectHistory } = require('../utils/projectHistory');

/**
 * 检测两个版本之间的字段变化
 * @param {Object} current - 当前版本
 * @param {Object} previous - 上一版本
 * @returns {Array} 变化字段列表
 */
/**
 * 格式化日期显示
 */
function formatDate(dateStr) {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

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
        projects = db.getProjectsForPlanning(weekNumber);
    } else {
        projects = db.getProjectsForPlanning('latest');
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

    // 使用稳定业务键匹配历史记录，避免不同合同串记录
    const projectIdentity = getProjectIdentity(project);
    const allProjects = db.getAllProjects();

    // 找到同一身份的所有历史版本
    const matchedProjects = matchProjectHistory(project, allProjects);

    // 按周次降序排列（最新周在前）
    matchedProjects.sort((a, b) => {
        const weekA = String(a.week_number || '');
        const weekB = String(b.week_number || '');
        return weekB.localeCompare(weekA);
    });

    // 构建历史记录，包含变化检测
    const history = matchedProjects.map((p, idx) => {
        const prevProject = matchedProjects[idx + 1] || null;
        const changes = detectChanges(p, prevProject);

        return {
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
            lifecycle_status: p.lifecycle_status || 'active',
            // 关键日期字段
            design_end: formatDate(p.design_end),
            purchase_end: formatDate(p.purchase_end),
            machine_install_start: formatDate(p.machine_install_start),
            machine_install_end: formatDate(p.machine_install_end),
            elec_install_start: formatDate(p.elec_install_start),
            elec_install_end: formatDate(p.elec_install_end),
            debug_start: formatDate(p.debug_start),
            debug_end: formatDate(p.debug_end),
            fat_start: formatDate(p.fat_start),
            fat_end: formatDate(p.fat_end),
            ship_ready_date: formatDate(p.ship_ready_date),
            ship_plan_date: formatDate(p.ship_plan_date),
            // 变化信息
            changes,
            hasChanges: changes.length > 0,
            isFirstAppearance: idx === matchedProjects.length - 1,
            isLatest: idx === 0
        };
    });

    success(res, {
        projectIdentity,
        totalVersions: history.length,
        history
    }, '获取成功');
}));

module.exports = router;
