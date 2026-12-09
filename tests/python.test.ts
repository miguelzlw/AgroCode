import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { before, test } from 'node:test';
import { loadPyodide } from 'pyodide';
import { programs } from './fixtures/programs';
import { introducePerimeter, unlockBait } from '../src/game/defense/perimeter';
import { newSeedLab } from '../src/game/defense/seedLab';
import { applyCommand, expandFarm, newFarm, type Command, type Farm, type FarmAction } from '../src/game/simulation/farm';
import { trackExecution } from '../src/progression/evidence';
import { advanceCampaign, newCampaign } from '../src/progression/campaign';
import { buyUpgrade } from '../src/progression/purchase';
import { upgrades, type UpgradeId } from '../src/content/upgrades/tree';

let python: Awaited<ReturnType<typeof loadPyodide>>;

before(async () => {
  python = await loadPyodide();
  python.runPython(await readFile(new URL('../src/python/runner.py', import.meta.url), 'utf8'));
});

function execute(source: string, unlocked: string[] = [], initialFarm = newFarm(), stopAtLine?: number) {
  let farm = initialFarm;
  let interrupted = false;
  const actions: FarmAction[] = [];
  const output: string[] = [];
  const evidence = trackExecution();
  const scope = python.runPython("{'execute': execute}");
  const bindings = {
    source, unlocked: JSON.stringify(unlocked),
    command: (name: Command, line: number, context: string, argument?: string) => {
      const action = evidence.annotate(farm, applyCommand(farm, name, line, argument), context, argument);
      actions.push(action);
      farm = action.state;
      return action.success;
    },
    query: (name: string, argument?: string) => JSON.stringify(evidence.query(farm, name, argument)),
    on_line: (line: number) => { if (line === stopAtLine) interrupted = true; },
    on_output: (text: string) => output.push(text), stopped: () => interrupted,
  };
  try {
    for (const [key, value] of Object.entries(bindings)) scope.set(key, value);
    const result = JSON.parse(python.runPython('execute(source, unlocked, command, query, on_line, on_output, stopped)', { globals: scope }));
    return { ...result, farm, actions, output };
  } finally {
    scope.destroy();
  }
}

test('MVP programs continue to grow, harvest and fill the field', () => {
  const first = execute(programs.basics);
  assert.equal(first.status, 'finished');
  assert.equal(first.farm.harvested, 1);
  assert.deepEqual(first.actions.map(({ line }: FarmAction) => line), [2, 3, 4, 5, 6, 7]);
  const loop = execute(programs.repeticao, ['repeticao'], first.farm);
  assert.equal(loop.status, 'finished');
  assert.ok(loop.farm.plots.every((plot: Farm['plots'][number]) => plot !== null));
});

test('unbought structures stop before any field actions', () => {
  const blocked = execute('mover()\nif True:\n    plantar()', ['repeticao', 'variaveis']);
  assert.equal(blocked.status, 'error');
  assert.equal(blocked.line, 2);
  assert.match(blocked.message, /Decisões/);
  assert.equal(blocked.actions.length, 0);
});

test('manual shows query values and uses branching to harvest and replant', () => {
  const unlocked = ['repeticao', 'variaveis', 'decisoes'];
  assert.deepEqual(execute(programs.variaveis, unlocked).output, ['False', 'False']);
  const decisions = execute(programs.decisoes, unlocked);
  assert.equal(decisions.status, 'finished');
  assert.equal(decisions.farm.harvested, 2);
  assert.equal(decisions.farm.position, 0);
  assert.equal(decisions.farm.credits, 4);
});

test('a loop without field actions ends with a useful error', () => {
  const runaway = execute('while True:\n    pass', ['repeticao']);
  assert.equal(runaway.status, 'error');
  assert.match(runaway.message, /sem agir/);
});

test('stopping on the next traced line leaves its action unapplied', () => {
  const stopped = execute('mover()\nplantar()\nmover()', [], newFarm(), 2);
  assert.equal(stopped.status, 'stopped');
  assert.equal(stopped.farm.position, 1);
  assert.equal(stopped.farm.tick, 1);
  assert.deepEqual(stopped.actions.map(({ command }: FarmAction) => command), ['mover']);
});

test('for visits each tile and the expansion lesson grows beans on the 4 × 4 field', () => {
  const unlocked = ['repeticao', 'variaveis', 'decisoes', 'percurso', 'expansao'];
  const farm = expandFarm(newFarm());
  const run = execute(programs.expansao, unlocked, farm);
  assert.equal(run.status, 'finished');
  assert.equal(run.farm.position, farm.position);
  assert.equal(run.farm.plots.filter((plot: Farm['plots'][number]) => plot?.crop === 'feijao').length, 16);
  assert.equal(run.actions.filter(({ command }: FarmAction) => command === 'mover').length, 16);
});

test('lists, dictionaries and functions keep their normal Python behavior', () => {
  const unlocked = ['repeticao', 'variaveis', 'decisoes', 'percurso', 'expansao', 'listas', 'dicionarios', 'funcoes'];
  const farm = expandFarm(newFarm());
  const route = execute(programs.listas, unlocked, farm);
  assert.equal(route.status, 'finished');
  assert.equal(route.actions.filter(({ command }: FarmAction) => command === 'mover').length, 4);
  assert.equal(route.farm.position, 0);
  assert.deepEqual(route.output, ['leste']);
  assert.equal(execute(programs.dicionarios, unlocked, farm).status, 'finished');
  const routine = execute(programs.funcoes, unlocked, farm);
  assert.equal(routine.status, 'finished');
  assert.deepEqual(routine.output, ['True', 'True', 'True', 'True']);
  assert.ok(routine.actions.some(({ line }: FarmAction) => line === 5));
  const alias = execute('lista = [1]\noutro = lista\nlista += [2]\nprint(outro[1])', unlocked, farm);
  assert.deepEqual(alias.output, ['2']);
});

