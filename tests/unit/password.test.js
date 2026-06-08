const { hashPassword, verifyPassword } = require('../../src/services/auth/password');

describe('密码服务', () => {
    test('应该能正确哈希和验证密码', async () => {
        const password = 'testPassword123';
        const hash = await hashPassword(password);
        
        expect(hash).toBeDefined();
        expect(hash).not.toBe(password);
        
        const isValid = await verifyPassword(password, hash);
        expect(isValid).toBe(true);
        
        const isInvalid = await verifyPassword('wrongPassword', hash);
        expect(isInvalid).toBe(false);
    });
});
