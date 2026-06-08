/**
 * 仪表盘 E2E 测试
 * 使用 Playwright 测试看板核心流程
 */

const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:3004';
const LOGIN_CREDENTIALS = {
    username: 'admin',
    password: '123456'
};

test.describe.configure({ mode: 'serial' });

test.describe('仪表盘页面', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto(BASE_URL + '/login');
        await page.fill('input[name="username"]', LOGIN_CREDENTIALS.username);
        await page.fill('input[name="password"]', LOGIN_CREDENTIALS.password);
        await page.click('button[type="submit"]');
        await page.waitForURL(BASE_URL + '/');
    });

    test('页面标题应包含产能规划', async ({ page }) => {
        await expect(page).toHaveTitle(/产能规划/);
    });

    test('应加载关键组件', async ({ page }) => {
        const selectors = [
            'header',
            'nav',
            '.kpi-card',
            'main'
        ];
        for (const selector of selectors) {
            await expect(page.locator(selector).first()).toBeVisible();
        }
    });

    test('导航菜单应包含所有主要页面链接', async ({ page }) => {
        const navItems = [
            { name: '看板', path: '/' },
            { name: '交付计划', path: '/delivery-plan' },
            { name: '导入', path: '/import' },
            { name: '机型', path: '/machine-types' },
            { name: '周报', path: '/weekly-report' }
        ];

        for (const item of navItems) {
            const link = page.locator('nav a[href="' + item.path + '"]').first();
            await expect(link).toBeVisible();
        }
    });

    test('图表容器应渲染', async ({ page }) => {
        // 等待图表加载
        await page.waitForTimeout(2000);

        const chartSelectors = [
            '.echarts-container',
            '.chart-container',
            'canvas',
            '[data-testid="chart"]'
        ];

        let found = false;
        for (const selector of chartSelectors) {
            const count = await page.locator(selector).count();
            if (count > 0) {
                found = true;
                break;
            }
        }
        expect(found).toBeTruthy();
    });

    test('筛选控件应可见', async ({ page }) => {
        const filterSelectors = [
            'button:has-text("筛选")',
            'button:has-text("过滤")',
            '.filter-button',
            'select'
        ];

        let found = false;
        for (const selector of filterSelectors) {
            const count = await page.locator(selector).count();
            if (count > 0) {
                found = true;
                break;
            }
        }
        expect(found).toBeTruthy();
    });
});
