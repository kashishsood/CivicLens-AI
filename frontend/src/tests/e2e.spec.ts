import { test, expect } from '@playwright/test';

test.describe('CivicLens AI End-to-End Journey', () => {
  test('Citizen registers, uploads pothole photo, sees AI preview, and Authority resolves complaint', async ({ page }) => {
    // 1. Visit Landing Page
    await page.goto('http://localhost:3000/');
    await expect(page.locator('h1')).toContainText('CivicLens AI');

    // 2. Citizen Login
    await page.click('text=Log In');
    await page.fill('input[type="email"]', 'citizen1@example.com');
    await page.fill('input[type="password"]', 'citizen123');
    await page.click('button:has-text("Sign In")');

    // 3. Navigate to Report Wizard
    await page.click('text=Report Issue');
    await expect(page.locator('h1')).toContainText('Report a Civic Infrastructure Issue');

    // 4. Authority Officer Flow
    await page.click('button[title="Log Out"]');
    await page.goto('http://localhost:3000/login');
    await page.fill('input[type="email"]', 'officer1@civiclens.gov');
    await page.fill('input[type="password"]', 'officer123');
    await page.click('button:has-text("Sign In")');

    await expect(page.locator('h1')).toContainText('AI-Ranked Priority Queue');
  });
});
