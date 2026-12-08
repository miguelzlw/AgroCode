import { test } from 'node:test';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { upgrades } from '../src/content/upgrades/tree';
import { applyCommand, fieldRoute, growStage, maturity, newFarm } from '../src/game/simulation/farm';
import { loadSave } from '../src/persistence/save';
import { buyUpgrade } from '../src/progression/purchase';
import { introducePerimeter, scanPerimeter, unlockBait } from '../src/game/defense/perimeter';
import { inspectSeed, newSeedLab } from '../src/game/defense/seedLab';

test('upgrades debit only once and require their parents', () => {
  const farm = { ...newFarm(), credits: 8 };
  const [repetition, variables, decisions] = upgrades;
  assert.equal(buyUpgrade(variables, farm, []), null);
  const first = buyUpgrade(repetition, farm, []);
  assert.ok(first);
  assert.equal(first.farm.credits, 6);
  assert.equal(buyUpgrade(repetition, first.farm, first.unlocked), null);
  assert.equal(buyUpgrade(decisions, first.farm, first.unlocked), null);
  const second = buyUpgrade(variables, first.farm, first.unlocked);
  assert.ok(second);
  const third = buyUpgrade(decisions, second.farm, second.unlocked);
  assert.deepEqual(third?.unlocked, ['repeticao', 'variaveis', 'decisoes']);
  assert.equal(third?.farm.credits, 2);
});

test('a saved MVP keeps the script, farm and Repetição', () => {
  const farm = { ...newFarm(), credits: 18 };
  const { size: _, plots, ...oldFields } = farm;
  const oldFarm = { ...oldFields, plots: plots.map((plot) => plot?.plantedAt ?? null) };
  const code = '# meu código';
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: () => JSON.stringify({ farm: oldFarm, unlocked: true, code }) },
  });
  try {
    assert.deepEqual(loadSave(), { farm, unlocked: ['repeticao'], code });
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('expanding preserves coordinates, age and drone position', () => {
  const farm = { ...newFarm(), position: 2, credits: 12 };
  const unlocked = ['repeticao', 'variaveis', 'decisoes', 'percurso'] as const;
  const expansion = upgrades.find(({ id }) => id === 'expansao');
  assert.ok(expansion);
  const result = buyUpgrade(expansion, farm, [...unlocked]);
  assert.ok(result);
  assert.equal(result.farm.size, 4);
  assert.equal(result.farm.plots.length, 16);
  assert.deepEqual(fieldRoute(4)[result.farm.position], fieldRoute(2)[farm.position]);
  assert.deepEqual(result.farm.plots[result.farm.position], farm.plots[farm.position]);
  assert.equal(result.farm.plots.filter(Boolean).length, 2);
});

test('beans pair only on adjacent tiles and directional movement respects edges', () => {
  const farm = { ...newFarm(), plots: Array.from({ length: 16 }, () => null), size: 4 as const };
  const boundary = applyCommand(farm, 'mover', 1, 'norte');
  assert.equal(boundary.success, false);
  assert.equal(boundary.state.tick, farm.tick);
  const left = applyCommand(farm, 'plantar', 2, 'feijao').state;
  const moved = applyCommand(left, 'mover', 3, 'leste').state;
  assert.deepEqual(fieldRoute(4)[moved.position], [1, 0]);
  const pair = applyCommand(moved, 'plantar', 4, 'feijao').state;
  assert.ok(pair.plots[0]?.companion && pair.plots[moved.position]?.companion);
  assert.equal(growStage(left.plots[0], left.tick + 3), 2);
  assert.equal(growStage(pair.plots[0], left.tick + 3), maturity);
});

test('the first fox can be detected, filtered by sector or allowed to take one crop', () => {
  const farm = introducePerimeter(newFarm(), true);
  const advance = (state: typeof farm, count: number) => {
    for (let i = 0; i < count; i++) state = applyCommand(state, 'mover', 1).state;
    return state;
  };
  const alert = advance(farm, 2);
  assert.deepEqual(scanPerimeter(alert), { detectado: true, setor: 'leste', especie: 'raposa', passos: 3, bloqueios: 0, perdas: 0, capturas: 0, contaminacoes: 0 });
  const guarded = applyCommand(alert, 'ativar_cerca', 5, 'leste').state;
  const outcome = advance(guarded, 2);
  assert.equal(outcome.perimeter?.blocked, 1);
  assert.equal(outcome.perimeter?.lost, 0);
  assert.equal(outcome.perimeter?.signal?.kind, 'bloqueio');
  const wrong = applyCommand(alert, 'ativar_cerca', 5, 'norte').state;
  const breach = advance(wrong, 2);
  assert.equal(breach.perimeter?.blocked, 0);
  assert.equal(breach.perimeter?.lost, 1);
  assert.equal(breach.plots.filter(Boolean).length, farm.plots.filter(Boolean).length - 1);
  assert.equal(advance(introducePerimeter(newFarm(), false), 8).perimeter?.intruder, null);
});

test('seed fingerprints match the fictional payloads and inspection has no cost', () => {
  const laboratory = newSeedLab();
  const bad = inspectSeed(laboratory, 'trigo');
  const digest = (state: string) => createHash('sha256').update(`agrocode:v1:trigo:${state}`).digest('hex');
  assert.equal(bad.hash_esperado, digest('integro'));
  assert.equal(bad.hash_encontrado, digest('alterado'));
  assert.equal(laboratory.lot, 1);
  const farm = { ...newFarm(), seedLab: laboratory };
  const isolated = applyCommand(farm, 'quarentenar_semente', 1).state;
  assert.ok(isolated.seedLab);
  const good = inspectSeed(isolated.seedLab, 'trigo');
  assert.equal(good.hash_encontrado, good.hash_esperado);
  assert.equal(applyCommand(isolated, 'quarentenar_semente', 2).success, false);
});

test('a crow bypasses a sector fence while bait captures it and a pest can contaminate', () => {
  const farm = unlockBait(newFarm());
  assert.ok(farm.perimeter);
  const activeCrow = { ...farm, perimeter: { ...farm.perimeter, intruder: { side: 'norte', kind: 'corvo', arrivesAt: 2 } as const } };
  const fenced = applyCommand(activeCrow, 'ativar_cerca', 1, 'norte').state;
  const lost = applyCommand(fenced, 'mover', 2).state;
  assert.equal(lost.perimeter?.blocked, 0);
  assert.equal(lost.perimeter?.lost, 1);
  const bait = applyCommand(activeCrow, 'criar_isca', 1, 'norte').state;
  const captured = applyCommand(bait, 'mover', 2).state;
  assert.equal(captured.perimeter?.captured, 1);
  assert.equal(captured.perimeter?.bait, null);
  assert.equal(captured.perimeter?.lost, 0);
  const pest = { ...farm, perimeter: { ...farm.perimeter, intruder: { side: 'leste', kind: 'praga', arrivesAt: 1 } as const } };
  const contaminated = applyCommand(pest, 'mover', 1).state;
  assert.equal(contaminated.perimeter?.contaminated, 1);
  assert.equal(contaminated.plots.filter((plot) => plot?.compromised).length, 1);
});
