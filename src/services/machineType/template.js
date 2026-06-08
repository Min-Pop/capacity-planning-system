/**
 * 机型系数模板管理模块
 * 支持一个机型配置多个模板（标准/复杂/改造等）
 */

const db = require('../../models/database');
const { v4: uuidv4 } = require('uuid');

const DEFAULT_TEMPLATES = [
    {
        machine_type: '超声波',
        templates: [
            {
                name: '标准配置',
                matchRules: { keywords: ['超声波'], complexity: 'standard' },
                coefficients: { design: 1, purchase: 0.5, machine: 2.5, elec: 1.8, debug: 2.0 },
                duration: { design: 30, machine: 25, elec: 15, debug: 20 }
            }
        ]
    },
    {
        machine_type: '转接片',
        templates: [
            {
                name: '标准配置',
                matchRules: { keywords: ['转接片', '正负极', '扣支架'], complexity: 'standard' },
                coefficients: { design: 1, purchase: 0.5, machine: 3.0, elec: 2.2, debug: 2.5 },
                duration: { design: 35, machine: 30, elec: 18, debug: 25 }
            }
        ]
    },
    {
        machine_type: '顶盖焊',
        templates: [
            {
                name: '标准配置',
                matchRules: { keywords: ['顶盖焊', '顶盖焊接'], complexity: 'standard' },
                coefficients: { design: 1, purchase: 0.5, machine: 2.8, elec: 2.0, debug: 2.2 },
                duration: { design: 32, machine: 28, elec: 16, debug: 22 }
            }
        ]
    },
    {
        machine_type: '密封钉',
        templates: [
            {
                name: '标准配置',
                matchRules: { keywords: ['密封钉'], complexity: 'standard' },
                coefficients: { design: 1, purchase: 0.5, machine: 2.5, elec: 1.8, debug: 2.0 },
                duration: { design: 30, machine: 25, elec: 15, debug: 20 }
            }
        ]
    }
];

/**
 * 初始化默认模板
 */
function initDefaultTemplates() {
    const data = db.readDB();
    if (!data.machineTemplates || data.machineTemplates.length === 0) {
        data.machineTemplates = [];
        
        for (const mt of DEFAULT_TEMPLATES) {
            for (const tpl of mt.templates) {
                data.machineTemplates.push({
                    id: uuidv4(),
                    machine_type: mt.machine_type,
                    ...tpl,
                    isDefault: true,
                    priority: 100,
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                });
            }
        }
        
        db.writeDB(data);
    }
}

/**
 * 获取所有模板
 */
function getAllTemplates() {
    initDefaultTemplates();
    const data = db.readDB();
    return data.machineTemplates || [];
}

/**
 * 按机型获取模板
 */
function getTemplatesByMachineType(machineType) {
    const templates = getAllTemplates();
    return templates
        .filter(t => t.machine_type === machineType)
        .sort((a, b) => b.priority - a.priority);
}

/**
 * 获取单个模板
 */
function getTemplate(id) {
    const templates = getAllTemplates();
    return templates.find(t => t.id === id);
}

/**
 * 创建模板
 */
function createTemplate(data) {
    const dbData = db.readDB();
    if (!dbData.machineTemplates) dbData.machineTemplates = [];
    
    const template = {
        id: uuidv4(),
        machine_type: data.machine_type,
        name: data.name || '标准配置',
        matchRules: {
            keywords: data.matchRules?.keywords || [],
            complexity: data.matchRules?.complexity || 'standard',
            minQuantity: data.matchRules?.minQuantity || 1,
            maxQuantity: data.matchRules?.maxQuantity || 999
        },
        coefficients: {
            design: data.coefficients?.design ?? 1,
            purchase: data.coefficients?.purchase ?? 0.5,
            machine: data.coefficients?.machine ?? 1,
            elec: data.coefficients?.elec ?? 1,
            debug: data.coefficients?.debug ?? 1
        },
        duration: {
            design: data.duration?.design ?? 30,
            machine: data.duration?.machine ?? 25,
            elec: data.duration?.elec ?? 15,
            debug: data.duration?.debug ?? 20
        },
        isDefault: false,
        priority: data.priority ?? 100,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    dbData.machineTemplates.push(template);
    db.writeDB(dbData);
    
    return template;
}

/**
 * 更新模板
 */
function updateTemplate(id, data) {
    const dbData = db.readDB();
    const index = dbData.machineTemplates.findIndex(t => t.id === id);
    
    if (index === -1) return null;
    
    const template = dbData.machineTemplates[index];
    
    dbData.machineTemplates[index] = {
        ...template,
        ...data,
        id: template.id,
        updatedAt: new Date().toISOString()
    };
    
    db.writeDB(dbData);
    return dbData.machineTemplates[index];
}

/**
 * 删除模板
 */
function deleteTemplate(id) {
    const dbData = db.readDB();
    dbData.machineTemplates = dbData.machineTemplates.filter(t => t.id !== id);
    db.writeDB(dbData);
    return true;
}

/**
 * 匹配项目到模板
 * @param {Object} project - 项目数据
 * @returns {Object} 匹配的模板
 */
function matchTemplate(project) {
    const templates = getAllTemplates();
    const processName = project.process_name || '';
    const quantity = project.quantity || 1;
    
    // 按优先级排序
    const sorted = templates.sort((a, b) => b.priority - a.priority);
    
    for (const template of sorted) {
        const rules = template.matchRules;
        
        // 关键字匹配
        if (rules.keywords && rules.keywords.length > 0) {
            const hasKeyword = rules.keywords.some(kw => 
                processName.toLowerCase().includes(kw.toLowerCase())
            );
            if (!hasKeyword) continue;
        }
        
        // 数量范围匹配
        if (rules.minQuantity !== undefined && quantity < rules.minQuantity) continue;
        if (rules.maxQuantity !== undefined && quantity > rules.maxQuantity) continue;
        
        return template;
    }
    
    // 返回默认模板
    return {
        machine_type: '未知',
        name: '默认配置',
        coefficients: { design: 1, purchase: 0.5, machine: 1, elec: 1, debug: 1 },
        duration: { design: 30, machine: 25, elec: 15, debug: 20 }
    };
}

/**
 * 批量匹配项目
 */
function batchMatchTemplates(projects) {
    return projects.map(p => ({
        project: p,
        template: matchTemplate(p),
        inferredType: matchTemplate(p).machine_type
    }));
}

/**
 * 获取机型列表（去重）
 */
function getMachineTypeList() {
    const templates = getAllTemplates();
    const types = [...new Set(templates.map(t => t.machine_type))];
    return types.map(type => ({
        name: type,
        templateCount: templates.filter(t => t.machine_type === type).length,
        keywords: templates
            .filter(t => t.machine_type === type)
            .flatMap(t => t.matchRules?.keywords || [])
    }));
}

module.exports = {
    initDefaultTemplates,
    getAllTemplates,
    getTemplatesByMachineType,
    getTemplate,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    matchTemplate,
    batchMatchTemplates,
    getMachineTypeList
};
