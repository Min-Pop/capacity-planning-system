/**
 * 基地过滤工具
 * 统一处理惠州/溧阳/具体仓位名称的匹配
 */

// 基地层级关系：父基地 -> 子基地列表
const BASE_HIERARCHY = {
    'huizhou': ['huizhou', 'huizhou8', 'huizhou11', 'huizhou12'],
    'liyang': ['liyang'],
    'external': ['external']
};

// 子基地 -> 父基地映射
const BASE_PARENT_MAP = {
    'huizhou8': 'huizhou',
    'huizhou11': 'huizhou',
    'huizhou12': 'huizhou'
};

/**
 * 获取基地的所有子基地（包含自身）
 * @param {string} base - 基地值
 * @returns {string[]}
 */
function getBaseSubBases(base) {
    if (!base || base === 'all') {
        return Object.values(BASE_HIERARCHY).flat();
    }
    return BASE_HIERARCHY[base] || [base];
}

/**
 * 获取子基地的父基地
 * @param {string} base - 基地值
 * @returns {string|null}
 */
function getBaseParent(base) {
    return BASE_PARENT_MAP[base] || null;
}

function normalizeBaseLabel(baseValue) {
    if (!baseValue) {
        return 'unknown';
    }

    const value = String(baseValue).trim();
    const lowerValue = value.toLowerCase();

    if (value.includes('惠州') || lowerValue.includes('huizhou')) {
        return 'huizhou';
    }

    if (value.includes('溧阳') || lowerValue.includes('liyang')) {
        return 'liyang';
    }

    if (value.includes('外包') || lowerValue.includes('external')) {
        return 'external';
    }

    return lowerValue;
}

/**
 * 匹配基地筛选
 * @param {string} baseValue - 项目中的基地原始值
 * @param {string} filter - 筛选值
 */
function matchBaseFilter(baseValue, filter = 'all') {
    if (!filter || filter === 'all') {
        return true;
    }

    if (!baseValue) {
        return false;
    }

    const rawBase = String(baseValue).trim();
    const rawFilter = String(filter).trim();

    // 完全匹配
    if (rawBase === rawFilter) {
        return true;
    }

    // 具体仓位匹配：惠州8仓 / 惠州11仓 / 惠州12仓
    const warehouseMap = {
        'huizhou8': ['8仓', '8#', '8号', '8'],
        'huizhou11': ['11仓', '11#', '11号', '11'],
        'huizhou12': ['12仓', '12#', '12号', '12']
    };

    if (warehouseMap[rawFilter]) {
        const isHuizhou = rawBase.includes('惠州') || rawBase.toLowerCase().includes('huizhou');
        const matchWarehouse = warehouseMap[rawFilter].some(kw => rawBase.includes(kw));
        return isHuizhou && matchWarehouse;
    }

    // 归一化匹配（惠州/溧阳/外包）
    const normalizedBase = normalizeBaseLabel(rawBase);
    const normalizedFilter = normalizeBaseLabel(rawFilter);

    if (normalizedFilter === 'huizhou' || normalizedFilter === 'liyang' || normalizedFilter === 'external') {
        return normalizedBase === normalizedFilter;
    }

    return rawBase.includes(rawFilter) || normalizedBase === normalizedFilter;
}

module.exports = {
    normalizeBaseLabel,
    matchBaseFilter,
    BASE_HIERARCHY,
    BASE_PARENT_MAP,
    getBaseSubBases,
    getBaseParent
};
