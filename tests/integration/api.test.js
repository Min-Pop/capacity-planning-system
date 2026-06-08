const request = require('supertest');
const app = require('../../src/app');

describe('API 集成测试', () => {
    test('GET /health 应该返回健康状态', async () => {
        const response = await request(app)
            .get('/health')
            .expect(200);
        
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe('服务运行正常');
    });
    
    test('GET /api/health 应该返回 API 状态', async () => {
        const response = await request(app)
            .get('/api/health')
            .expect(200);
        
        expect(response.body.success).toBe(true);
    });
    
    test('GET /api/test 应该返回测试数据', async () => {
        const response = await request(app)
            .get('/api/test')
            .expect(200);
        
        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
    });
    
    test('GET /api/protected 没有认证应该返回 401', async () => {
        const response = await request(app)
            .get('/api/protected')
            .expect(401);
        
        expect(response.body.success).toBe(false);
    });
    
    test('GET /api/dashboard/delay-risks 应该返回延期风险数据', async () => {
        const response = await request(app)
            .get('/api/dashboard/delay-risks?base=all')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
        expect(response.body.data.total).not.toBeUndefined();
        expect(Array.isArray(response.body.data.highPriority)).toBe(true);
    });

    test('GET /api/dashboard/manpower-analysis 应该返回人力分析数据', async () => {
        const response = await request(app)
            .get('/api/dashboard/manpower-analysis?base=huizhou&month=2026-04')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data).toBeDefined();
        expect(response.body.data.current).toBeDefined();
        expect(Array.isArray(response.body.data.gaps)).toBe(true);
    });

    test('GET /api/chart/data 的机型维度不应全部为空', async () => {
        const response = await request(app)
            .get('/api/chart/data?datasetId=ds_projects&dimensions=machine_type&measures=quantity')
            .expect(200);

        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.data.data)).toBe(true);
        expect(response.body.data.data.length).toBeGreaterThanOrEqual(0);
        if (response.body.data.data.length > 0) {
            expect(response.body.data.data.some(item => item.machine_type && item.machine_type !== '未指定')).toBe(true);
        }
    });

    test('访问不存在的路由应该返回 404', async () => {
        const response = await request(app)
            .get('/api/not-exist')
            .expect(404);
        
        expect(response.body.success).toBe(false);
    });
});
