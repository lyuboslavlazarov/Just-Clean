import { expect, type Page } from '@playwright/test';

export const PASSWORD = process.env.E2E_PASSWORD!;
export const CLIENT = 'e2e-client@example.test';
export const ADMIN = 'e2e-admin@example.test';

export async function login(page: Page, email: string, next = '/profil') {
  await page.goto(`/vhod?next=${encodeURIComponent(next)}`);
  await page.getByLabel('Имейл').fill(email);
  await page.getByLabel('Парола').fill(PASSWORD);
  await page.getByRole('button', { name: 'Вход' }).click();
  await page.waitForURL((u) => u.pathname === next);
}

export async function setFulfillment(page: Page, kind: 'delivery' | 'pickup') {
  await page.goto('/admin/dostavka');
  await expect(page.getByText('Клиентът вижда само активната опция.')).toBeVisible();
  await page.getByLabel(kind === 'delivery' ? 'Доставка до адрес' : 'Вземане от място').check();
  await page.getByLabel('Адрес за вземане').fill('ул. Тестова 1, София');
  await page.getByLabel('Работно време за вземане').fill('Пн–Пт 10:00–18:00');
  await page.getByRole('button', { name: 'Запази' }).click();
  await expect(page.getByText('Запазено.')).toBeVisible();
}
