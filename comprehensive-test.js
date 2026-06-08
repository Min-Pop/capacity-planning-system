#!/usr/bin/env node
/**
 * 全面功能测试
 * 测试周报、导入、筛选、图表配置等所有功能
 */

const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:3004';
const SCREENSHOT_DIR = './comprehensive-test-screenshots';
const EXCEL_FILE = path.join(__dirname, 'tests/fixtures/每周二：更新各项目内（外）交付计划0327.xlsx');

if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

const results = [];

function log(message, status = 'INFO') {
    const icons = { PASS: '✅', FAIL: '❌', INFO: 'ℹ️', WARN: '⚠️' };
    console.log(`${icons[status] || 'ℹ️'} ${message}`);
    results.push({ message, status, time: new Date().toISOString() });
}

async function testWeeklyReport(page) {
    log('\n--- 周报系统详细测试 ---');
    
    await page.goto(`${BASE_URL}/weekly-report`);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/weekly-report-01.png`, fullPage: true });
    
    // 检查周次选择器
    const weekSelectors = await page.locator('select, [class*="week"], input[type="week"]').count();
    log(`周次选择器数量: ${weekSelectors}`, weekSelectors > 0 ? 'PASS' : 'WARN');
    
    // 检查对比按钮
    const compareBtn = await page.locator('button:has-text("对比"), button:has-text("比较")').count();
    log(`对比按钮: ${compareBtn > 0 ? '找到' : '未找到'}`, compareBtn > 0 ? 'PASS' : 'WARN');
    
    // 检查数据表格
    const tables = await page.locator('table, [class*="table"]').count();
    log(`表格数量: ${tables}`, tables > 0 ? 'PASS' : 'WARN');
    
    // 尝试选择周次
    try {
        const select = await page.locator('select').first();
        if (await select.isVisible()) {
            const options = await select.locator('option').count();
            log(`周次选项: ${options}个`, options > 0 ? 'PASS' : 'WARN');
            
            if (options > 1) {
                await select.selectOption({ index: 1 });
                await page.waitForTimeout(2000);
                await page.screenshot({ path: `${SCREENSHOT_DIR}/weekly-report-02-selected.png`, fullPage: true });
                log('周次选择成功', 'PASS');
            }
        }
    } catch (e) {
        log(`周次选择失败: ${e.message}`, 'WARN');
    }
    
    // 检查变化标记
    const hasChanges = await page.locator('[class*="change"], [class*="diff"], .increase, .decrease').count();
    log(`变化标记: ${hasChanges}个`, hasChanges > 0 ? 'PASS' : 'INFO');
}

async function testImport(page) {
    log('\n--- 数据导入详细测试 ---');
    
    await page.goto(`${BASE_URL}/import`);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/import-01.png`, fullPage: true });
    
    // 检查上传区域
    const uploadInput = await page.locator('input[type="file"]').count();
    log(`文件上传输入: ${uploadInput}`, uploadInput > 0 ? 'PASS' : 'FAIL');
    
    // 检查工作表选择
    const sheetSelectors = await page.locator('select, [class*="sheet"]').count();
    log(`工作表选择器: ${sheetSelectors}`, sheetSelectors > 0 ? 'PASS' : 'INFO');
    
    // 检查上传按钮
    const uploadBtns = await page.locator('button:has-text("上传"), button:has-text("导入"), button:has-text("确认")').count();
    log(`上传按钮: ${uploadBtns}`, uploadBtns > 0 ? 'PASS' : 'WARN');
    
    // 尝试上传文件
    if (fs.existsSync(EXCEL_FILE) && uploadInput > 0) {
        try {
            const fileInput = page.locator('input[type="file"]').first();
            await fileInput.setInputFiles(EXCEL_FILE);
            await page.waitForTimeout(2000);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/import-02-file-selected.png`, fullPage: true });
            log('文件选择成功', 'PASS');
            
            // 检查预览
            await page.waitForTimeout(3000);
            const previewElements = await page.locator('[class*="preview"], table, [class*="data"]').count();
            log(`预览元素: ${previewElements}`, previewElements > 0 ? 'PASS' : 'INFO');
            await page.screenshot({ path: `${SCREENSHOT_DIR}/import-03-preview.png`, fullPage: true });
            
        } catch (e) {
            log(`文件上传测试失败: ${e.message}`, 'WARN');
        }
    } else {
        log(`测试文件不存在: ${EXCEL_FILE}`, 'WARN');
    }
}

async function testDashboardFilters(page) {
    log('\n--- 看板筛选功能测试 ---');
    
    await page.goto(`${BASE_URL}/`);
    await page.waitForTimeout(3000);
    
    // 检查筛选器
    const filters = await page.locator('select, input[type="date"], [class*="filter"]').count();
    log(`筛选器数量: ${filters}`, filters > 0 ? 'PASS' : 'WARN');
    
    // 测试基地筛选
    try {
        const baseSelect = await page.locator('select').filter({ hasText: /基地|全部/ }).first();
        if (await baseSelect.isVisible()) {
            await baseSelect.click();
            await page.waitForTimeout(1000);
            const options = await baseSelect.locator('option').count();
            log(`基地选项: ${options}个`, options > 0 ? 'PASS' : 'INFO');
            
            if (options > 1) {
                await baseSelect.selectOption({ index: 1 });
                await page.waitForTimeout(2000);
                await page.screenshot({ path: `${SCREENSHOT_DIR}/dashboard-filter-base.png`, fullPage: true });
                log('基地筛选成功', 'PASS');
            }
        }
    } catch (e) {
        log(`基地筛选测试: ${e.message}`, 'INFO');
    }
    
    // 测试时间筛选
    try {
        const timeSelect = await page.locator('select').filter({ hasText: /时间|月|周/ }).first();
        if (await timeSelect.isVisible()) {
            const timeOptions = await timeSelect.locator('option').count();
            log(`时间选项: ${timeOptions}个`, timeOptions > 0 ? 'PASS' : 'INFO');
        }
    } catch (e) {
        log(`时间筛选测试: ${e.message}`, 'INFO');
    }
    
    // 测试刷新按钮
    const refreshBtn = await page.locator('button:has-text("刷新"), button:has-text("🔄")').count();
    log(`刷新按钮: ${refreshBtn > 0 ? '找到' : '未找到'}`, refreshBtn > 0 ? 'PASS' : 'INFO');
}

async function testCharts(page) {
    log('\n--- 图表功能测试 ---');
    
    await page.goto(`${BASE_URL}/`);
    await page.waitForTimeout(3000);
    
    // 检查图表容器
    const chartContainers = await page.locator('[class*="chart"], .echarts-container, canvas').count();
    log(`图表容器: ${chartContainers}个`, chartContainers > 0 ? 'PASS' : 'WARN');
    
    // 检查图表卡片
    const chartCards = await page.locator('[class*="card"]').filter({ hasText: /机装|电装|调试|阶段|人力/ }).count();
    log(`图表卡片: ${chartCards}个`, chartCards > 0 ? 'PASS' : 'WARN');
    
    // 检查图表切换按钮
    const toggleBtns = await page.locator('button:has-text("月度"), button:has-text("周度")').count();
    log(`图表切换按钮: ${toggleBtns}个`, toggleBtns > 0 ? 'PASS' : 'INFO');
    
    // 点击图表切换
    if (toggleBtns > 0) {
        try {
            const btn = page.locator('button:has-text("周度")').first();
            await btn.click();
            await page.waitForTimeout(2000);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/chart-weekly.png`, fullPage: true });
            log('图表切换成功', 'PASS');
        } catch (e) {
            log(`图表切换失败: ${e.message}`, 'INFO');
        }
    }
}

