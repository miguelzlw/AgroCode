import { newFarm, type Farm } from '../game/simulation/farm';
import { firstProgram } from '../content/manual/pt-BR/lessons';
import { upgrades, type UpgradeId } from '../content/upgrades/tree';

type Save = { farm: Farm; unlocked: UpgradeId[]; code: string };
const key = 'horta-de-sinal.v1';

export function loadSave(): Save {
  try {
    const save = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (save && typeof save.code === 'string') {
      const farm = save.farm as Farm | undefined;
      if (farm && Array.isArray(farm.plots) && farm.plots.length === 4
        && farm.plots.every((plot) => plot === null || (Number.isSafeInteger(plot) && plot <= farm.tick))
        && [farm.position, farm.tick, farm.credits, farm.harvested].every((value) => Number.isSafeInteger(value) && value >= 0)
        && farm.position < 4) {
        const entries: unknown[] = Array.isArray(save.unlocked) ? save.unlocked : save.unlocked === true ? ['repeticao'] : [];
        const unlocked: UpgradeId[] = [];
        for (const upgrade of upgrades) {
          if (entries.includes(upgrade.id) && (!upgrade.requires || unlocked.includes(upgrade.requires))) unlocked.push(upgrade.id);
        }
        return { farm, code: save.code, unlocked };
      }
    }
  } catch {
    // The game is also playable when browser storage is unavailable.
  }
  return { farm: newFarm(), unlocked: [], code: firstProgram };
}

export function writeSave(save: Save) {
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {
    // Preserve the current in-memory session when storage is unavailable.
  }
}
