/**
 * Request Module Tests
 * TDD: Test request split into separate files
 */

const path = require('path');
const fs = require('fs');

const REQUEST_DIR = path.join(__dirname, '../../src/utils/request');

describe('Request Module Structure', () => {
  test('request directory should exist', () => {
    expect(fs.existsSync(REQUEST_DIR)).toBe(true);
  });

  test('should have core.js', () => {
    expect(fs.existsSync(path.join(REQUEST_DIR, 'core.js'))).toBe(true);
  });

  test('should have interceptors.js', () => {
    expect(fs.existsSync(path.join(REQUEST_DIR, 'interceptors.js'))).toBe(true);
  });

  test('should have methods.js', () => {
    expect(fs.existsSync(path.join(REQUEST_DIR, 'methods.js'))).toBe(true);
  });

  test('should have upload.js', () => {
    expect(fs.existsSync(path.join(REQUEST_DIR, 'upload.js'))).toBe(true);
  });

  test('should have index.js barrel export', () => {
    expect(fs.existsSync(path.join(REQUEST_DIR, 'index.js'))).toBe(true);
  });
});

describe('Core Module', () => {
  let core;

  beforeAll(() => {
    core = require(path.join(REQUEST_DIR, 'core.js'));
  });

  test('should export request function', () => {
    expect(typeof core.request).toBe('function');
  });

  test('should export buildURL function', () => {
    expect(typeof core.buildURL).toBe('function');
  });

  test('should export getBaseURL function', () => {
    expect(typeof core.getBaseURL).toBe('function');
  });

  test('buildURL should construct full URL', () => {
    const url = core.buildURL('/auth/login');
    expect(url).toContain('/auth/login');
  });
});

describe('Interceptors Module', () => {
  let interceptors;

  beforeAll(() => {
    interceptors = require(path.join(REQUEST_DIR, 'interceptors.js'));
  });

  test('should export addRequestInterceptor', () => {
    expect(typeof interceptors.addRequestInterceptor).toBe('function');
  });

  test('should export addResponseInterceptor', () => {
    expect(typeof interceptors.addResponseInterceptor).toBe('function');
  });

  test('should export runRequestInterceptors', () => {
    expect(typeof interceptors.runRequestInterceptors).toBe('function');
  });

  test('should export runResponseInterceptors', () => {
    expect(typeof interceptors.runResponseInterceptors).toBe('function');
  });

  test('interceptor should be added and executed', async () => {
    const mockInterceptor = jest.fn((url, options) => options);
    interceptors.addRequestInterceptor(mockInterceptor);
    
    const options = { method: 'GET' };
    await interceptors.runRequestInterceptors('/test', options);
    
    expect(mockInterceptor).toHaveBeenCalled();
  });
});

describe('Methods Module', () => {
  let methods;

  beforeAll(() => {
    methods = require(path.join(REQUEST_DIR, 'methods.js'));
  });

  test('should export get', () => {
    expect(typeof methods.get).toBe('function');
  });

  test('should export post', () => {
    expect(typeof methods.post).toBe('function');
  });

  test('should export put', () => {
    expect(typeof methods.put).toBe('function');
  });

  test('should export patch', () => {
    expect(typeof methods.patch).toBe('function');
  });

  test('should export del', () => {
    expect(typeof methods.del).toBe('function');
  });
});

describe('Upload Module', () => {
  let upload;

  beforeAll(() => {
    upload = require(path.join(REQUEST_DIR, 'upload.js'));
  });

  test('should export upload function', () => {
    expect(typeof upload.upload).toBe('function');
  });
});

describe('Barrel Export (index.js)', () => {
  let index;

  beforeAll(() => {
    index = require(path.join(REQUEST_DIR, 'index.js'));
  });

  test('should re-export all functions', () => {
    expect(typeof index.request).toBe('function');
    expect(typeof index.get).toBe('function');
    expect(typeof index.post).toBe('function');
    expect(typeof index.put).toBe('function');
    expect(typeof index.delete).toBe('function');
    expect(typeof index.upload).toBe('function');
    expect(typeof index.addRequestInterceptor).toBe('function');
    expect(typeof index.addResponseInterceptor).toBe('function');
  });
});

describe('File Size Constraint (<150 lines)', () => {
  const files = ['core.js', 'interceptors.js', 'methods.js', 'upload.js'];

  files.forEach(file => {
    test(`${file} should be less than 150 lines`, () => {
      const content = fs.readFileSync(path.join(REQUEST_DIR, file), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(150);
    });
  });
});
