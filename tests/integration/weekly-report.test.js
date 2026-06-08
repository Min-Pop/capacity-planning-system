const request = require('supertest');
const app = require('../../src/app');

describe('Weekly Report API 集成测试', () => {
    let token;

    beforeAll(async () => {
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin-001', password: '123456' });
        token = loginRes.body.token || loginRes.body.data?.token;
    });

    test('GET /api/weekly-report 应返回周报列表', async () => {
        const response = await request(app)
            .get('/api/weekly-report')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });

    test('GET /api/weekly-report/by-week/2026-W13 应返回指定周次周报', async () => {
        const response = await request(app)
            .get('/api/weekly-report/by-week/2026-W13')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
    });

    test('POST /api/weekly-report/compare 少于两周应返回 400', async () => {
        const response = await request(app)
            .post('/api/weekly-report/compare')
            .set('Authorization', 'Bearer ' + token)
            .send({ weekNumbers: ['2026-W13'] })
            .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });

    test('GET /api/weekly-report/changes?weekNumber=2026-W13 应返回变更明细', async () => {
        const response = await request(app)
            .get('/api/weekly-report/changes?weekNumber=2026-W13')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.changes).toBeDefined();
    });

    test('GET /api/weekly-report/999999 不存在应返回 404', async () => {
        const response = await request(app)
            .get('/api/weekly-report/999999')
            .set('Authorization', 'Bearer ' + token)
            .expect(404);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });
});
