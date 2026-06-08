const request = require('supertest');
const app = require('../../src/app');

describe('Machine Types API 集成测试', () => {
    let token;

    beforeAll(async () => {
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin-001', password: '123456' });
        token = loginRes.body.token || loginRes.body.data?.token;
    });

    test('GET /api/machine-types 无认证应返回 401', async () => {
        const response = await request(app)
            .get('/api/machine-types')
            .expect(401);

        expect(response.body.success).toBe(false);
    });

    test('GET /api/machine-types 应返回机型列表', async () => {
        const response = await request(app)
            .get('/api/machine-types')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('GET /api/machine-types/stats/overview 应返回机型统计', async () => {
        const response = await request(app)
            .get('/api/machine-types/stats/overview')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
    });

    test('GET /api/machine-types/999999 不存在应返回 404', async () => {
        const response = await request(app)
            .get('/api/machine-types/999999')
            .set('Authorization', 'Bearer ' + token)
            .expect(404);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });

    test('POST /api/machine-types/test-match 应返回匹配结果', async () => {
        const response = await request(app)
            .post('/api/machine-types/test-match')
            .set('Authorization', 'Bearer ' + token)
            .send({ text: '顶盖焊接机测试' })
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
    });
});
