/**
 * 机型关键词匹配工具
 * 规则：命中用户定义关键词即归类到对应机型，否则归为“其他”
 */

const db = require('../../models/database');

function normalizeKeywords(keywords) {
    if (Array.isArray(keywords)) {
        return keywords.map(k => String(k).trim()).filter(Boolean);
    }

    if (typeof keywords === 'string') {
        return keywords.split(/[，,]/).map(k => k.trim()).filter(Boolean);
    }

    return [];
}

function inferMachineType(text, machineTypes = null) {
    const sourceText = String(text || '').trim();
    const lowerText = sourceText.toLowerCase();
    const types = machineTypes || db.getAllMachineTypes() || [];

    for (const type of types) {
        const keywords = normalizeKeywords(type.keywords);
        const matchedKeyword = keywords.find(keyword => lowerText.includes(keyword.toLowerCase()));

        if (matchedKeyword) {
            return {
                matched: true,
                machineType: type.name || type.type_name || '其他',
                matchedKeyword,
            };
        }
    }

    return {
        matched: false,
        machineType: '其他',
        matchedKeyword: null,
    };
}

module.exports = {
    normalizeKeywords,
    inferMachineType,
};
