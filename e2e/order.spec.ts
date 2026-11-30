import { expect, test } from '@playwright/test';
import { ADMIN, CLIENT, login, setFulfillment } from './helpers';

test('поръчка с активния начин → смяна в админа → новата поръчка вижда само новия начин', async ({ browser }) => {
  const admin = await (await browser.newContext()).newPage();
  const client = await (await browser.newContext()).newPage();
  await login(admin, ADMIN, '/admin');
  await setFulfillment(admin, 'delivery');

  // 1) клиентът поръчва с доставка
  await login(client, CLIENT);
  await client.goto('/magazin');
  await client.getByRole('button', { name: /Добави: Бял оцет/ }).click();
  await expect(client.getByRole('link', { name: 'Количка (1)' })).toBeVisible();
  await client.goto('/porachka');
  await expect(client.getByText('Доставка до адрес')).toBeVisible();
  await expect(client.getByText('Вземане от място')).toHaveCount(0);
  await client.getByLabel('Телефон').fill('0888 123 456');
  await client.getByLabel('Адрес за доставка').fill('ул. Клиентска 5, Пловдив');
  await client.getByRole('button', { name: /Поръчай/ }).click();
  await expect(client.getByRole('heading', { name: /Благодарим! Поръчка №\d+/ })).toBeVisible();
  await expect(client.getByText('€6.09').first()).toBeVisible(); // цената идва от базата
  await expect(client.getByRole('link', { name: 'Количка (0)' })).toBeVisible();

  // 2) админът сменя на вземане от място
  await setFulfillment(admin, 'pickup');

  // 3) нова поръчка: вижда само вземане, без поле за адрес
  await client.goto('/magazin');
  await client.getByRole('button', { name: /Добави: Сапун за петна/ }).click();
  await client.goto('/porachka');
  await expect(client.getByText('Вземане от място')).toBeVisible();
  await expect(client.getByText('ул. Тестова 1, София')).toBeVisible();
  await expect(client.getByLabel('Адрес за доставка')).toHaveCount(0);
  await expect(client.getByLabel('Телефон')).toHaveValue('0888 123 456'); // запомнен от първата поръчка
  expect(await client.content()).not.toContain('Доставка до адрес');
  await client.getByRole('button', { name: /Поръчай/ }).click();
  await expect(client.getByText(/Вземане от място · плащане при получаване/)).toBeVisible();

  // 4) поръчките се виждат в профила и в админа
  await client.goto('/profil');
  await expect(client.getByText(/№\d+ · .* · Вземане от място/)).toBeVisible();
  await expect(client.getByText(/№\d+ · .* · Доставка до адрес/)).toBeVisible();
  await admin.goto('/admin/porachki?s=new');
  await expect(admin.getByText('Тест Клиент · 0888 123 456').first()).toBeVisible();

  await setFulfillment(admin, 'delivery'); // връщаме по подразбиране
});

test('клиент без права не влиза в админа', async ({ page }) => {
  await login(page, CLIENT);
  await page.goto('/admin');
  await expect(page).toHaveURL('/');
});

test('страниците, които изискват вход, пращат към вход', async ({ page }) => {
  for (const p of ['/plan', '/porachka', '/profil', '/admin']) {
    await page.goto(p);
    await expect(page).toHaveURL(new RegExp(`/vhod\\?next=${encodeURIComponent(p).replace(/\//g, '%2F')}`));
  }
});
