const request = require('supertest');
const app = require('../../src/app');

describe('Manpower API 集成测试', () => {
    let token;

    beforeAll(async () => {
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin-001', password: '123456' });
        token = loginRes.body.data?.token || loginRes.body.token;
    });

    test('GET /api/manpower/meta/bases 应返回基地列表', async () => {
        const response = await request(app)
            .get('/api/manpower/meta/bases')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('GET /api/manpower/meta/job-types 应返回工种列表', async () => {
        const response = await request(app)
            .get('/api/manpower/meta/job-types')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('GET /api/manpower/summary/overview 应返回汇总', async () => {
        const response = await request(app)
            .get('/api/manpower/summary/overview')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
    });

    test('GET /api/manpower/?base=huizhou&month=2026-04 缺少认证应返回 401', async () => {
        const response = await request(app)
            .get('/api/manpower/?base=huizhou&month=2026-04')
            .expect(401);

        expect(response.body.success).toBe(false);
    });

    test('GET /api/manpower/?base=huizhou&month=2026-04 带认证应返回 200', async () => {
        const response = await request(app)
            .get('/api/manpower/?base=huizhou&month=2026-04')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
    });
});
