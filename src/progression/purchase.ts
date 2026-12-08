import type { Upgrade, UpgradeId } from '../content/upgrades/tree';
import { introducePerimeter } from '../game/defense/perimeter';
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
  return { farm: { ...updated, credits: updated.credits - upgrade.price }, unlocked: [...unlocked, upgrade.id] };
}
