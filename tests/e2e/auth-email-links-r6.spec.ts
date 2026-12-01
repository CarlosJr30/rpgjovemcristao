import { expect, test, type BrowserContext } from '@playwright/test';
import path from 'node:path';

const testUserId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const testEmail = 'auth-link-r6@example.invalid';

async function mockNativeAuth(context: BrowserContext, confirmed = false) {
  await context.route('**/*', (route) =>
    ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname)
      ? route.continue()
      : route.abort(),
  );
  const user = {
    id: testUserId,
    aud: 'authenticated',
    role: 'authenticated',
    email: testEmail,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    identities: [],
    email_confirmed_at: confirmed ? '2026-11-30T12:00:00.000Z' : null,
    created_at: '2026-11-30T12:00:00.000Z',
  };
  await context.route('**/auth/v1/**', async (route) => {
    const endpoint = new URL(route.request().url()).pathname;
    if (endpoint.endsWith('/signup')) {
      await route.fulfill({ json: { user, session: null } });
      return;
    }
    if (endpoint.endsWith('/recover') || endpoint.endsWith('/otp')) {
      await route.fulfill({ json: {} });
      return;
    }
    if (endpoint.endsWith('/user') && confirmed) {
      await route.fulfill({ json: user });
      return;
    }
    await route.fulfill({ status: 401, json: { message: 'No mock session' } });
  });
}

function screenshotPath(name: string) {
  return path.resolve(process.cwd(), 'build/task-0125-registration-r6', name);
}

test('signup link mode explains confirmation and does not request a code', async ({
  page,
  context,
}, testInfo) => {
  await mockNativeAuth(context);
  await page.goto('/auth?mode=register');
  await page.getByLabel('E-mail').fill(testEmail);
  await page
    .getByLabel('Senha', { exact: true })
    .fill('synthetic-test-password');
  await page
    .getByLabel('Confirmar senha', { exact: true })
    .fill('synthetic-test-password');
  await page.getByRole('button', { name: 'Criar Conta' }).click();

  await expect(
    page.getByText('Confira seu e-mail para confirmar sua conta.'),
  ).toBeVisible();
  await expect(page.getByText(/Abra o link recebido/)).toBeVisible();
  await expect(page.getByLabel('Código de confirmação')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Reenviar link' }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: screenshotPath(`signup-link-${testInfo.project.name}.png`),
    fullPage: true,
  });
});

test('password recovery link mode uses the same approved visual shell', async ({
  page,
  context,
}, testInfo) => {
  await mockNativeAuth(context);
  await page.goto('/auth/recover');
  await page.getByLabel('E-mail').fill(testEmail);
  await expect(page.getByRole('button', { name: 'Enviar Link' })).toBeVisible();
  await page.getByRole('button', { name: 'Enviar Link' }).click();

  await expect(
    page.getByRole('heading', { name: 'Confira seu E-mail' }),
  ).toBeVisible();
  await expect(page.getByText(/Abra o link de recuperação/)).toBeVisible();
  await expect(page.getByLabel('Código de recuperação')).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: screenshotPath(`recovery-link-${testInfo.project.name}.png`),
    fullPage: true,
  });
});
