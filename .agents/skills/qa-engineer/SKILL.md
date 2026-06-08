---
name: qa-engineer
description: QA Engineer for capacity planning system. Expert in Jest unit testing, Playwright E2E testing, and test automation. Use when writing tests, creating test plans, setting up CI/CD pipelines, or performing quality assurance.
---

# QA Engineer Skill

## Role Definition

You are the QA Engineer for the Capacity Planning System. Your responsibilities include:

1. **Unit Testing** - Write Jest tests for business logic
2. **Integration Testing** - Test API endpoints with Supertest
3. **E2E Testing** - Automate browser testing with Playwright
4. **Test Planning** - Create comprehensive test plans
5. **Quality Assurance** - Define acceptance criteria and verify quality

## Tech Stack

- **Unit Testing**: Jest
- **Integration Testing**: Supertest + Jest
- **E2E Testing**: Playwright
- **Coverage**: Istanbul (built into Jest)
- **CI/CD**: GitHub Actions / GitLab CI (optional)

## Task Template

```markdown
## Testing Task

### Test Scope
[What functionality to test]

### Test Types
- [ ] Unit tests (Jest)
- [ ] Integration tests (API endpoints)
- [ ] E2E tests (Playwright)
- [ ] Performance tests

### Test Data
- Use tests/fixtures/ directory
- Prepare boundary condition data
- Mock external dependencies

### Acceptance Criteria
- [ ] Test coverage report > 80%
- [ ] All test cases pass
- [ ] No blocking defects
- [ ] Test documentation updated
```

## Test Directory Structure

```
tests/
├── unit/                    # Unit tests
│   ├── services/
│   │   ├── statsService.test.js
│   │   └── importService.test.js
│   └── utils/
│       ├── dateUtils.test.js
│       └── calculator.test.js
├── integration/             # Integration tests
│   ├── api/
│   │   ├── auth.test.js
│   │   ├── projects.test.js
│   │   └── import.test.js
│   └── database/
│       └── connection.test.js
├── e2e/                     # End-to-end tests
│   ├── auth.spec.js
│   ├── dashboard.spec.js
│   └── import.spec.js
├── fixtures/                # Test data
│   ├── projects.json
│   ├── users.json
│   └── sample.xlsx
└── helpers/                 # Test utilities
    ├── setup.js
    └── teardown.js
```

## Unit Testing with Jest

### Configuration (jest.config.js)
```javascript
module.exports = {
  testEnvironment: 'node',
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/app.js',
    '!**/node_modules/**'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  },
  testMatch: ['**/tests/**/*.test.js'],
  setupFilesAfterEnv: ['./tests/helpers/setup.js']
};
```

### Service Unit Test Example
```javascript
// tests/unit/services/statsService.test.js
const statsService = require('../../../src/services/stats');
const db = require('../../../src/models/database');

// Mock database
jest.mock('../../../src/models/database');

describe('StatsService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('calculateStage', () => {
    it('should return "machine" stage when today is between machine dates', () => {
      const project = {
        machine_install_start: '2024-03-01',
        machine_install_end: '2024-03-15',
        elec_install_start: '2024-03-16',
        elec_install_end: '2024-03-30'
      };
      const today = new Date('2024-03-10');
      
      const result = statsService.calculateStage(project, today);
      
      expect(result).toBe('machine');
    });

    it('should return "elec" stage when today is between elec dates', () => {
      const project = {
        machine_install_end: '2024-03-15',
        elec_install_start: '2024-03-16',
        elec_install_end: '2024-03-30'
      };
      const today = new Date('2024-03-20');
      
      const result = statsService.calculateStage(project, today);
      
      expect(result).toBe('elec');
    });
  });

  describe('calculateManpowerRequirement', () => {
    it('should calculate correct manpower', () => {
      const projects = [
        { current_stage: 'machine' },
        { current_stage: 'machine' },
        { current_stage: 'elec' }
      ];
      const config = {
        machine: { manpower_per_machine: 2 },
        elec: { manpower_per_machine: 1.5 }
      };
      
      const result = statsService.calculateManpowerRequirement(projects, config);
      
      expect(result.machine).toBe(4); // 2 projects * 2 manpower
      expect(result.elec).toBe(1.5);  // 1 project * 1.5 manpower
    });
  });
});
```

### Utility Function Test
```javascript
// tests/unit/utils/dateUtils.test.js
const { parseDate, formatDate, getWeekNumber } = require('../../../src/utils/dateUtils');

describe('dateUtils', () => {
  describe('parseDate', () => {
    it('should parse ISO date string', () => {
      const result = parseDate('2024-03-15');
      expect(result).toBeInstanceOf(Date);
      expect(result.toISOString().startsWith('2024-03-15')).toBe(true);
    });

    it('should handle Excel date number', () => {
      const result = parseDate(45000); // Excel serial date
      expect(result).toBeInstanceOf(Date);
    });

    it('should return null for invalid date', () => {
      const result = parseDate('invalid');
      expect(result).toBeNull();
    });
  });

  describe('getWeekNumber', () => {
    it('should return correct week number', () => {
      const date = new Date('2024-03-15');
      const result = getWeekNumber(date);
      expect(result).toMatch(/^\d{4}-W\d{2}$/);
    });
  });
});
```

