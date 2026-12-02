import assert from 'node:assert/strict';
import { chromium, webkit, expect } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { startLocalAuthSimulator } from '../fixtures/local-auth-http-server.mjs';
import { isReleasedPath } from '../../apps/web/lib/release-scope.ts';
import { navigateReleased, accountAction, openLegacyLessons } from './released-navigation.mjs';

// Full production application, loopback-only synthetic data. Never hosted users.
const origin = 'http://127.0.0.1:3199';
const base = process.argv.includes('--restore')
  ? 'build/ui-restore-002'
  : 'build/ui-mobile-001';
mkdirSync(base, { recursive: true });
const simulator = await startLocalAuthSimulator({ archiveInventory: true, guildRole: 'member' });
const result = { syntheticData: true, productionProof: false, runs: [] };
try {
  for (const [name, launcher, viewport, touch] of [
    ['desktop', chromium, { width: 1440, height: 1000 }, false],
    ['mobile', webkit, { width: 390, height: 844 }, true],
    ['small-mobile', webkit, { width: 320, height: 740 }, true],
    ['landscape', webkit, { width: 844, height: 390 }, true],
  ]) {
    const browser = await launcher.launch();
    const context = await browser.newContext({
      viewport,
      isMobile: touch,
      hasTouch: touch,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const run = {
      name,
      checks: [],
      errors: [],
      consoleErrors: [],
      forbiddenResponsePaths: [],
      externalOrigins: [],
      passed: false,
    };
    result.runs.push(run);
    page.on('response', (response) => {
      if (response.status() === 403) {
        run.forbiddenResponsePaths.push(new URL(response.url()).pathname);
      }
    });
    const check = (name, pass) => {
      run.checks.push({ name, pass });
      assert.ok(pass, name);
    };
    page.on('pageerror', (e) => run.errors.push(e.message));
    page.on('console', (e) => {
      if (e.type() === 'error') run.consoleErrors.push(e.text());
    });
    page.on('request', (r) => {
      const o = new URL(r.url()).origin;
      if (![origin, 'http://127.0.0.1:3202'].includes(o))
        run.externalOrigins.push(o);
    });
    try {
      await page.goto(origin + '/auth');
      const login = page.getByRole('button', { name: 'Entrar', exact: true });
      await expect(login).toBeEnabled();
      await page.getByLabel('E-mail').fill('local-only@fixture.invalid');
      await page
        .getByLabel('Senha', { exact: true })
        .fill('synthetic-local-only');
      await login.click();
      await page.waitForURL(origin + '/');
      await expect(
        page.getByRole('main', { name: 'Acampamento Principal' }),
      ).toHaveAttribute('data-camp', 'rpg2-007c');
      check('current account login works', true);
      const allowed = await page
        .locator('a[href^="/journey"]')
        .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      check(
        'camp destinations remain in scope and shop stays behind its official gate',
        allowed.every((path) => ['/journey/shop', '/journey/equipment'].includes(path) || isReleasedPath(path)),
      );
      check(
        'camp replaces the legacy navigation shell',
        (await page.getByRole('navigation', { name: 'Navegação principal' }).count()) === 0,
      );
      check(
        'approved camp destinations point to existing paths',
        ['/journey/hero','/journey/worlds','/journey/phases/o-jardim-e-a-escolha','/journey/backpack','/journey/guild','/journey/arena','/journey/shop'].every(path => allowed.includes(path)),
      );
      const collapse = page.getByRole('button', {
        name: 'Recolher menu',
        exact: true,
      });
      if (touch) {
        const bounds = await collapse.boundingBox();
        check(
          'menu touch target at least44px',
          bounds.width >= 44 && bounds.height >= 44,
        );
      }
      await collapse.click();
      const open = page.getByRole('button', {
        name: 'Abrir menu',
        exact: true,
      });
      await expect(open).toHaveAttribute('aria-expanded', 'false');
      check('camp menu collapses', true);
      await open.click();
      const menu = page.getByRole('complementary', {
        name: 'Menu principal',
      });
      await expect(menu).toBeVisible();
      await expect(
        page.getByRole('button', { name: 'Recolher menu', exact: true }),
      ).toHaveAttribute('aria-expanded', 'true');
      check('camp menu opens', true);
      await page.keyboard.press('Escape');
      await expect(
        page.getByRole('button', { name: 'Abrir menu', exact: true }),
      ).toBeFocused();
      check('Escape closes and returns focus', true);
      await page.keyboard.press('Enter');
      await expect(menu).toBeVisible();
      check('menu remains keyboard-operable', true);
      await menu.getByRole('link', { name: 'EBD', exact: true }).click();
      await page.waitForURL(origin + '/journey/guild/ebd');
      await openLegacyLessons(page);
      await expect(page.getByLabel('Área da Escola Bíblica')).toBeAttached();
      check('EBD reached through principal menu', true);
      check(
        'camp menu is scoped to the camp route',
        (await page.getByRole('complementary', { name: 'Menu principal' }).count()) === 0,
      );
      await page.goto(origin + '/journey/guild');
      await expect(
        page.getByRole('heading', { name: 'Minha Guilda', exact: true }),
      ).toBeVisible();
      check('existing Guilda screen preserved', true);
      await navigateReleased(page, 'Meu avatar');
      await expect(
        page.getByRole('heading', { name: 'Local WebKit', exact: true }),
      ).toBeVisible();
      check(
        'avatar source loads',
        await page
          .locator('main [data-avatar-base]')
          .evaluate((image) => image.complete && image.naturalWidth > 0),
      );
      check(
        'four attributes are read-only',
        (await page
          .getByLabel('Atributos do Viajante')
          .locator('dd')
          .count()) === 4,
      );
      await page
        .getByRole('button', { name: 'Abrir Herói', exact: true })
        .click();
      await page
        .getByRole('menuitem', { name: 'Trocar Viajante', exact: true })
        .click();
      await page
        .getByRole('dialog', { name: 'Trocar de Viajante?' })
        .getByRole('button', { name: 'Cancelar', exact: true })
        .click();
      await expect(
        page.getByRole('heading', { name: 'Local WebKit', exact: true }),
      ).toBeVisible();
      check('canceling switch preserves current traveler', true);
      check(
        'no horizontal overflow',
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({
        path: base + '/' + name + '-validated.png',
        fullPage: true,
      });
      await navigateReleased(page, 'Mochila');
      await expect(page.getByRole('heading', { name: 'Botas do Viajante', exact: true })).toBeVisible();
      await expect(
        page.getByRole('tab', { name: /Equipamentos.*3 possuídos/ }),
      ).toBeVisible();
      await page.locator('main img[src]').evaluateAll(images => Promise.all(images.map(image => image.decode())));
      check('populated backpack fits after original icon decodes', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      check('inventory icon fits its card', await page.locator('main img[src]').evaluateAll(images => images.every(image => image.getBoundingClientRect().right <= image.closest('article').getBoundingClientRect().right)));
      check('backpack remains consultation only', await page.getByRole('button', { name: /equipar|vender|comprar|transferir/i }).count() === 0);
      await page.screenshot({ path: base + '/' + name + '-backpack-populated.png', fullPage: true });
      await navigateReleased(page, 'Jornada');
      const map = page.getByRole('main', { name: 'Mapa da Jornada Bíblica' });
      await expect(map).toBeVisible();
      const worlds = map.getByRole('list', { name: 'Selecione um mundo' });
      await expect(worlds.getByRole('button')).toHaveCount(9);
      const progress = map.getByRole('progressbar', { name: 'Histórias concluídas' });
      await expect(progress).toHaveAttribute('value', '0');
      await expect(progress).toHaveAttribute('max', '5');
      check('Jornada does not promote local progress', await map.getByText(/Progresso local não concede XP, moedas ou baús online/).count() === 1);
      check('Jornada buttons only select worlds', await map.locator('button,input,textarea,select').count() === 9);
      await expect(map.getByRole('link', { name: 'Começar história principal' })).toHaveAttribute('href', '/journey/stories/creation');
      await page.screenshot({ path: base + '/' + name + '-journey-map.png', fullPage: true });
      await worlds.getByRole('button', { name: /Selecionar Os Patriarcas/ }).click();
      await expect(map.getByRole('link', { name: 'Ver preparação' })).toHaveAttribute('href', '/journey/worlds/patriarchs');
      await page.goto(origin + '/journey/worlds/origins');
      await expect(page.getByRole('list', { name: 'Histórias de As Origens' })).toBeVisible();
      check('origins preserves five stories without splitting Eden and Fall', await page.getByRole('list', { name: 'Histórias de As Origens' }).getByRole('listitem').count() === 5);
      for (const id of ['creation','garden-choice','cain-abel','noah-ark','babel']) {
        await page.goto(origin + '/journey/stories/' + id);
        if (id === 'creation') {
          await expect(page).toHaveURL(/\/journey\/stories\/creation\/explore$/);
          await expect(page.getByRole('heading', { level: 1, name: /^Dia 1/ })).toBeVisible();
          check('creation story opens its dedicated exploration', true);
        } else {
          await expect(page.getByRole('region', { name: 'Objetivos e requisitos' })).toBeVisible();
          check('read-only story ' + id + ' has no completion action', await page.locator('main button,main textarea,main input').count() === 0);
        }
        check('read-only story ' + id + ' fits mobile viewport', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
      await page.reload();
      await expect(page.getByRole('region', { name: 'Objetivos e requisitos' })).toBeVisible();
      check('Jornada reload remains read only', await page.locator('[data-story-mode="read-only"]').count() === 1);
      await page.goto(origin + '/journey/worlds/patriarchs');
      await expect(page.getByText('Bloqueado · As histórias deste mundo ainda estão em preparação.', { exact: true })).toBeVisible();
      check('planned world remains blocked without invented activities', await page.locator('main button,main input,main textarea').count() === 0);
      // HTTP checks are real release guards, not routed or fabricated responses.
      for (const path of [
        '/journey/tower',
        '/journey/equipment',
        '/journey/shop',
        '/journey/minigames/unapproved',
        '/journey/stories/blocked',
        '/journey/worlds/blocked',
      ]) {
        const response = await context.request.get(origin + path);
        check('protected ' + path, response.status() === 403);
      }
      for (const path of ['/journey/backpack','/journey/collection','/journey/diary','/journey/arena','/journey/arena/deck','/journey/arena/tower']) {
        const response = await context.request.get(origin + path);
        check('consultation route ' + path, response.status() === 200);
      }
      const authority = await context.request.post(origin + '/api/authority', {
        data: { operation: 'starter' },
      });
      check('economy authority remains denied', authority.status() === 403);
      await accountAction(page, 'Sair da conta');
      await page.waitForURL(origin + '/auth');
      await expect(
        page.getByRole('heading', { name: 'Entrar', exact: true }),
      ).toBeVisible();
      check('current logout works', true);
      await page
        .getByRole('link', { name: 'Criar Conta', exact: true })
        .click();
      await expect(
        page.getByRole('heading', { name: 'Criar Conta', exact: true }),
      ).toBeVisible();
      await expect(page.getByLabel('Nome de exibição')).toBeVisible();
      check(
        'existing registration form preserved without creating an account',
        true,
      );
      await page.goto(origin + '/auth/recover');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      check('existing recovery route remains available', true);
      check('no page errors', run.errors.length === 0);
      check('no console errors', run.consoleErrors.length === 0);
      check('no external origins', run.externalOrigins.length === 0);
      run.passed = true;
    } catch (error) {
      run.failure = error.message;
      await page
        .screenshot({
          path: base + '/' + name + '-failure.png',
          fullPage: true,
        })
        .catch(() => {});
    } finally {
      await context.close();
      await browser.close();
      writeFileSync(
        base + '/browser-results.json',
        JSON.stringify(result, null, 2),
      );
    }
  }
} finally {
  await new Promise((resolve) => simulator.close(resolve));
}
console.log(
  JSON.stringify(
    result.runs.map(
      ({
        name,
        passed,
        checks,
        errors,
        consoleErrors,
        forbiddenResponsePaths,
        failure,
      }) => ({
        name,
        passed,
        checks: checks.length,
        errors,
        consoleErrors,
        forbiddenResponsePaths,
        failure,
      }),
    ),
  ),
);
if (result.runs.some((r) => !r.passed)) process.exitCode = 1;
