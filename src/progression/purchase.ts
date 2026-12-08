import type { Upgrade, UpgradeId } from '../content/upgrades/tree';
import { introducePerimeter, unlockBait } from '../game/defense/perimeter';
import { newSeedLab } from '../game/defense/seedLab';
import { expandFarm, type Farm } from '../game/simulation/farm';

export function canBuyUpgrade(upgrade: Upgrade, unlocked: UpgradeId[], credits: number) {
  return !unlocked.includes(upgrade.id) && credits >= upgrade.price
    && (!upgrade.requires || unlocked.includes(upgrade.requires));
}

export function buyUpgrade(upgrade: Upgrade, farm: Farm, unlocked: UpgradeId[]) {
  if (!canBuyUpgrade(upgrade, unlocked, farm.credits)) return null;
  let updated = farm;
  if (upgrade.id === 'expansao') updated = expandFarm(farm);
  if (upgrade.id === 'sensor' || upgrade.id === 'cerca') updated = introducePerimeter(farm, upgrade.id === 'cerca');
  if (upgrade.id === 'quarentena') updated = { ...farm, seedLab: newSeedLab() };
  if (upgrade.id === 'iscas') updated = unlockBait(farm);
  return { farm: { ...updated, credits: updated.credits - upgrade.price }, unlocked: [...unlocked, upgrade.id] };
}
