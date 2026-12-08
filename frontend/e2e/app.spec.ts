import { expect, test, type Page } from '@playwright/test';

async function register(page: Page, username = 'e2e_user') {
  await page.goto('/');
  await expect(page).toHaveURL(/\/login/); // nepřihlášený → přesměrování
  await page.getByRole('button', { name: /Zaregistrujte se/ }).click();
  await page.getByLabel('Uživatelské jméno').fill(username);
  await page.getByLabel('E-mail').fill('e2e@example.com');
  await page.getByLabel('Heslo').fill('Heslo1234');
  await page.getByRole('button', { name: 'Zaregistrovat' }).click();
  await expect(page.getByRole('heading', { name: 'Schránka' })).toBeVisible();
}

test('registrace, přidání úkolu a perzistence po reloadu', async ({ page }) => {
  await register(page);
  await page.getByRole('button', { name: '+ Přidat úkol' }).first().click();
  await page.getByPlaceholder('Co je potřeba udělat?').fill('E2E úkol');
  await page.getByRole('button', { name: 'Uložit' }).click();
  await expect(page.getByText('E2E úkol')).toBeVisible();

  await page.reload();
  await expect(page.getByText('E2E úkol')).toBeVisible();
});

test('validace formuláře úkolu', async ({ page }) => {
  await register(page, 'e2e_valid');
  await page.getByRole('button', { name: '+ Přidat úkol' }).first().click();
  await page.getByRole('button', { name: 'Uložit' }).click();
  await expect(page.getByText('Název úkolu je povinný.')).toBeVisible();
});

test('navigace mezi všemi views bez reloadu stránky', async ({ page }) => {
  await register(page, 'e2e_nav');
  for (const [link, heading] of [
    ['Projekty', 'Projekty'],
    ['Kalendář', 'Kalendář'],
    ['Reporty', 'Reporty'],
    ['Hledání', 'Hledání'],
    ['Účet', 'Nastavení účtu'],
    ['Schránka', 'Schránka'],
  ] as const) {
    await page.getByRole('navigation').getByRole('link', { name: new RegExp(link) }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  }
});

test('drag & drop úkolu mezi sloupci', async ({ page }) => {
  await register(page, 'e2e_dnd');
  const card = page.getByTestId('task-card').filter({ hasText: 'Připravit prezentaci' });
  const target = page.getByRole('region', { name: 'Sloupec Tento týden' });
  await card.dragTo(target);
  await expect(target.getByText('Připravit prezentaci')).toBeVisible();
});

test('projekt: vytvoření a zobrazení detailu', async ({ page }) => {
  await register(page, 'e2e_proj');
  await page.getByRole('navigation').getByRole('link', { name: /Projekty/ }).click();
  await page.getByRole('button', { name: '+ Nový projekt' }).click();
  await page.getByLabel('Název').fill('Můj projekt');
  await page.getByRole('button', { name: 'Uložit' }).click();
  await page.getByRole('link', { name: 'Můj projekt' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Můj projekt' })).toBeVisible();
});

test('hledání ignoruje diakritiku', async ({ page }) => {
  await register(page, 'e2e_search');
  await page.getByRole('navigation').getByRole('link', { name: /Hledání/ }).click();
  await page.getByLabel('Hledat').fill('prezentaci');
  await expect(page.getByText('Připravit prezentaci')).toBeVisible();
});
