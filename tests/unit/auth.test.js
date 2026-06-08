/**
 * Auth Module Tests
 * TDD: Authentication service and middleware
 */

const path = require('path');
const fs = require('fs');

const SERVICES_DIR = path.join(__dirname, '../../src/services');
const MIDDLEWARE_DIR = path.join(__dirname, '../../src/middleware');

describe('Auth Module Structure', () => {
  test('auth/index.js should exist', () => {
    expect(fs.existsSync(path.join(SERVICES_DIR, 'auth/index.js'))).toBe(true);
  });

  test('auth middleware should exist', () => {
    expect(fs.existsSync(path.join(MIDDLEWARE_DIR, 'auth.js'))).toBe(true);
  });
});

describe('AuthService', () => {
  let authService;

  beforeAll(() => {
    authService = require(path.join(SERVICES_DIR, 'auth'));
  });

  test('should export login function', () => {
    expect(typeof authService.login).toBe('function');
  });

  test('should export verifyToken function', () => {
    expect(typeof authService.verifyToken).toBe('function');
  });

  test('should export hashPassword function', () => {
    expect(typeof authService.hashPassword).toBe('function');
  });

  test('should export getUserById function', () => {
    expect(typeof authService.getUserById).toBe('function');
  });

  test('login should validate credentials', async () => {
    await expect(authService.login({ username: '', password: '' }))
      .rejects.toThrow('用户名和密码不能为空');
  });

  test('login should reject invalid user', async () => {
    await expect(authService.login({ username: 'nonexistent', password: '123' }))
      .rejects.toThrow('用户不存在');
  });

  test('login should reject wrong password', async () => {
    await expect(authService.login({ username: 'admin-001', password: 'wrong' }))
      .rejects.toThrow('密码错误');
  });

  test('login should succeed with valid credentials', async () => {
    const result = await authService.login({ username: 'admin-001', password: '123456' });
    expect(result.success).toBe(true);
    expect(result.token).toBeDefined();
    expect(result.user).toBeDefined();
    expect(result.user.username).toBe('admin-001');
  });

  test('verifyToken should validate token format', () => {
    const result = authService.verifyToken('invalid-token');
    expect(result.valid).toBe(false);
  });

  test('verifyToken should accept valid token', () => {
    const validToken = 'admin-001:1234567890:signature';
    const result = authService.verifyToken(validToken);
    expect(result.valid).toBe(true);
    expect(result.userId).toBe('admin-001');
  });

  test('hashPassword should return consistent hash', async () => {
    const hash1 = await authService.hashPassword('test123');
    const hash2 = await authService.hashPassword('test123');
    expect(typeof hash1).toBe('string');
    expect(hash1).not.toBe('test123');
    // bcrypt 哈希每次不同，但都能验证成功
    const { verifyPassword } = require(path.join(SERVICES_DIR, 'auth/password'));
    expect(await verifyPassword('test123', hash1)).toBe(true);
    expect(await verifyPassword('test123', hash2)).toBe(true);
  });
});

describe('Auth Middleware', () => {
  let authMiddleware;

  beforeAll(() => {
    authMiddleware = require(path.join(MIDDLEWARE_DIR, 'auth.js'));
  });

  test('should export authenticate middleware', () => {
    expect(typeof authMiddleware.authenticate).toBe('function');
  });

  test('should export requireRole middleware', () => {
    expect(typeof authMiddleware.requireRole).toBe('function');
  });

  test('should export asyncHandler', () => {
    expect(typeof authMiddleware.asyncHandler).toBe('function');
  });

  test('asyncHandler should wrap async functions', () => {
    const asyncFn = jest.fn().mockResolvedValue('result');
    const wrapped = authMiddleware.asyncHandler(asyncFn);
    expect(typeof wrapped).toBe('function');
  });
});

describe('File Size Constraint (<150 lines)', () => {
  const files = [
    { dir: path.join(SERVICES_DIR, 'auth'), name: 'index.js' },
    { dir: MIDDLEWARE_DIR, name: 'auth.js' },
  ];

  files.forEach(({ dir, name }) => {
    test(`${name} should be less than 150 lines`, () => {
      const content = fs.readFileSync(path.join(dir, name), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(150);
    });
  });
});
