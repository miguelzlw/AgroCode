import type { Crop } from '../simulation/farm';

// Fingerprints of the fictional payload agrocode:v1:<crop>:<integro|alterado>.
const fingerprints: Record<Crop, readonly [string, string]> = {
  trigo: ['915bdb1a1c0545c63bf62b7126a8bbac8c2b112642c0b239105f23b0e10cc35d', 'ff5c7a24d2fd905b733550b20b260720696d74543bf63fedf0151660f7b80f7c'],
  feijao: ['64951e9bec35537eec294b96e248f6420d9c29443ef9c63bbfdf4581dde6e1c6', 'f1397be5db1515e9c4f38ec2ca14dd8dc524efdfb7a6a52626105256a5046bf0'],
  girassol: ['f7ba70886b53aa60828c2d282fdb933e4addcde1bad362cd2c411c310e634666', '53796958db8be8ebf5112abc86cfc25bbf547a8de1cba19aaa0d771fd416876d'],
};

export type SeedLab = { lot: number; quarantined: number; isolated: number };
export const newSeedLab = (): SeedLab => ({ lot: 1, quarantined: 0, isolated: 0 });
export const isSeedCompromised = (lab: SeedLab) => lab.lot % 4 === 1;

export function inspectSeed(lab: SeedLab, crop: Crop) {
  const clean = !isSeedCompromised(lab);
  const [expected, altered] = fingerprints[crop];
  return { lote: lab.lot, semente: crop, integra: clean, hash_esperado: expected, hash_encontrado: clean ? expected : altered };
}

export function restoreSeedLab(raw: unknown): SeedLab | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const value = raw as SeedLab;
  if (Number.isSafeInteger(value.lot) && value.lot > 0
    && Number.isSafeInteger(value.quarantined) && value.quarantined >= 0
    && Number.isSafeInteger(value.isolated) && value.isolated >= 0) {
    return { lot: value.lot, quarantined: value.quarantined, isolated: value.isolated };
  }
}
