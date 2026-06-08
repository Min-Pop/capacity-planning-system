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

    test('GET /api/projects?weekNumber=2026-W13 应按周次过滤', async () => {
        const response = await request(app)
            .get('/api/projects?weekNumber=2026-W13')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('GET /api/projects/999999 不存在应返回 404', async () => {
        const response = await request(app)
            .get('/api/projects/999999')
            .expect(404);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });
});
