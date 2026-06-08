/**
 * 上传路由模块 - 处理文件上传和数据导入
 * 支持单工作簿多Sheet导入
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const xlsx = require('xlsx');
const { run, query } = require('../models/database');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');
const {
    excelDateToJSDate,
    analyzeWorkbook,
    validateAnalysis,
    parseDeliverySheet,
    parseConfigSheet
} = require('../utils/excel');
const { calculateStageStats } = require('../utils/calculator');

// 文件上传配置
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '../../uploads'));
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const upload = multer({ storage });

// 临时存储解析结果（实际项目中应使用Redis或数据库）
const parseCache = new Map();

/**
 * 分析上传的Excel文件（步骤1：识别Sheet）
 * POST /api/upload/analyze
 */
router.post('/upload/analyze', upload.single('file'), asyncHandler(async (req, res) => {
    if (!req.file) {
        return error(res, '没有上传文件', 400);
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;

    try {
        // 分析工作簿
        const analysis = analyzeWorkbook(filePath);

        // 验证结果
        const validation = validateAnalysis(analysis);

        // 生成临时ID用于后续导入
        const tempId = Date.now().toString(36) + Math.random().toString(36).substr(2);

        // 缓存分析结果
        parseCache.set(tempId, {
            filePath,
            originalName,
            analysis,
            validation,
            createdAt: Date.now()
        });

        // 清理过期缓存（30分钟）
        const expireTime = 30 * 60 * 1000;
        for (const [key, value] of parseCache.entries()) {
            if (Date.now() - value.createdAt > expireTime) {
                parseCache.delete(key);
            }
        }

        success(res, {
            tempId,
            fileName: originalName,
            sheets: {
                detected: analysis.detectedSheets,
                all: analysis.sheetNames.map(name => ({
                    name,
                    type: analysis.sheetTypes[name]
                }))
            },
            stats: {
                configSheet: analysis.detectedSheets.config ? {
                    sheetName: analysis.detectedSheets.config,
                    recordCount: analysis.parseResults.config?.configs?.length || 0
                } : null,
                deliverySheet: analysis.detectedSheets.delivery ? {
                    sheetName: analysis.detectedSheets.delivery,
                    projectCount: analysis.parseResults.delivery?.projects?.length || 0,
                    columnMapping: analysis.parseResults.delivery?.columnMapping || {}
                } : null
            },
            validation: {
                valid: validation.valid,
                errors: validation.errors,
                warnings: validation.warnings
            }
        }, '分析成功');

    } catch (err) {
        return error(res, `文件解析失败: ${err.message}`, 500);
    }
}));

/**
 * 确认并执行导入（步骤2：导入数据）
 * POST /api/upload/confirm
 */
router.post('/upload/confirm', asyncHandler(async (req, res) => {
    const { tempId } = req.body;

    if (!tempId || !parseCache.has(tempId)) {
        return error(res, '导入会话已过期，请重新上传文件', 400);
    }

    const cacheData = parseCache.get(tempId);
    const { filePath, analysis } = cacheData;

    let projectsCount = 0;
    let capacityDays = 0;
    let configCount = 0;
    const importLog = [];

    try {
        // 1. 导入交付计划数据（必需）
        if (analysis.detectedSheets.delivery && analysis.parseResults.delivery) {
            const deliveryResult = analysis.parseResults.delivery;
            const projects = deliveryResult.projects;

            if (projects.length > 0) {
                // 清空现有项目数据（或根据需求改为增量更新）
                await run('DELETE FROM projects');

                for (const proj of projects) {
                    await run(`INSERT INTO projects
                        (seq_no, customer, region, batch, efficiency, process_name, contract_no, quantity,
                        po_date, current_stage, status, salesperson, customer_required_date, base,
                        design_start, design_end, purchase_end, material_issue_start, material_issue_end,
                        machine_install_start, machine_install_end, elec_install_start, elec_install_end,
                        assembly_end, debug_end, fat_start, fat_end, pack_end, ship_ready_date, ship_plan_date,
                        pmo, project_name)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            proj.seq_no || null,
                            proj.customer || null,
                            proj.region || null,
                            proj.batch || null,
                            proj.efficiency || null,
                            proj.process_name || null,
                            proj.contract_no || null,
                            proj.quantity || 1,
                            proj.po_date,
                            proj.current_stage || null,
                            proj.status || null,
                            proj.salesperson || null,
                            proj.customer_required_date,
                            proj.base || null,
                            proj.design_start,
                            proj.design_end,
                            proj.purchase_end,
                            proj.material_issue_start,
                            proj.material_issue_end,
                            proj.machine_install_start,
                            proj.machine_install_end,
                            proj.elec_install_start,
                            proj.elec_install_end,
                            proj.assembly_end,
                            proj.debug_end,
                            proj.fat_start,
                            proj.fat_end,
                            proj.pack_end,
                            proj.ship_ready_date,
                            proj.ship_plan_date,
                            proj.pmo || null,
                            proj.project_name || null
                        ]
                    );
                }

                projectsCount = projects.length;
                importLog.push(`成功导入 ${projects.length} 个项目`);

                // 2. 生成每日产能数据
                const today = new Date();
                const futureDate = new Date();
                futureDate.setMonth(futureDate.getMonth() + 6);

                for (let d = new Date(today); d <= futureDate; d.setDate(d.getDate() + 1)) {
                    const stats = calculateStageStats(projects, d);
                    const total = Object.values(stats).reduce((a, b) => a + b, 0);

                    await run(`INSERT OR REPLACE INTO daily_capacity
                        (date, design_count, purchase_count, material_issue_count, machine_install_count,
                        elec_install_count, debug_count, ship_count, total_count)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            d.toISOString().split('T')[0],
                            stats.design, stats.purchase, stats.material, stats.machine,
                            stats.elec, stats.debug, stats.ship, total
                        ]
                    );
                    capacityDays++;
                }

                importLog.push(`生成 ${capacityDays} 天产能数据`);
            }
        }

        // 3. 导入人力标准配置（可选）
        if (analysis.detectedSheets.config && analysis.parseResults.config) {
            const configResult = analysis.parseResults.config;

            // 这里可以根据实际的数据库结构调整
            // 暂存到配置表中
            if (configResult.configs && configResult.configs.length > 0) {
                configCount = configResult.configs.length;
                importLog.push(`检测到 ${configCount} 条人力标准配置（暂未导入数据库）`);
            }
        }

        // 清理缓存
        parseCache.delete(tempId);

        success(res, {
            stats: {
                projectsCount,
                capacityDays,
                configCount
            },
            log: importLog
        }, `导入完成：${projectsCount} 个项目，生成 ${capacityDays} 天产能数据`);

    } catch (err) {
        return error(res, `导入失败: ${err.message}`, 500);
    }
}));

