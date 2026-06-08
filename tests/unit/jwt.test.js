/**
 * @jest-environment node
 */
const { generateToken, verifyToken } = require('../../src/services/auth/jwt');

describe('JWT 服务', () => {
    const payload = { userId: 1, username: 'test' };
    
    test('应该能生成和验证令牌', () => {
        const token = generateToken(payload);
        expect(token).toBeDefined();
        
        const decoded = verifyToken(token);
        expect(decoded.userId).toBe(payload.userId);
        expect(decoded.username).toBe(payload.username);
    });
    
    test('应该拒绝无效令牌', () => {
        expect(() => verifyToken('invalid.token.here')).toThrow();
    });
});
