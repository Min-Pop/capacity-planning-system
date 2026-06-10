const { test, expect } = require('@playwright/test');

const LOGIN = {
  username: 'admin-001',
  password: '123456'
};

async function login(page) {
  await page.goto('/login');
  await page.fill('input[name="username"]', LOGIN.username);
  await page.fill('input[name="password"]', LOGIN.password);
  await page.click('button[type="submit"]');
  await expect(page).not.toHaveURL(/\/login$/);
}

test.describe('real page regressions', () => {
  test('expired auth token redirects to login instead of showing stale load failure', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('auth-storage', JSON.stringify({
        state: {
          user: { id: 1, username: 'admin-001', name: 'Admin' },
          token: 'expired-token',
          isAuthenticated: true
        },
        version: 0
      }));
    });

    await page.goto('/manpower');

    await expect(page).toHaveURL(/\/login$/);
    await expect.poll(async () => page.evaluate(() => localStorage.getItem('auth-storage'))).toBeNull();
  });

  test('delivery plan cards keep hover details and real data', async ({ page }) => {
    await login(page);

    await page.goto('/delivery-plan');
    const projects = await (await page.request.get('/api/projects?weekNumber=latest')).json();
    expect(projects.success).toBe(true);
    expect(projects.data.length).toBeGreaterThan(0);

    await expect(page.getByText('DX2509-26')).toBeVisible();

    const totalCard = page.locator('.card').filter({ hasText: String(projects.data.length) }).first();
    await expect(totalCard).toBeVisible();
    await totalCard.hover();

    await expect(page.getByRole('tooltip').first()).toBeVisible();
  });

  test('manpower page shows nonzero global config and coefficient values', async ({ page }) => {
    await login(page);

    await page.goto('/manpower');
    await expect(page.locator('.stat-card').first()).toBeVisible();

    const currentConfigCard = page.locator('.stat-card').nth(1);
    await expect(currentConfigCard).toBeVisible();
    await expect.poll(async () => {
      const text = await currentConfigCard.innerText();
      const value = Number((text.match(/([\d.]+)/) || [])[1] || 0);
      return value;
    }).toBeGreaterThan(0);

    const firstCoefficient = page.locator('table input[type="number"]').first();
    await expect(firstCoefficient).toBeVisible();
    await expect(firstCoefficient).toHaveValue(/^\d+(\.\d)?$/);
  });
});