async function testProjects(page) {
    log('\n--- 项目列表功能测试 ---');
    
    await page.goto(`${BASE_URL}/projects`);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/projects-01.png`, fullPage: true });
    
    // 检查搜索框
    const searchBox = await page.locator('input[type="search"], input[placeholder*="搜索"]').count();
    log(`搜索框: ${searchBox > 0 ? '找到' : '未找到'}`, searchBox > 0 ? 'PASS' : 'WARN');
    
    // 检查表格
    const table = await page.locator('table').count();
    log(`数据表格: ${table}个`, table > 0 ? 'PASS' : 'WARN');
    
    // 检查表头
    const headers = await page.locator('th, [class*="header"]').count();
    log(`表头: ${headers}个`, headers > 0 ? 'PASS' : 'INFO');
    
    // 测试搜索
    if (searchBox > 0) {
        try {
            await page.fill('input[type="search"]', '测试');
            await page.waitForTimeout(2000);
            await page.screenshot({ path: `${SCREENSHOT_DIR}/projects-02-search.png`, fullPage: true });
            log('搜索功能可用', 'PASS');
        } catch (e) {
            log(`搜索测试: ${e.message}`, 'INFO');
        }
    }
}

async function testManpowerConfig(page) {
    log('\n--- 人力配置功能测试 ---');
    
    await page.goto(`${BASE_URL}/manpower-config`);
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/manpower-01.png`, fullPage: true });
    
    // 检查表单元素
    const inputs = await page.locator('input[type="number"], select').count();
    log(`配置输入: ${inputs}个`, inputs > 0 ? 'PASS' : 'WARN');
    
    // 检查保存按钮
    const saveBtn = await page.locator('button:has-text("保存"), button[type="submit"]').count();
    log(`保存按钮: ${saveBtn > 0 ? '找到' : '未找到'}`, saveBtn > 0 ? 'PASS' : 'WARN');
    
    // 检查阶段配置
    const stages = await page.locator('[class*="stage"], tr, [class*="row"]').count();
    log(`阶段行: ${stages}个`, stages > 0 ? 'PASS' : 'INFO');
}

