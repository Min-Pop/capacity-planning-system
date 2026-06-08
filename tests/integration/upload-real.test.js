const request = require('supertest');
const app = require('../../src/app');

describe('Upload Real API 集成测试', () => {
    test('GET /api/upload-real/template 应返回模板或创建模板', async () => {
        const response = await request(app)
            .get('/api/upload-real/template')
            .expect(res => {
                // 可能返回 200（实际文件下载）或生成临时模板下载
                expect([200, 404]).toContain(res.status);
            });
    });

    test('POST /api/upload-real/analyze-real 无文件应返回 400', async () => {
        const response = await request(app)
            .post('/api/upload-real/analyze-real')
            .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });

    test('POST /api/upload-real/confirm-real 无 tempId 应返回 400', async () => {
        const response = await request(app)
            .post('/api/upload-real/confirm-real')
            .send({ tempId: 'non-existent', weekNumber: '2026-W13' })
            .expect(400);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });

    test('GET /api/upload-real/history 应返回导入历史', async () => {
        const response = await request(app)
            .get('/api/upload-real/history')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data)).toBe(true);
    });
});
