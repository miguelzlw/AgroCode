import { test } from 'node:test';
import assert from 'node:assert/strict';
import { upgrades } from '../src/content/upgrades/tree';
import { newFarm } from '../src/game/simulation/farm';
import { loadSave } from '../src/persistence/save';
import { buyUpgrade } from '../src/progression/purchase';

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
  const code = '# meu código';
  const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: { getItem: () => JSON.stringify({ farm, unlocked: true, code }) },
  });
  try {
    assert.deepEqual(loadSave(), { farm, unlocked: ['repeticao'], code });
  } finally {
    if (storage) Object.defineProperty(globalThis, 'localStorage', storage);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
