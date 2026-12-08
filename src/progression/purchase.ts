import type { Upgrade, UpgradeId } from '../content/upgrades/tree';
import { expandFarm, type Farm } from '../game/simulation/farm';

export function canBuyUpgrade(upgrade: Upgrade, unlocked: UpgradeId[], credits: number) {
  return !unlocked.includes(upgrade.id) && credits >= upgrade.price
    && (!upgrade.requires || unlocked.includes(upgrade.requires));
}

export function buyUpgrade(upgrade: Upgrade, farm: Farm, unlocked: UpgradeId[]) {
  if (!canBuyUpgrade(upgrade, unlocked, farm.credits)) return null;
  const updated = upgrade.id === 'expansao' ? expandFarm(farm) : farm;
  return { farm: { ...updated, credits: updated.credits - upgrade.price }, unlocked: [...unlocked, upgrade.id] };
}
