/**
 * 批量创建机型配置
 * 根据用户提供的关键字→简称映射，为系统中所有实际出现的机型创建配置
 */

const { createMachineType } = require('../src/services/machineType/crud');
const db = require('../src/models/database');

// 用户提供的关键字→简称映射（去重后）
const keywordMappings = [
    // 焊接类
    { short_name: '超声波', keywords: ['超声波焊接机', '超声波焊接机A线', '超声波焊接机B线', '超声波焊接机B', '超声波焊接机A', '超声波接机A线', '超声波接机B线', '超声波补焊机', '超声波焊机', '超声波终焊机A线', '超声波终焊机B线', '超声波终焊机', '超声波焊接终焊机A机', '超声波焊接终焊机B机', '超声波A', '超声波B'] },
    { short_name: '超声波预焊机', keywords: ['超声波预焊机B', '超声波预焊机A', '超声波预焊机A机', '超声波预焊机B机'] },
    { short_name: '超声波辊焊机', keywords: ['超声波辊焊机'] },
    { short_name: '转接片', keywords: ['转接片焊接机B线', '转接片焊接机', '转接片焊接机A线', '转接片焊接机B', '转接片焊接机A', '极耳端盖焊', '极耳盖板激光', '连接片焊接机', '软连接焊接机', '连接片焊机', '软连接焊接机A机', '软连接焊接机B机', '转接片A', '转接片B'] },
    { short_name: '顶盖', keywords: ['顶盖焊接机B线', '顶盖焊接机', '顶盖焊接机A线', '顶盖焊接机A', '顶盖焊接机B', '线外顶盖', '顶盖满焊A', '顶盖满焊B', '顶盖焊接机A机', '顶盖焊接机B机'] },
    { short_name: '顶盖预焊机', keywords: ['顶盖预焊机A线', '顶盖预焊机B线', '端盖预焊', '顶盖预焊机', '顶盖预焊机A机', '顶盖预焊机B机', '顶盖预点焊A', '顶盖预点焊B', '入壳预焊机', '预焊机A线', '预焊机B线', '预焊机', '入壳预焊机A线', '入壳预焊机B线'] },
    { short_name: '密封钉', keywords: ['密封钉焊接机B线', '密封钉焊接机A线', '密封钉焊接机', '密封钉A', '密封钉B', '密封钉焊接机A机', '密封钉焊接机B机', '密封钉接机B线', '密封钉接机A线', '密封钉焊接', '方壳密封钉焊接机'] },
    { short_name: '圆柱密封钉', keywords: ['圆柱密封钉焊接机'] },
    { short_name: '防爆片', keywords: ['防爆片焊接机'] },
    { short_name: '填丝补焊机', keywords: ['填丝补焊机'] },

    // 检测类
    { short_name: '氦检机', keywords: ['前氦检机', '后氦检机', '一次氦检机', '二次氦检机'] },
    { short_name: 'X-RAY', keywords: ['X-RAY'] },

    // 组装类
    { short_name: 'Mylar机', keywords: ['包膜机', '包麦拉', 'myla', '包Mylar机', '包膜机B线', '包膜机A线', 'mylar机A线', 'mylar机B线', '合芯Mylar一体机', '包MylrA', '包MylrB', 'Mylar机A线', 'Mylar机B线', '包Mylar机A线', '包Mylar机B线'] },
    { short_name: 'mylar入壳', keywords: ['合芯包Mylar入壳一体机', 'mylar入壳'] },
    { short_name: '入壳机', keywords: ['入壳机', '入壳机A线', '入壳机B线', '入壳机A', '入壳机B'] },
    { short_name: '配对机', keywords: ['配对机', '配对机A线', '配对机B线', '配对机A', '配对机B'] },
    { short_name: '组盘机', keywords: ['组盘机', '组盘机A线', '组盘机B线'] },
    { short_name: '热压机', keywords: ['热压机'] },
    { short_name: '组装机', keywords: ['组装机'] },
    { short_name: '扣支架机', keywords: ['扣支架机'] },
    { short_name: '极柱铆压机', keywords: ['极柱铆压机'] },
    { short_name: '支架热熔', keywords: ['支架热熔B', '支架热熔A', '支架热熔'] },

    // 物流/输送类
    { short_name: '物流线', keywords: ['后段电芯物流线', '密封钉物流线A', '密封钉物流线B', '前段电芯物流线', '装配物流线', '壳体清洗机物流线', '后段电芯物流线（密封钉段）', '后段电芯物流线B线（顶盖物流线）', '后段电芯物流线A线（顶盖物流线）', '包膜入壳物流线（独立控制）', '密封钉物流线（独立控制）', '后段电芯物流线A机', '后段电芯物流线B机', '顶盖物流线', '后段物流线'] },
    { short_name: '顶盖铝壳输送线', keywords: ['顶盖铝壳输送线'] },

    // 清洗/模切类
    { short_name: '清洗机', keywords: ['大宽幅阳极清洗机', '壳体清洗机'] },
    { short_name: '模切机', keywords: ['模切机', '模切机（负极正向）', '模切机（负极镜像）', '模切机(正极正像)', '模切机（正极镜像）', '正极正像模切机', '正极镜像模切机', '负极正像模切机', '负极镜像模切机'] },
    { short_name: '刻蚀机', keywords: ['刻蚀机'] },
    { short_name: '蓝膜机', keywords: ['蓝膜机'] },

    // 其他
    { short_name: '刻码机', keywords: ['刻码机'] },
    { short_name: '铣钉机', keywords: ['铣钉机'] },
    { short_name: '预热炉', keywords: ['预热炉'] },
    { short_name: '软包封装机', keywords: ['软包封装机'] },
    { short_name: '堆栈机', keywords: ['堆栈机', '后段机器人堆栈机'] },
    { short_name: '多功能', keywords: ['多功能'] },
];

