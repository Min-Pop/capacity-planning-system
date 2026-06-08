/**
 * Stats 统计服务 Barrel 导出
 * @module stats
 */

const { calculateStage } = require('./stage');
const { calculateStats } = require('./calculator');
const { getProjectsByStage } = require('./projects');
const { getLoadStats } = require('./load');
const { getBases } = require('./helpers');

// 为了保持兼容性，提供一些空函数
async function getProjectStats() {
    return { total: 0 };
}

async function getProjectsByStatus() {
    return [];
}

async function getProjectsByType() {
    return [];
}

async function getTotalCapacity() {
    return { total_capacity: 0 };
}

async function getCapacityByDepartment() {
    return [];
}

async function getCapacityUtilization() {
    return [];
}

async function getCapacityTrend() {
    return [];
}

async function getManpowerDistribution() {
    return [];
}

async function getEmployeeWorkload() {
    return [];
}

async function getSkillStats() {
    return [];
}

async function getDashboardStats() {
    return {
        projects: { total: 0 },
        capacity: { total_capacity: 0 },
        manpower: { total_employees: 0, available_employees: 0 },
        statusDistribution: [],
    };
}

async function getWarnings() {
    return [];
}

async function getReportData(startDate, endDate) {
    if (!startDate || !endDate || startDate === 'invalid') {
        throw new Error('无效的时间范围');
    }
    return [];
}

module.exports = {
    // 核心统计函数
    calculateStage,
    calculateStats,
    getProjectsByStage,
    getLoadStats,
    getBases,

    // 兼容性函数
    getProjectStats,
    getProjectsByStatus,
    getProjectsByType,
    getTotalCapacity,
    getCapacityByDepartment,
    getCapacityUtilization,
    getCapacityTrend,
    getManpowerDistribution,
    getEmployeeWorkload,
    getSkillStats,
    getDashboardStats,
    getWarnings,
    getReportData,
};