/**
 * 取消导入并清理缓存
 * POST /api/upload/cancel
 */
router.post('/upload/cancel', (req, res) => {
    const { tempId } = req.body;

    if (tempId && parseCache.has(tempId)) {
        parseCache.delete(tempId);
    }

    success(res, null, '取消成功');
});

/**
 * 传统上传接口（向后兼容）
 * POST /api/upload
 */
router.post('/upload', upload.single('file'), asyncHandler(async (req, res) => {
    if (!req.file) {
        return error(res, '没有上传文件', 400);
    }

    const filePath = req.file.path;

    try {
        // 使用新的分析功能
        const analysis = analyzeWorkbook(filePath);
        const validation = validateAnalysis(analysis);

        if (!validation.valid) {
            return error(res, validation.errors.join('; '), 400);
        }

        let projectsCount = 0;
        let capacityDays = 0;

        // 导入交付计划
        if (analysis.parseResults.delivery) {
            const deliveryResult = analysis.parseResults.delivery;
            const projects = deliveryResult.projects;

            // 清空并重新导入
            await run('DELETE FROM projects');

            for (const proj of projects) {
                await run(`INSERT INTO projects
                    (seq_no, customer, region, batch, efficiency, process_name, contract_no, quantity,
                    po_date, current_stage, status, salesperson, customer_required_date, base,
                    design_start, design_end, purchase_end, material_issue_start, material_issue_end,
                    machine_install_start, machine_install_end, elec_install_start, elec_install_end,
                    assembly_end, debug_end, fat_start, fat_end, pack_end, ship_ready_date, ship_plan_date,
                    pmo, project_name)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        proj.seq_no || null, proj.customer || null, proj.region || null,
                        proj.batch || null, proj.efficiency || null,
                        proj.process_name || null, proj.contract_no || null, proj.quantity || 1,
                        proj.po_date, proj.current_stage || null, proj.status || null,
                        proj.salesperson || null, proj.customer_required_date, proj.base || null,
                        proj.design_start, proj.design_end, proj.purchase_end,
                        proj.material_issue_start, proj.material_issue_end, proj.machine_install_start,
                        proj.machine_install_end, proj.elec_install_start, proj.elec_install_end,
                        proj.assembly_end, proj.debug_end, proj.fat_start, proj.fat_end,
                        proj.pack_end, proj.ship_ready_date, proj.ship_plan_date,
                        proj.pmo || null, proj.project_name || null
                    ]
                );
            }

            projectsCount = projects.length;

            // 生成产能数据
            const today = new Date();
            const futureDate = new Date();
            futureDate.setMonth(futureDate.getMonth() + 6);

            for (let d = new Date(today); d <= futureDate; d.setDate(d.getDate() + 1)) {
                const stats = calculateStageStats(projects, d);
                const total = Object.values(stats).reduce((a, b) => a + b, 0);

                await run(`INSERT OR REPLACE INTO daily_capacity
                    (date, design_count, purchase_count, material_issue_count, machine_install_count,
                    elec_install_count, debug_count, ship_count, total_count)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        d.toISOString().split('T')[0],
                        stats.design, stats.purchase, stats.material, stats.machine,
                        stats.elec, stats.debug, stats.ship, total
                    ]
                );
                capacityDays++;
            }
        }

        success(res, {
            projectsCount,
            capacityDays
        }, `成功导入 ${projectsCount} 个项目，生成 ${capacityDays} 天产能数据`);

    } catch (err) {
        return error(res, `导入失败: ${err.message}`, 500);
    }
}));

