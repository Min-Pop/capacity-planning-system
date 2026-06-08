/**
 * 上传路由模块 - 针对实际交付计划文件优化
 * 处理 "每周二：更新各项目内（外）交付计划.xlsx" 格式
 */

const express = require('express');
const router = express.Router();
const path = require('path');
const xlsx = require('xlsx');
const fs = require('fs');

// 使用新的 Excel 解析器
const { analyzeWorkbook, validateAnalysis } = require('../utils/excel-real');
const db = require('../models/database');
const { asyncHandler } = require('../middleware/error');
const { success, error } = require('../utils/response');

// 确保 uploads 目录存在
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// 临时存储解析结果
const parseCache = new Map();

/**
 * 分析上传的Excel文件
 * POST /api/upload/analyze-real
 */
router.post('/analyze-real', asyncHandler(async (req, res) => {
    // 获取上传的文件（使用 express-fileupload）
    if (!req.files || !req.files.file) {
        return error(res, '没有上传文件', 400);
    }

    const uploadedFile = req.files.file;
    const tempFilePath = path.join(uploadsDir, Date.now() + '-' + uploadedFile.name);

    // 保存临时文件
    await uploadedFile.mv(tempFilePath);

    try {
        // 分析工作簿
        const analysis = analyzeWorkbook(tempFilePath);

        // 验证结果
        const validation = validateAnalysis(analysis);

        // 生成临时ID
        const tempId = Date.now().toString(36) + Math.random().toString(36).substr(2);

        // 缓存分析结果
        parseCache.set(tempId, {
            filePath: tempFilePath,
            originalName: uploadedFile.name,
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

        // 获取解析结果 - 合并多张表的数据
        const internalResult = analysis.parseResults.internal;
        const externalResult = analysis.parseResults.external;

        // 合并所有项目数据用于统计
        const allProjects = [];
        if (internalResult?.projects) {
            internalResult.projects.forEach(p => allProjects.push({ ...p, sheet_source: 'internal' }));
        }
        if (externalResult?.projects) {
            externalResult.projects.forEach(p => allProjects.push({ ...p, sheet_source: 'external' }));
        }

        // 统计基地分布（只按 base 字段统计，避免 region 与 base 混淆）
        let huizhouCount = 0;
        let liyangCount = 0;
        allProjects.forEach(proj => {
            const base = String(proj.base || '');
            if (base.includes('惠州')) {
                huizhouCount++;
            } else if (base.includes('溧阳')) {
                liyangCount++;
            }
        });

        // 合并统计数据
        const totalProjectCount = allProjects.length;

        // 优先使用对内交付计划作为预览，如果没有则使用对外交付计划
        const primaryResult = internalResult || externalResult;

        // 为预览数据添加来源标记
        const previewWithSource = allProjects.slice(0, 5).map(p => ({
            ...p,
            sheet_source: p.sheet_source === 'external' ? '对外交付计划' : '对内交付计划'
        }));

        success(res, {
            tempId,
            fileName: uploadedFile.name,
            sheets: {
                detected: analysis.detectedSheets,
                all: analysis.sheetNames
            },
            stats: {
                projectCount: totalProjectCount,
                internalCount: internalResult?.projects?.length || 0,
                externalCount: externalResult?.projects?.length || 0,
                baseStats: {
                    huizhou: huizhouCount,
                    liyang: liyangCount
                },
                columnMapping: primaryResult?.columnMapping || {}
            },
            preview: previewWithSource,
            validation: {
                valid: validation.valid,
                errors: validation.errors,
                warnings: validation.warnings
            }
        }, '分析成功');

    } catch (err) {
        // 清理临时文件
        if (fs.existsSync(tempFilePath)) {
            fs.unlinkSync(tempFilePath);
        }

        return error(res, `文件解析失败: ${err.message}`, 500);
    }
}));

/**
 * 确认并执行导入
 * POST /api/upload/confirm-real
 * 支持选择要导入的工作表: { tempId, weekNumber, selectedSheets: ['internal', 'external'] }
 */
router.post('/confirm-real', asyncHandler(async (req, res) => {
    const { tempId, weekNumber, selectedSheets } = req.body;

    if (!tempId || !parseCache.has(tempId)) {
        return error(res, '导入会话已过期，请重新上传文件', 400);
    }

    const cacheData = parseCache.get(tempId);
    const { filePath, analysis } = cacheData;

    let projectsCount = 0;
    const importLog = [];

    try {
        const internalResult = analysis.parseResults.internal;
        const externalResult = analysis.parseResults.external;

        // 根据用户选择决定导入哪些表
        const importInternal = !selectedSheets || selectedSheets.includes('internal');
        const importExternal = !selectedSheets || selectedSheets.includes('external');

        // 合并选中的项目数据
        const allProjects = [];

        if (importInternal && internalResult?.projects) {
            internalResult.projects.forEach(proj => {
                proj.sheet_source = '对内交付计划';
                allProjects.push(proj);
            });
        }

        if (importExternal && externalResult?.projects) {
            externalResult.projects.forEach(proj => {
                proj.sheet_source = '对外交付计划';
                allProjects.push(proj);
            });
        }

        if (allProjects.length === 0) {
            throw new Error('没有可导入的项目数据，请至少选择一个工作表');
        }

        // 去重：有合同号（含DX）按 customer+region+process+batch+contract_no 去重
        //        无合同号（不含DX）按 customer+region+process+batch 去重
        const seen = new Set();
        const uniqueProjects = allProjects.filter(proj => {
            const hasContract = proj.contract_no && String(proj.contract_no).includes('DX');
            const key = hasContract
                ? `${proj.customer || ''}|${proj.region || ''}|${proj.process_name || ''}|${proj.batch || ''}|${proj.contract_no || ''}`
                : `${proj.customer || ''}|${proj.region || ''}|${proj.process_name || ''}|${proj.batch || ''}`;
            if (seen.has(key)) {
                return false;
            }
            seen.add(key);
            return true;
        });

        if (uniqueProjects.length < allProjects.length) {
            importLog.push(`去重：过滤了 ${allProjects.length - uniqueProjects.length} 个重复项目`);
        }

        // 清理同一周次的旧数据
        const targetWeek = weekNumber || getCurrentWeek();
        const deletedCount = db.deleteProjectsByWeek(targetWeek);
        if (deletedCount > 0) {
            importLog.push(`已清理周次 ${targetWeek} 的旧数据：${deletedCount} 个项目`);
        }

        // 导入项目数据
        for (const proj of uniqueProjects) {
            // 添加周次信息
            proj.week_number = targetWeek;
            proj.data_version = 1;
            proj.imported_at = new Date().toISOString();

            // 插入数据库
            db.createProject(proj);
            projectsCount++;
        }

        importLog.push(`成功导入 ${projectsCount} 个项目`);
        if (importInternal && internalResult?.projects) {
            importLog.push(`- 对内交付计划: ${internalResult.projects.length} 个`);
        }
        if (importExternal && externalResult?.projects) {
            importLog.push(`- 对外交付计划: ${externalResult.projects.length} 个`);
        }

        // 创建周版本记录
        try {
            const existingVersion = db.getWeeklyVersion(targetWeek);
            if (existingVersion) {
                // 更新现有记录
                existingVersion.project_count = projectsCount;
                existingVersion.imported_at = new Date().toISOString();
                existingVersion.file_name = cacheData.originalName;
            } else {
                // 创建新记录
                db.createWeeklyVersion({
                    week_number: targetWeek,
                    project_count: projectsCount,
                    imported_at: new Date().toISOString(),
                    file_name: cacheData.originalName
                });
            }
        } catch (e) {
            console.log('创建周版本记录失败:', e.message);
        }

        // 执行全局数据清理（保留每组最新周次记录）
        try {
            const cleanedCount = db.cleanupProjectHistory();
            if (cleanedCount > 0) {
                importLog.push(`数据清理：移除了 ${cleanedCount} 条历史重复记录`);
            }
        } catch (cleanupErr) {
            console.log('数据清理失败:', cleanupErr.message);
        }

        // 清理缓存
        parseCache.delete(tempId);
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }

        success(res, {
            stats: {
                projectsCount
            },
            log: importLog
        }, `导入完成：${projectsCount} 个项目`);

    } catch (err) {
        return error(res, `导入失败: ${err.message}`, 500);
    }
}));

/**
 * 下载导入模板
 * GET /api/upload/template
 */
router.get('/template', (req, res) => {
    const templatePath = path.join(__dirname, '../../每周二：更新各项目内（外）交付计划.xlsx');

    if (!fs.existsSync(templatePath)) {
        // 如果没有实际文件，创建一个示例模板
        return createAndDownloadTemplate(res);
    }

    // 下载实际文件作为模板
    res.download(templatePath, '交付计划导入模板.xlsx');
});

/**
 * 创建并下载示例模板
 */
function createAndDownloadTemplate(res) {
    const workbook = xlsx.utils.book_new();

    // 创建示例数据
    const templateData = [
        ['序号', '客户', '区域/拉线', '批次', '效率\n（PPM）', '工序名称', '合同名称', '数量', 'PO\n日期', '当前阶段', '目前状态', '业务员', '客户需求时间', '装配基地', '机械长交期下单', '电子长交期下单', '2D出图\n/BOM', '外罩/蓝本\n下单时间', '电气清单\n完成时间', '电气线束下单时间', 'PMC\n推单', '外购件\n齐料时间', '加工件\n齐料时间', '仓库发料\n开始时间', '仓库发料\n完成时间', '机装\n开始时间', '机装\n完成时间', '电装\n开始时间', '电装\n完成时间', '总装\n完成时间', '调试\n开始时间', '下载\n程序', '通电对IO', '工位手动、复位', '工位带料\n精调', '空跑', '带料\n跑机', '关键工位稳定测试', '工艺/功能调试', '全日制\n跑机', '调试\n完成时间', 'FAT\n开始时间', 'FAT整改完成时间', '检验/打包\n完成时间', '满足发货\n时间', '计划\n发货时间', '备注', 'PMO', '项目名称'],
        [1, 'ATL', '惠州11仓', 1, '18PPM', '顶盖焊接机', 'DX2501-001', 1, '2025-01-15', '调试中', '正常', '张三', '2025-03-15', '惠州', '2025-01-10', '2025-01-12', '2025-01-20', '2025-01-25', '2025-01-22', '2025-01-28', '2025-02-01', '2025-02-20', '2025-02-20', '2025-02-25', '2025-02-26', '2025-03-01', '2025-03-10', '2025-03-11', '2025-03-20', '2025-03-20', '2025-03-21', '2025-03-21', '2025-03-22', '2025-03-23', '2025-03-24', '2025-03-25', '2025-03-26', '2025-03-27', '2025-03-28', '2025-03-28', '2025-03-28', '2025-03-30', '2025-04-01', '2025-04-02', '2025-04-03', '2025-04-04', '2025-04-05', '', '李四', '顶盖焊接项目'],
        [2, 'CATL', '溧阳L1', 2, '33PPM', '密封钉焊接机', 'JSDX2502-015', 1, '2025-02-01', '机装中', '正常', '王五', '2025-04-20', '溧阳', '2025-02-05', '2025-02-08', '2025-02-15', '2025-02-20', '2025-02-18', '2025-02-25', '2025-03-01', '2025-03-15', '2025-03-15', '2025-03-20', '2025-03-21', '2025-03-25', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '2025-04-25', '', '赵六', '密封钉项目']
    ];

    const worksheet = xlsx.utils.aoa_to_sheet(templateData);
    xlsx.utils.book_append_sheet(workbook, worksheet, '对内交付计划汇总');

    // 使用说明
    const helpData = [
        ['交付计划导入模板使用说明'],
        [''],
        ['一、必填字段'],
        ['1. 工序名称', '设备的工序类型，如"顶盖焊接机"、"密封钉焊接机"'],
        ['2. 合同名称', '项目合同编号或名称'],
        ['3. 区域/拉线', '项目所在区域，如"惠州11仓"、"溧阳L1"'],
        ['4. 计划发货时间', '预计发货日期'],
        [''],
        ['二、关键日期字段'],
        ['1. 机装开始/完成时间', '机械装配阶段的时间'],
        ['2. 电装开始/完成时间', '电气装配阶段的时间'],
        ['3. 调试完成时间', '设备调试完成的日期'],
        [''],
        ['三、其他字段'],
        ['其他字段可选填，用于更详细的项目跟踪'],
        [''],
        ['四、注意事项'],
        ['1. 日期格式支持：2025-01-15 或 Excel 日期格式'],
        ['2. 第一行是表头，请勿删除或修改'],
        ['3. 从第二行开始填写实际数据'],
        ['4. 保存文件时使用 .xlsx 格式']
    ];

    const helpSheet = xlsx.utils.aoa_to_sheet(helpData);
    xlsx.utils.book_append_sheet(workbook, helpSheet, '使用说明');

    const filename = `交付计划导入模板_${new Date().toISOString().split('T')[0]}.xlsx`;
    const filePath = path.join(uploadsDir, filename);

    xlsx.writeFile(workbook, filePath);

    res.download(filePath, filename, (err) => {
        // 下载完成后删除临时文件
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    });
}

/**
 * 清空所有项目数据
 * POST /api/upload/clear-all
 */
router.post('/clear-all', asyncHandler(async (req, res) => {
    const { confirm } = req.body;

    if (confirm !== 'yes') {
        return error(res, '请设置 confirm: "yes" 确认清空所有数据', 400);
    }

    const count = db.clearAllProjects();

    success(res, { deletedCount: count }, `已清空所有数据，共删除 ${count} 个项目`);
}));

/**
 * 按周次删除项目数据
 * POST /api/upload/clear-by-week
 */
router.post('/clear-by-week', asyncHandler(async (req, res) => {
    const { weekNumber } = req.body;

    if (!weekNumber) {
        return error(res, '请提供周次 weekNumber', 400);
    }

    const count = db.deleteProjectsByWeek(weekNumber);

    success(res, { deletedCount: count, weekNumber }, `已删除周次 ${weekNumber} 的数据，共 ${count} 个项目`);
}));

/**
 * 获取导入历史列表
 * GET /api/upload/history
 */
router.get('/history', asyncHandler(async (req, res) => {
    // 从项目中统计导入历史（按周次分组）
    const projects = db.getAllProjects();

    // 按周次分组统计
    const weekMap = {};
    projects.forEach(p => {
        const week = p.week_number || '未知';
        if (!weekMap[week]) {
            weekMap[week] = {
                weekNumber: week,
                count: 0,
                huizhou: 0,
                liyang: 0,
                importedAt: p.imported_at,
                fileName: '每周二：更新各项目内（外）交付计划.xlsx'
            };
        }
        weekMap[week].count++;
        // 统计基地（根据base字段或region判断）
        const base = String(p.base || '');
        const region = String(p.region || '');
        if (base.includes('惠州') || region.includes('惠州')) {
            weekMap[week].huizhou++;
        } else if (base.includes('溧阳') || region.includes('溧阳')) {
            weekMap[week].liyang++;
        }
        // 保留最早的导入时间
        if (p.imported_at && p.imported_at < weekMap[week].importedAt) {
            weekMap[week].importedAt = p.imported_at;
        }
    });

    // 转换为数组并排序（最新的在前）
    const history = Object.values(weekMap).sort((a, b) => {
        return new Date(b.importedAt || 0) - new Date(a.importedAt || 0);
    });

    success(res, history, '获取成功');
}));

/**
 * 获取指定周次的项目详情
 * GET /api/upload/history/:weekNumber
 */
router.get('/history/:weekNumber', asyncHandler(async (req, res) => {
    const { weekNumber } = req.params;
    const projects = db.getProjectsByWeek(weekNumber);

    success(res, {
        weekNumber,
        count: projects.length,
        data: projects
    }, '获取成功');
}));

/**
 * 获取当前周次
 */
function getCurrentWeek() {
    const now = new Date();
    const year = now.getFullYear();
    const start = new Date(year, 0, 1);
    const days = Math.floor((now - start) / (24 * 60 * 60 * 1000));
    const week = Math.ceil((days + start.getDay() + 1) / 7);
    return `${year}-W${week.toString().padStart(2, '0')}`;
}

module.exports = router;
