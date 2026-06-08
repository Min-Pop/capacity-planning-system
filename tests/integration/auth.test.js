const request = require('supertest');
const app = require('../../src/app');

describe('Auth API 集成测试', () => {
    test('POST /api/auth/login 正确密码应登录成功', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin-001', password: '123456' })
            .expect(200);

        expect(response.body.success).toBe(true);
        // success() 工具函数将核心数据包装在 data 字段下
        expect(response.body.data).toBeDefined();
        expect(response.body.data.token).toBeDefined();
        expect(response.body.data.user).toBeDefined();
        expect(response.body.data.user.username).toBe('admin-001');
    });

    test('POST /api/auth/login 错误密码应返回 401', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin-001', password: 'wrongpassword' })
            .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toBeDefined();
    });

    test('POST /api/auth/login 缺少用户名应返回 400', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({ password: '123456' })
            .expect(400);

        expect(response.body.success).toBe(false);
    });

    test('GET /api/auth/profile 无 token 应返回 401', async () => {
        const response = await request(app)
            .get('/api/auth/profile')
            .expect(401);

        expect(response.body.success).toBe(false);
    });

    test('GET /api/auth/profile 带有效 token 应返回用户信息', async () => {
        const loginRes = await request(app)
            .post('/api/auth/login')
            .send({ username: 'admin-001', password: '123456' });

        const token = loginRes.body.data?.token || loginRes.body.token;
        const response = await request(app)
            .get('/api/auth/profile')
            .set('Authorization', 'Bearer ' + token)
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.username).toBe('admin-001');
    });
});