test('in-game collection bounds and error locations avoid browser overload', () => {
  const unlocked = ['repeticao', 'variaveis', 'decisoes', 'percurso', 'expansao', 'listas', 'dicionarios', 'funcoes'];
  const growth = execute('lista = [1]\nwhile True:\n    lista += lista', unlocked);
  assert.equal(growth.status, 'error');
  assert.equal(growth.line, 3);
  assert.match(growth.message, /512 elementos/);
  const missing = execute('status = {"trigo": 1}\nprint(status["feijao"])', unlocked);
  assert.equal(missing.line, 2);
  assert.match(missing.message, /chave/);
  assert.match(execute('import sys', unlocked).message, /bloqueada/);
});

test('the defense lesson reads a dictionary and blocks a simulated intruder', () => {
  const unlocked = ['repeticao', 'variaveis', 'decisoes', 'percurso', 'expansao', 'listas', 'dicionarios', 'funcoes', 'sensor', 'cerca'];
  const farm = introducePerimeter(expandFarm(newFarm()), true);
  const patrol = execute(programs.cerca, unlocked, farm);
  assert.equal(patrol.status, 'finished', patrol.message);
  assert.ok(patrol.farm.perimeter.blocked >= 1);
  assert.equal(patrol.farm.perimeter.lost, 0);
  assert.ok(patrol.actions.some(({ signal }: FarmAction) => signal?.kind === 'bloqueio'));
  const locked = execute('ativar_cerca("norte")', unlocked.slice(0, -1), farm);
  assert.match(locked.message, /Cerca de pulso/);
  assert.equal(locked.actions.length, 0);
});

test('the quarantine lesson compares SHA-256 values before using a new lot', () => {
  const unlocked = ['repeticao', 'variaveis', 'decisoes', 'percurso', 'expansao', 'listas', 'dicionarios', 'funcoes', 'sensor', 'cerca', 'quarentena'];
  const farm = { ...expandFarm(newFarm()), seedLab: newSeedLab() };
  const inspected = execute(programs.quarentena, unlocked, farm);
  assert.equal(inspected.status, 'finished', inspected.message);
  assert.ok(inspected.farm.seedLab.quarantined > 0);
  assert.equal(inspected.farm.plots.filter((plot: Farm['plots'][number]) => plot?.compromised).length, 0);
  const unsafe = execute('plantar("feijao")\nisolar_canteiro()\nplantar("feijao")', unlocked, farm);
  assert.equal(unsafe.actions[0].state.plots[0].compromised, true);
  assert.equal(unsafe.farm.seedLab.isolated, 1);
  assert.equal(unsafe.farm.plots[0].compromised, undefined);
});

test('a combined patrol blocks foxes and observes crows and pests in bait plots', () => {
  const unlocked = ['repeticao', 'variaveis', 'decisoes', 'percurso', 'expansao', 'listas', 'dicionarios', 'funcoes', 'sensor', 'cerca', 'quarentena', 'iscas'];
  const farm = unlockBait({ ...expandFarm(newFarm()), seedLab: newSeedLab() });
  const patrol = execute(programs.iscas, unlocked, farm);
  assert.equal(patrol.status, 'finished', patrol.message);
  assert.ok(patrol.farm.perimeter.blocked > 0);
  assert.ok(patrol.farm.perimeter.captured >= 2);
  assert.equal(patrol.farm.perimeter.lost, 0);
  assert.equal(patrol.farm.perimeter.contaminated, 0);
});

test('all seven missions can be earned in order starting with an empty wallet', () => {
  let farm = newFarm();
  let unlocked: UpgradeId[] = [];
  let campaign = newCampaign();
  function run(code: string) {
    const result = execute(code, unlocked, farm);
    assert.equal(result.status, 'finished', result.message);
    for (const action of result.actions) campaign = advanceCampaign(campaign, action, unlocked);
    farm = result.farm;
  }
  function buy(id: UpgradeId) {
    const upgrade = upgrades.find((item) => item.id === id)!;
    const purchase = buyUpgrade(upgrade, farm, unlocked, campaign);
    assert.ok(purchase, `purchase ${id}, coins ${farm.credits}, missions ${campaign.completed}`);
    ({ farm, unlocked } = purchase);
  }
  run(programs.basics);
  assert.equal(campaign.completed, 1);
  buy('repeticao');
  run(programs.repeticao);
  assert.equal(campaign.completed, 2);
  run('colher()\nmover()\n'.repeat(4));
  buy('variaveis'); buy('decisoes');
  run(programs.decisoes);
  run(programs.decisoes);
  assert.equal(campaign.completed, 3);
  buy('percurso'); buy('expansao');
  run(programs.expansao);
  run(programs.percurso);
  assert.equal(campaign.completed, 4);
  buy('listas'); buy('dicionarios'); buy('funcoes'); buy('sementes');
  run('def cultivar(semente):\n    if canteiro_vazio():\n        plantar(semente)\n\nsementes = ["trigo", "trigo", "feijao", "feijao", "girassol", "girassol"]\nfor semente in sementes:\n    cultivar(semente)\n    mover()');
  run(programs.percurso);
  assert.equal(campaign.completed, 5);
  buy('sensor'); buy('cerca');
  run(programs.cerca);
  assert.equal(campaign.completed, 6);
  buy('quarentena'); buy('iscas');
  run(programs.quarentena);
  run(programs.iscas);
  assert.equal(campaign.completed, 7);
});