// 构建 short_name -> machineType 的快速查找
const mappingMap = new Map(keywordMappings.map(m => [m.short_name, m]));

function createAllMachineTypes() {
    const projects = db.getAllProjects();
    const existingTypes = db.getAllMachineTypes();
    const existingNames = new Set(existingTypes.map(t => t.name));

    // 收集项目中所有实际出现的 machine_type
    const projectTypes = new Set();
    projects.forEach(p => {
        if (p.machine_type && p.machine_type !== 'undefined') {
            projectTypes.add(p.machine_type);
        }
    });

    console.log(`项目中实际出现的机型: ${projectTypes.size} 种`);
    console.log(`已有机型配置: ${existingNames.size} 种`);

    let created = 0;
    let skipped = 0;
    let failed = 0;

    for (const typeName of projectTypes) {
        if (existingNames.has(typeName)) {
            console.log(`  [跳过] ${typeName} - 已存在`);
            skipped++;
            continue;
        }

        const mapping = mappingMap.get(typeName);
        const keywords = mapping ? mapping.keywords : [];
        // 如果有关键字映射，也把 short_name 本身作为关键字
        if (mapping && !keywords.includes(typeName)) {
            keywords.push(typeName);
        }

        try {
            createMachineType({
                name: typeName,
                short_name: typeName,
                keywords: keywords,
                description: `自动从项目数据中创建的机型配置`,
                category: guessCategory(typeName),
                coefficients: {
                    design: 1.0,
                    purchase: 0.5,
                    machine_install: 1.0,
                    elec_install: 1.0,
                    debug: 1.0
                }
            });
            console.log(`  [创建] ${typeName} ${keywords.length > 0 ? '(' + keywords.length + '个关键字)' : ''}`);
            created++;
        } catch (err) {
            console.error(`  [失败] ${typeName}: ${err.message}`);
            failed++;
        }
    }

    console.log(`\n结果: 创建 ${created}, 跳过 ${skipped}, 失败 ${failed}`);
}

function guessCategory(name) {
    const categories = {
        '焊接': ['超声波', '转接片', '顶盖', '密封钉', '防爆片', '填丝补焊机', '圆柱密封钉', '极耳'],
        '检测': ['氦检机', 'X-RAY'],
        '组装': ['Mylar机', '入壳机', '配对机', '组盘机', '热压机', '组装机', '扣支架机', '极柱铆压机', '支架热熔', 'mylar入壳', '合芯'],
        '物流': ['物流线', '输送线'],
        '模切': ['模切机', '刻蚀机', '清洗机'],
        '其他': []
    };
    for (const [cat, keys] of Object.entries(categories)) {
        if (keys.some(k => name.includes(k))) return cat;
    }
    return '其他';
}

createAllMachineTypes();