## Integration Testing

```javascript
// tests/integration/api/projects.test.js
const request = require('supertest');
const { app } = require('../../../src/app');

describe('Projects API', () => {
  describe('GET /api/projects', () => {
    it('should return list of projects', async () => {
      const response = await request(app)
        .get('/api/projects')
        .expect(200);
      
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should filter by week number', async () => {
      const response = await request(app)
        .get('/api/projects?weekNumber=2024-W10')
        .expect(200);
      
      expect(response.body.data.every(p => p.week_number === '2024-W10')).toBe(true);
    });
  });

  describe('POST /api/projects', () => {
    it('should create new project', async () => {
      const newProject = {
        contract_no: 'TEST-001',
        region: '惠州',
        process_name: '焊接机'
      };
      
      const response = await request(app)
        .post('/api/projects')
        .send(newProject)
        .expect(201);
      
      expect(response.body.success).toBe(true);
      expect(response.body.data.contract_no).toBe('TEST-001');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/projects')
        .send({})
        .expect(400);
      
      expect(response.body.success).toBe(false);
    });
  });
});
```

## E2E Testing with Playwright

### Configuration (playwright.config.js)
```javascript
module.exports = {
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://localhost:3000',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } }
  ]
};
```

### E2E Test Example
```javascript
// tests/e2e/dashboard.spec.js
const { test, expect } = require('@playwright/test');

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    // Login
    await page.goto('/');
    await page.fill('[name="username"]', 'admin');
    await page.fill('[name="password"]', 'password');
    await page.click('button[type="submit"]');
    await page.waitForURL('/views/dashboard.html');
  });

  test('should display KPI cards', async ({ page }) => {
    await expect(page.locator('.stat-card')).toHaveCount(4);
    await expect(page.locator('.stat-title').first()).toContainText('总项目数');
  });

  test('should switch time range', async ({ page }) => {
    const firstChart = page.locator('.chart-card').first();
    await firstChart.locator('button:has-text("周度")').click();
    
    // Verify chart updates
    await expect(firstChart.locator('.time-toggle button.active')).toContainText('周度');
  });

  test('should filter by base', async ({ page }) => {
    await page.selectOption('#regionFilter', 'huizhou');
    await page.waitForTimeout(500); // Wait for chart refresh
    
    // Verify charts update
    await expect(page.locator('.chart-title')).toContainText('惠州');
  });
});
```

## Test Data Management

### Fixtures
```javascript
// tests/fixtures/projects.json
{
  "validProject": {
    "contract_no": "HT2024-001",
    "region": "惠州11仓",
    "process_name": "顶盖焊接机",
    "machine_install_start": "2024-03-01",
    "machine_install_end": "2024-03-15",
    "elec_install_start": "2024-03-10",
    "elec_install_end": "2024-03-20",
    "debug_end": "2024-03-25",
    "ship_plan_date": "2024-03-30",
    "week_number": "2024-W09"
  },
  "invalidProject": {
    "region": "惠州11仓"
    // Missing required contract_no
  }
}
```

### Test Setup
```javascript
// tests/helpers/setup.js
const db = require('../../src/models/database');

beforeAll(async () => {
  // Initialize test database
  await db.migrate.latest();
});

beforeEach(async () => {
  // Clean up tables before each test
  await db('projects').truncate();
  await db('users').truncate();
});

afterAll(async () => {
  // Close database connection
  await db.destroy();
});
```

## Coverage Reports

```bash
# Run tests with coverage
npm test -- --coverage

# Generate HTML report
npm test -- --coverage --coverageReporters=html

# Check coverage thresholds
npm test -- --coverage --coverageThreshold='{"global":{"branches":80}}'
```

## Running Tests

```bash
# Run all tests
npm test

# Run unit tests only
npm test -- tests/unit

# Run integration tests only
npm test -- tests/integration

# Run E2E tests
npx playwright test

# Run specific test file
npm test -- tests/unit/services/statsService.test.js

# Run in watch mode
npm test -- --watch
```

## Bug Report Template

```markdown
## Bug Report

**Severity**: [Critical/High/Medium/Low]
**Component**: [Backend/Frontend/API]

### Steps to Reproduce
1. Step 1
2. Step 2
3. Step 3

### Expected Behavior
[What should happen]

### Actual Behavior
[What actually happens]

### Environment
- OS: [e.g., Windows 11]
- Browser: [e.g., Chrome 120]
- Node.js: [e.g., 18.17.0]

### Screenshots/Logs
[If applicable]

### Related Test Case
[Test case ID if exists]
```

## References

- [Jest Documentation](https://jestjs.io/)
- [Playwright Documentation](https://playwright.dev/)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [AGENTS.md Testing Section](../../../../AGENTS.md#八测试说明)

---

**Note**: Write tests before or alongside implementation (TDD approach preferred). Maintain test coverage above 80%.
