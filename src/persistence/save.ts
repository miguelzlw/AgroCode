import { newFarm, type Farm, type Plot } from '../game/simulation/farm';
import { firstProgram } from '../content/manual/pt-BR/lessons';
import { upgrades, type UpgradeId } from '../content/upgrades/tree';
import { introducePerimeter, restorePerimeter, unlockBait } from '../game/defense/perimeter';
import { newSeedLab, restoreSeedLab } from '../game/defense/seedLab';

type Save = { farm: Farm; unlocked: UpgradeId[]; code: string };
const key = 'horta-de-sinal.v1';

function readPlot(raw: unknown, tick: number, size: Farm['size']): Plot | null | undefined {
  if (raw === null) return null;
  if (typeof raw === 'number' && Number.isSafeInteger(raw) && raw <= tick) return { crop: 'trigo', plantedAt: raw };
  if (!raw || typeof raw !== 'object') return undefined;
  const { crop, plantedAt, companion, compromised } = raw as Partial<Plot>;
  if ((crop === 'trigo' || (size === 4 && crop === 'feijao')) && typeof plantedAt === 'number'
    && Number.isSafeInteger(plantedAt) && plantedAt <= tick) {
    return { crop, plantedAt, ...(crop === 'feijao' && companion === true ? { companion: true } : {}),
      ...(compromised === true ? { compromised: true } : {}) };
  }
}

function readFarm(raw: unknown): Farm | null {
  if (!raw || typeof raw !== 'object') return null;
  const { size = 2, position, tick, credits, harvested, plots: entries, perimeter: storedPerimeter, seedLab: storedSeedLab } = raw as Farm;
  if ((size !== 2 && size !== 4) || !Array.isArray(entries) || entries.length !== size * size
    || ![position, tick, credits, harvested].every((value) => Number.isSafeInteger(value) && value >= 0)
    || position >= entries.length) return null;
  const plots = entries.map((plot) => readPlot(plot, tick, size));
  if (!plots.every((plot) => plot !== undefined)) return null;
  const perimeter = restorePerimeter(storedPerimeter, tick);
  const seedLab = restoreSeedLab(storedSeedLab);
  return { size, position, tick, credits, harvested, plots, ...(perimeter ? { perimeter } : {}), ...(seedLab ? { seedLab } : {}) };
}

export function loadSave(): Save {
  try {
    const save = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (save && typeof save.code === 'string') {
      const farm = readFarm(save.farm);
      if (farm) {
        const entries: unknown[] = Array.isArray(save.unlocked) ? save.unlocked : save.unlocked === true ? ['repeticao'] : [];
        const unlocked: UpgradeId[] = [];
        for (const upgrade of upgrades) {
          if (entries.includes(upgrade.id) && (!upgrade.requires || unlocked.includes(upgrade.requires))) unlocked.push(upgrade.id);
        }
        const restored = unlocked.includes('sensor') ? introducePerimeter(farm, unlocked.includes('cerca')) : farm;
        if (unlocked.includes('quarentena') && !restored.seedLab) restored.seedLab = newSeedLab();
        return { farm: unlocked.includes('iscas') ? unlockBait(restored) : restored, code: save.code, unlocked };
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
