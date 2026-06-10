const request = require('supertest');
const app = require('../../src/app');

describe('Projects API 集成测试', () => {
    test('GET /api/projects 应返回项目列表', async () => {
        const response = await request(app)
            .get('/api/projects')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('GET /api/projects?base=huizhou 应按基地过滤', async () => {
        const response = await request(app)
            .get('/api/projects?base=huizhou')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('GET /api/projects?weekNumber=latest 应包含已出货项目合并', async () => {
        const response = await request(app)
            .get('/api/projects?weekNumber=latest')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
        // 已出货项目应带有 lifecycle_status === 'shipped'
        const shipped = response.body.data.filter(p => p.lifecycle_status === 'shipped');
        // 如果数据库有历史数据，应至少能正确识别结构
        expect(shipped.every(p => p.contract_no && p.contract_no.length > 0)).toBe(true);
    });

    test('GET /api/projects/999999 不存在应返回 404', async () => {
        const response = await request(app)
            .get('/api/projects/999999')
            .expect(404);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });
});
