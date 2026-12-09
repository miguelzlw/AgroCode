import { upgrades, type Upgrade, type UpgradeId } from '../content/upgrades/tree';
import { introducePerimeter, unlockBait } from '../game/defense/perimeter';
import { newSeedLab } from '../game/defense/seedLab';
import { expandFarm, type Farm } from '../game/simulation/farm';
import { missions } from '../content/campaign/missions';
import type { Campaign } from './campaign';

export function upgradeBlock(upgrade: Upgrade, unlocked: UpgradeId[], credits: number, campaign: Campaign) {
  if (unlocked.includes(upgrade.id)) return 'Já adquirido.';
  if (campaign.completed < upgrade.stage - 1) return `Conclua ${missions[upgrade.stage - 2].title}.`;
  if (upgrade.requires && !unlocked.includes(upgrade.requires)) {
    return `Requer ${upgrades.find(({ id }) => id === upgrade.requires)?.name ?? 'a melhoria anterior'}.`;
  }
  if (credits < upgrade.price) return `Faltam ${upgrade.price - credits} créditos.`;
  return null;
}

export function buyUpgrade(upgrade: Upgrade, farm: Farm, unlocked: UpgradeId[], campaign: Campaign) {
  if (upgradeBlock(upgrade, unlocked, farm.credits, campaign)) return null;
  let updated = farm;
  if (upgrade.id === 'expansao') updated = expandFarm(farm);
  if (upgrade.id === 'sensor' || upgrade.id === 'cerca') updated = introducePerimeter(farm, upgrade.id === 'cerca');
  if (upgrade.id === 'quarentena') updated = { ...farm, seedLab: newSeedLab() };
  if (upgrade.id === 'iscas') updated = unlockBait(farm);
  return { farm: { ...updated, credits: updated.credits - upgrade.price }, unlocked: [...unlocked, upgrade.id] };
}
