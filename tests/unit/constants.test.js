/**
 * Constants Module Tests
 * TDD: Test constants split into separate files
 */

const path = require('path');
const fs = require('fs');

// Test constants directory structure
const CONSTANTS_DIR = path.join(__dirname, '../../src/constants');

describe('Constants Module Structure', () => {
  
  test('constants directory should exist', () => {
    expect(fs.existsSync(CONSTANTS_DIR)).toBe(true);
  });

  test('should have api.ts file', () => {
    expect(fs.existsSync(path.join(CONSTANTS_DIR, 'api.js'))).toBe(true);
  });

  test('should have business.ts file', () => {
    expect(fs.existsSync(path.join(CONSTANTS_DIR, 'business.js'))).toBe(true);
  });

  test('should have system.ts file', () => {
    expect(fs.existsSync(path.join(CONSTANTS_DIR, 'system.js'))).toBe(true);
  });

  test('should have messages.ts file', () => {
    expect(fs.existsSync(path.join(CONSTANTS_DIR, 'messages.js'))).toBe(true);
  });

  test('should have index.ts barrel export', () => {
    expect(fs.existsSync(path.join(CONSTANTS_DIR, 'index.js'))).toBe(true);
  });
});

describe('API Constants', () => {
  let api;

  beforeAll(() => {
    api = require(path.join(CONSTANTS_DIR, 'api.js'));
  });

  test('should export API_CONFIG', () => {
    expect(api.API_CONFIG).toBeDefined();
    expect(api.API_CONFIG.TIMEOUT).toBe(30000);
    expect(api.API_CONFIG.DEFAULT_PAGE_SIZE).toBe(20);
    expect(api.API_CONFIG.TOKEN_KEY).toBe('auth_token');
  });

  test('should export HTTP_STATUS', () => {
    expect(api.HTTP_STATUS).toBeDefined();
    expect(api.HTTP_STATUS.OK).toBe(200);
    expect(api.HTTP_STATUS.UNAUTHORIZED).toBe(401);
  });

  test('should export API_ENDPOINTS', () => {
    expect(api.API_ENDPOINTS).toBeDefined();
    expect(api.API_ENDPOINTS.AUTH.LOGIN).toBe('/auth/login');
  });
});

describe('Business Constants', () => {
  let business;

  beforeAll(() => {
    business = require(path.join(CONSTANTS_DIR, 'business.js'));
  });

  test('should export PRODUCTION_STAGES', () => {
    expect(business.PRODUCTION_STAGES).toBeDefined();
    expect(business.PRODUCTION_STAGES).toHaveLength(10);
    expect(business.PRODUCTION_STAGES[0].code).toBe('design');
    expect(business.PRODUCTION_STAGES[3].code).toBe('machine');
    expect(business.PRODUCTION_STAGES.map(stage => stage.code)).toContain('packing');
  });

  test('should export BASES', () => {
    expect(business.BASES).toBeDefined();
    expect(business.BASES).toHaveLength(3);
    expect(business.BASES[0].code).toBe('huizhou');
  });

  test('should export USER_ROLES', () => {
    expect(business.USER_ROLES).toBeDefined();
    expect(business.USER_ROLES).toHaveLength(4);
    expect(business.USER_ROLES[0].code).toBe('admin');
  });
});

describe('System Constants', () => {
  let system;

  beforeAll(() => {
    system = require(path.join(CONSTANTS_DIR, 'system.js'));
  });

  test('should export UPLOAD_CONFIG', () => {
    expect(system.UPLOAD_CONFIG).toBeDefined();
    expect(system.UPLOAD_CONFIG.MAX_FILE_SIZE).toBe(50 * 1024 * 1024);
  });

  test('should export DATE_FORMAT', () => {
    expect(system.DATE_FORMAT).toBeDefined();
    expect(system.DATE_FORMAT.STANDARD).toBe('YYYY-MM-DD');
  });
});

describe('Messages Constants', () => {
  let messages;

  beforeAll(() => {
    messages = require(path.join(CONSTANTS_DIR, 'messages.js'));
  });

  test('should export ERROR_MESSAGES', () => {
    expect(messages.ERROR_MESSAGES).toBeDefined();
    expect(messages.ERROR_MESSAGES.AUTH.TOKEN_EXPIRED).toBeDefined();
  });

  test('should export SUCCESS_MESSAGES', () => {
    expect(messages.SUCCESS_MESSAGES).toBeDefined();
    expect(messages.SUCCESS_MESSAGES.AUTH.LOGIN).toBeDefined();
  });
});

describe('Barrel Export (index.ts)', () => {
  let index;

  beforeAll(() => {
    index = require(path.join(CONSTANTS_DIR, 'index.js'));
  });

  test('should re-export all constants', () => {
    expect(index.API_CONFIG).toBeDefined();
    expect(index.PRODUCTION_STAGES).toBeDefined();
    expect(index.UPLOAD_CONFIG).toBeDefined();
    expect(index.ERROR_MESSAGES).toBeDefined();
  });
});

describe('File Size Constraint (<150 lines)', () => {
  const files = ['api.js', 'business.js', 'system.js', 'messages.js'];

  files.forEach(file => {
    test(`${file} should be less than 150 lines`, () => {
      const content = fs.readFileSync(path.join(CONSTANTS_DIR, file), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(150);
    });
  });
});
