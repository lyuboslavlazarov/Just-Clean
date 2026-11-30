import { expect, test } from '@playwright/test';
import { CLIENT, login } from './helpers';

test('създаване на годишен план, минути, отметки и лента „Днес“', async ({ page }) => {
  await login(page, CLIENT, '/plan');
  if (await page.getByRole('button', { name: '← Промени анкетата' }).isVisible()) await page.getByRole('button', { name: '← Промени анкетата' }).click();

  await page.getByRole('button', { name: 'Повече: Спалня' }).click();
  await page.getByLabel('Има домашни любимци').check();
  for (const d of ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']) {
    const b = page.getByRole('button', { name: d, exact: true });
    if ((await b.getAttribute('aria-pressed')) !== 'true') await b.click();
  }
  await page.getByLabel('Твоето име').fill('Мария');
  await page.getByRole('button', { name: /Създай годишния план|Генерирай наново/ }).click();

  await expect(page.getByRole('heading', { name: 'Планът на Мария' })).toBeVisible();
  await expect(page.getByText('365', { exact: true })).toBeVisible(); // всеки ден е ден за чистене
  await expect(page.getByRole('heading', { name: 'Препарати за годината' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Купи' }).first()).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Спалня 2' }).first()).toBeVisible();
  await expect(page.getByRole('cell', { name: '2 пъти седмично' }).first()).toBeVisible(); // любимци → подове 2×

  // отметка и минути се пазят след презареждане
  const first = page.locator('.task').first();
  await first.getByRole('checkbox').check();
  await first.getByRole('spinbutton').fill('33');
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.locator('.task').first().getByRole('checkbox')).toBeChecked();
  await expect(page.locator('.task').first().getByRole('spinbutton')).toHaveValue('33');

  // лентата „Днес“ се вижда на всяка страница
  await page.goto('/');
  await expect(page.getByRole('status').filter({ hasText: 'Днес:' })).toBeVisible();

  // .ics абонамент
  const href = await (await page.goto('/plan'), page.getByLabel('Линк към календара').inputValue());
  const res = await page.request.get(href);
  expect(res.status()).toBe(200);
  const body = await res.text();
  expect(body).toContain('BEGIN:VCALENDAR');
  expect((body.match(/BEGIN:VEVENT/g) ?? []).length).toBeGreaterThan(300);
});
