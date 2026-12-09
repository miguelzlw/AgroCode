import { expect, test, type Page } from '@playwright/test';
import type { UpgradeId } from '../../src/content/upgrades/tree';
import { expandFarm, newFarm, type Farm } from '../../src/game/simulation/farm';
import { newCampaign, type Campaign } from '../../src/progression/campaign';
import { programs } from '../fixtures/programs';

type Save = { code: string; unlocked: UpgradeId[]; farm: Farm; campaign?: Campaign };
const progression: UpgradeId[] = ['repeticao', 'variaveis', 'decisoes', 'percurso', 'expansao', 'listas', 'dicionarios', 'funcoes'];

async function openGame(page: Page, seed?: Save) {
  if (seed) await page.addInitScript((save) => {
    if (!localStorage.getItem('horta-de-sinal.v1')) localStorage.setItem('horta-de-sinal.v1', JSON.stringify(save));
  }, seed);
  await page.goto('/');
  await expect(page.getByText('Python pronto', { exact: true })).toBeVisible();
  await expect(page.locator('.map-canvas[data-ready=true]')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Editor Python' })).toBeVisible();
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function readSave(page: Page): Promise<Save & { campaign: Campaign }> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('horta-de-sinal.v1')!));
}

async function edit(page: Page, code: string) {
  await page.getByRole('textbox', { name: 'Editor Python' }).fill(code);
}

async function run(page: Page) {
  await button(page, 'Executar').click();
  await expect(page.getByRole('status').filter({ hasText: 'Programa concluído.' })).toBeVisible();
}

test('a new game starts with an incomplete script and rewards using while to plant', async ({ page }) => {
  await openGame(page);
  await expect(button(page, 'Comprar Repetição por 2 créditos')).toBeDisabled();
  await expect(page.getByRole('textbox', { name: 'Editor Python' })).not.toContainText('colher()');
  await button(page, 'Canteiro 02').click();
  await expect(page.getByText(/Acertou/)).toBeVisible();
  await button(page, 'Mostrar uma pista').click();
  await expect(page.getByText(/qual canteiro está sob o drone/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Usar no editor' })).toHaveCount(0);
  await button(page, '5×').click();
  await edit(page, programs.basics);
  await run(page);
  await button(page, 'Comprar Repetição por 2 créditos').click();
  await edit(page, programs.repeticao);
  await run(page);
  const save = await readSave(page);
  expect(save.unlocked).toEqual(['repeticao']);
  expect(save.farm.plots.every(Boolean)).toBe(true);
  expect(save.farm.credits).toBe(0);
  expect(save.campaign.completed).toBe(2);
});

test('a large wallet cannot skip missions and the extra campaign preserves the original save', async ({ page }) => {
  await openGame(page, { code: 'mover()', unlocked: [], farm: { ...newFarm(), credits: 5000 } });
  await expect(button(page, 'Comprar Repetição por 2 créditos')).toBeDisabled();
  await expect(button(page, 'Comprar Canteiro-isca por 8 créditos')).toBeDisabled();
  await button(page, 'Abrir campanha extra').click();
  await expect(page.getByLabel('0 créditos')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Voltar à fazenda original')).toBeVisible();
  await button(page, 'Voltar à fazenda original').click();
  await expect(page.getByLabel('5000 créditos')).toBeVisible();
  await expect(button(page, 'Comprar Repetição por 2 créditos')).toBeDisabled();
});

test('step shows the pending Python line and stop works from a mobile pause', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openGame(page, { code: 'passos = 0\nif passos == 0:\n    mover()\nmover()', unlocked: progression.slice(0, 3), farm: newFarm() });
  await button(page, 'Passo').click();
  await expect(page.locator('.code-paused-line[data-program-line="2"]')).toBeVisible();
  expect((await readSave(page)).farm.tick).toBe(0);
  await button(page, 'Passo no mapa').click();
  await expect(page.locator('.code-paused-line[data-program-line="3"]')).toBeVisible();
  expect((await readSave(page)).farm.tick).toBe(0);
  await button(page, 'Passo no mapa').click();
  await expect(page.locator('.code-paused-line[data-program-line="4"]')).toBeVisible();
  expect((await readSave(page)).farm.tick).toBe(1);
  await button(page, 'Parar execução no mapa').click();
  await expect(page.getByRole('status').filter({ hasText: 'Execução interrompida.' })).toBeVisible();
  expect((await readSave(page)).farm.tick).toBe(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('the advanced manuals drive quarantine, fencing and bait, with persistent results', async ({ page }) => {
  await openGame(page, { code: 'mover()', unlocked: progression, campaign: { ...newCampaign(), completed: 5 }, farm: { ...expandFarm(newFarm()), credits: 48 } });
  await button(page, 'Comprar Sensor de perímetro por 6 créditos').click();
  await button(page, 'Comprar Cerca de pulso por 6 créditos').click();
  await expect(button(page, 'Comprar Quarentena por 8 créditos')).toBeDisabled();
  await button(page, '5×').click();
  await edit(page, programs.cerca);
  await run(page);
  await button(page, 'Comprar Quarentena por 8 créditos').click();
  await button(page, 'Comprar Canteiro-isca por 8 créditos').click();
  await page.getByRole('link', { name: 'Ler Quarentena no manual' }).click();
  await expect(page.getByRole('heading', { name: 'Leia a impressão digital do lote' })).toBeVisible();
  await edit(page, programs.quarentena);
  await run(page);
  const before = await readSave(page);
  expect(before.farm.seedLab?.quarantined).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'Ler Canteiro-isca no manual' }).click();
  await edit(page, programs.iscas);
  await run(page);
  const defense = (await readSave(page)).farm.perimeter;
  expect(defense?.blocked).toBeGreaterThan(0);
  expect(defense?.captured).toBeGreaterThan(0);
  expect(defense?.lost).toBe(before.farm.perimeter?.lost);
  await expect(page.getByRole('heading', { name: 'Campanha concluída' })).toBeVisible();
  await page.reload();
  await expect(page.getByText(/capturas? na isca/)).toBeVisible();
  expect((await readSave(page)).farm.perimeter?.captured).toBe(defense?.captured);
});