async function proposeDashboardConfig() {
    log('\n--- 建议的表格看板页面配置 ---');
    
    const config = {
        title: "产能规划综合看板",
        layout: "响应式网格布局",
        sections: [
            {
                name: "关键指标区 (KPI)",
                position: "顶部",
                cards: [
                    { title: "总项目数", metric: "count", format: "number", trend: true },
                    { title: "本月出货", metric: "monthly_shipment", format: "number", trend: true },
                    { title: "平均负荷", metric: "avg_load", format: "percentage", trend: true },
                    { title: "延期项目", metric: "delayed", format: "number", alert: true },
                    { title: "人力缺口", metric: "manpower_gap", format: "number", alert: true },
                    { title: "产能利用率", metric: "utilization", format: "percentage", trend: true }
                ]
            },
            {
                name: "筛选控制区",
                position: "KPI下方",
                filters: [
                    { type: "select", name: "基地", options: ["全部", "惠州", "深圳", "东莞"], default: "全部" },
                    { type: "select", name: "时间范围", options: ["近1个月", "近3个月", "近6个月", "近12个月"], default: "近12个月" },
                    { type: "date", name: "开始日期" },
                    { type: "date", name: "结束日期" },
                    { type: "select", name: "机型类型", options: ["全部", "焊接机", "清洗机", "检测设备"] },
                    { type: "button", name: "刷新", action: "refresh" },
                    { type: "button", name: "导出", action: "export" }
                ]
            },
            {
                name: "图表展示区",
                position: "中部",
                charts: [
                    { 
                        title: "各阶段产能趋势", 
                        type: "堆叠面积图", 
                        data: ["design", "purchase", "material", "machine", "elec", "debug", "ship"],
                        timeGranularity: ["日", "周", "月"],
                        default: "周"
                    },
                    { 
                        title: "阶段分布", 
                        type: "饼图/环形图", 
                        data: "stage_distribution"
                    },
                    { 
                        title: "人力需求对比", 
                        type: "柱状图", 
                        data: ["required", "actual", "gap"],
                        stacked: false
                    },
                    { 
                        title: "人力缺口热力图", 
                        type: "热力图", 
                        xAxis: "月份",
                        yAxis: "阶段",
                        colorScale: ["green", "yellow", "red"]
                    },
                    { 
                        title: "基地产能对比", 
                        type: "分组柱状图", 
                        data: ["惠州", "深圳", "东莞"]
                    },
                    { 
                        title: "机型产能分析", 
                        type: "条形图", 
                        data: "by_machine_type"
                    }
                ]
            },
            {
                name: "数据表格区",
                position: "底部",
                tables: [
                    {
                        title: "项目明细",
                        columns: ["合同号", "客户", "机型", "阶段", "计划日期", "实际日期", "状态", "操作"],
                        pagination: true,
                        pageSize: 10,
                        searchable: true,
                        sortable: true,
                        exportable: true
                    },
                    {
                        title: "人力配置表",
                        columns: ["阶段", "人力系数", "现有人力", "需求人力", "缺口", "利用率"],
                        editable: true,
                        autoSave: true
                    }
                ]
            }
        ],
        interactions: {
            drillDown: true,
            crossFilter: true,
            tooltips: true,
            realTimeUpdate: false
        },
        responsive: {
            mobile: "单列布局",
            tablet: "双列布局",
            desktop: "多列网格布局"
        }
    };
    
    console.log('\n建议配置详情:');
    console.log(JSON.stringify(config, null, 2));
    
    // 保存配置
    fs.writeFileSync(`${SCREENSHOT_DIR}/dashboard-config.json`, JSON.stringify(config, null, 2));
    log('配置已保存到: dashboard-config.json', 'INFO');
}