// 导出配置模板
router.get('/export-config-template', asyncHandler(async (req, res) => {
    const workbook = xlsx.utils.book_new();

    // 人力配置工作表
    const manpowerData = [
        ['阶段名称', '阶段代码', '单机人力需求', '现有人力', '说明'],
        ['设计阶段', 'design', 0.5, 50, '每机台需要的设计人力（人/台）'],
        ['采购阶段', 'purchase', 0.2, 30, '每机台需要的采购人力（人/台）'],
        ['发料阶段', 'material', 0.3, 40, '每机台需要的发料人力（人/台）'],
        ['机装阶段', 'machine', 2.0, 200, '每机台需要的机装人力（人/台）'],
        ['电装阶段', 'elec', 1.5, 150, '每机台需要的电装人力（人/台）'],
        ['调试阶段', 'debug', 1.0, 180, '每机台需要的调试人力（人/台）'],
        ['发货阶段', 'ship', 0.5, 50, '每机台需要的发货人力（人/台）']
    ];
    const manpowerSheet = xlsx.utils.aoa_to_sheet(manpowerData);
    xlsx.utils.book_append_sheet(workbook, manpowerSheet, '人力配置');

    // 机型配置工作表
    const machineData = [
        ['机型名称', '关键字（逗号分隔）', '说明', '设计阶段', '采购阶段', '发料阶段', '机装阶段', '电装阶段', '调试阶段', '发货阶段'],
        ['焊接机', '焊接,焊机,密封钉,顶盖,转接片,极耳', '焊接相关设备', 0.6, 0.25, 0.35, 2.5, 2.0, 1.2, 0.6],
        ['清洗机', '清洗,阳极,阴极', '清洗相关设备', 0.5, 0.2, 0.3, 2.0, 1.2, 0.8, 0.5],
        ['检测设备', '检测,测试,FAT,CT,AI检测', '检测相关设备', 0.4, 0.2, 0.25, 1.5, 1.8, 1.0, 0.4],
        ['通用设备', '*', '默认匹配所有未匹配机型', 0.5, 0.2, 0.3, 2.0, 1.5, 1.0, 0.5]
    ];
    const machineSheet = xlsx.utils.aoa_to_sheet(machineData);
    xlsx.utils.book_append_sheet(workbook, machineSheet, '机型配置');

    // 使用说明工作表
    const helpData = [
        ['产能规划与人力匹配系统 - 配置模板使用说明'],
        [''],
        ['一、人力配置表说明'],
        ['1. 阶段名称', '各生产阶段的名称，请勿修改'],
        ['2. 阶段代码', '系统内部使用的代码，请勿修改'],
        ['3. 单机人力需求', '每台机器在该阶段需要的人力（单位：人/台）'],
        ['4. 现有人力', '该阶段现有的可用人力'],
        [''],
        ['二、机型配置表说明'],
        ['1. 机型名称', '自定义的机型分类名称'],
        ['2. 关键字', '匹配该机型使用的关键字，多个关键字用逗号分隔'],
        ['3. 说明', '该机型的描述说明'],
        ['4. 各阶段人力', '该机型在各阶段相对于通用设备的人力系数或具体值'],
        ['5. 通配符', '机型关键字填写"*"表示匹配所有未被其他机型匹配的工序'],
        [''],
        ['三、导入说明'],
        ['1. 在配置页面点击"导入WPS配置"按钮'],
        ['2. 选择按此模板编辑的Excel文件'],
        ['3. 系统会自动读取"人力配置"和"机型配置"工作表'],
        ['4. 导入后会覆盖现有配置，请谨慎操作']
    ];
    const helpSheet = xlsx.utils.aoa_to_sheet(helpData);
    xlsx.utils.book_append_sheet(workbook, helpSheet, '使用说明');

    const filename = `产能规划配置模板_${new Date().toISOString().split('T')[0]}.xlsx`;
    const filePath = path.join(__dirname, '../../uploads', filename);

    xlsx.writeFile(workbook, filePath);

    res.download(filePath, filename);
}));

