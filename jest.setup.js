// Jest 测试环境设置
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret-for-testing-only';
process.env.NODE_ENV = 'test';
process.env.BCRYPT_ROUNDS = '4'; // 测试用较快的 salt rounds