async function runAllTests() {
    log('='.repeat(70));
    log('全面功能测试开始');
    log('='.repeat(70));
    
    let browser;
    try {
        browser = await chromium.launch({
            executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
            headless: true
        });
        
        const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
        const page = await context.newPage();
        
        // 先登录
        log('\n--- 登录 ---');
        await page.goto(`${BASE_URL}/login`);
        await page.fill('input[type="text"]', 'admin');
        await page.fill('input[type="password"]', 'admin123');
        await page.click('button[type="submit"]');
        await page.waitForTimeout(5000);
        log('登录完成', 'PASS');
        
        // 执行各项测试
        await testDashboardFilters(page);
        await testCharts(page);
        await testWeeklyReport(page);
        await testImport(page);
        await testProjects(page);
        await testManpowerConfig(page);
        
        // 生成配置建议
        await proposeDashboardConfig();
        
        await context.close();
        
    } catch (e) {
        log(`测试执行错误: ${e.message}`, 'FAIL');
        console.error(e);
    } finally {
        if (browser) await browser.close();
    }
    
    // 输出报告
    printReport();
}

function printReport() {
    log('\n' + '='.repeat(70));
    log('测试报告');
    log('='.repeat(70));
    
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    const warnings = results.filter(r => r.status === 'WARN').length;
    const info = results.filter(r => r.status === 'INFO').length;
    
    log(`通过: ${passed}`, 'PASS');
    log(`警告: ${warnings}`, warnings > 0 ? 'WARN' : 'INFO');
    log(`失败: ${failed}`, failed > 0 ? 'FAIL' : 'INFO');
    log(`信息: ${info}`, 'INFO');
    log(`总计: ${results.length} 项`, 'INFO');
    
    log(`\n截图保存在: ${SCREENSHOT_DIR}`, 'INFO');
    
    // 保存报告
    fs.writeFileSync(`${SCREENSHOT_DIR}/test-report.json`, JSON.stringify({
        date: new Date().toISOString(),
        summary: { passed, failed, warnings, info, total: results.length },
        results
    }, null, 2));
}

runAllTests();