// 导入配置
router.post('/import-config', upload.single('file'), asyncHandler(async (req, res) => {
    if (!req.file) {
        return error(res, '没有上传文件', 400);
    }

    const filePath = req.file.path;
    const workbook = xlsx.readFile(filePath);

    let manpowerCount = 0;
    let machineCount = 0;

    // 导入人力配置
    if (workbook.SheetNames.includes('人力配置')) {
        const manpowerSheet = workbook.Sheets['人力配置'];
        const manpowerData = xlsx.utils.sheet_to_json(manpowerSheet, { header: 1, defval: '' });

        await run('DELETE FROM manpower_config');

        for (let i = 1; i < manpowerData.length; i++) {
            const row = manpowerData[i];
            if (!row[0]) continue;

            await run(`INSERT INTO manpower_config
                (stage_name, stage_code, manpower_per_machine, current_manpower)
                VALUES (?, ?, ?, ?)`,
                [row[0], row[1], parseFloat(row[2]) || 0, parseInt(row[3]) || 0]
            );
            manpowerCount++;
        }
    }

    // 导入机型配置
    if (workbook.SheetNames.includes('机型配置')) {
        const machineSheet = workbook.Sheets['机型配置'];
        const machineData = xlsx.utils.sheet_to_json(machineSheet, { header: 1, defval: '' });

        await run('DELETE FROM machine_type_manpower');
        await run('DELETE FROM machine_types');

        const stageCodes = ['design', 'purchase', 'material', 'machine', 'elec', 'debug', 'ship'];
        const stageNames = ['设计阶段', '采购阶段', '发料阶段', '机装阶段', '电装阶段', '调试阶段', '发货阶段'];

        for (let i = 1; i < machineData.length; i++) {
            const row = machineData[i];
            if (!row[0]) continue;

            const typeResult = await run(
                'INSERT INTO machine_types (type_name, keywords, description) VALUES (?, ?, ?)',
                [row[0], row[1], row[2] || '']
            );

            const typeId = typeResult.id;

            for (let j = 0; j < stageCodes.length; j++) {
                const manpower = parseFloat(row[3 + j]) || 0;
                await run(`INSERT INTO machine_type_manpower
                    (machine_type_id, stage_code, stage_name, manpower_per_machine)
                    VALUES (?, ?, ?, ?)`,
                    [typeId, stageCodes[j], stageNames[j], manpower]
                );
            }
            machineCount++;
        }
    }

    success(res, {
        manpowerCount,
        machineCount
    }, `成功导入 ${manpowerCount} 条人力配置，${machineCount} 种机型配置`);
}));

// 重置配置
router.post('/reset-config', asyncHandler(async (req, res) => {
    await run('DELETE FROM machine_type_manpower');
    await run('DELETE FROM machine_types');
    await run('DELETE FROM manpower_config');

    success(res, null, '所有配置已重置，请重新配置机型和人力参数');
}));

module.exports = router;
