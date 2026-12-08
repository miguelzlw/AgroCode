import { Braces, Check, Compass, CornerDownRight, GitBranch, Grid2X2, List, LockKeyhole, Radar, Repeat2, Shield, ShieldCheck, Sprout, Target, TerminalSquare, Variable, Wheat, Zap } from 'lucide-react';
import { memo } from 'react';
import { upgrades, type Upgrade, type UpgradeId } from '../../content/upgrades/tree';
import { canBuyUpgrade } from '../../progression/purchase';

const icons = { repeticao: Repeat2, variaveis: Variable, decisoes: GitBranch, percurso: Compass, expansao: Grid2X2,
  listas: List, dicionarios: Braces, funcoes: TerminalSquare, motor: Zap, sensor: Radar, cerca: Shield, quarentena: ShieldCheck, iscas: Target };

export const UpgradeTree = memo(function UpgradeTree({ unlocked, credits, busy, onBuy }: {
  unlocked: UpgradeId[]; credits: number; busy: boolean; onBuy: (upgrade: Upgrade) => void;
}) {
  return <section id="evolucao" className="panel bottom-panel" aria-labelledby="tree-title">
    <div className="section-heading"><div className="section-icon"><Sprout size={19} /></div><div>
      <h2 id="tree-title">Árvore de evolução</h2>
      <p>Troque créditos por novos comandos.</p>
    </div></div>
    <div className="tree-track">
      <div className="tree-node tree-passed">
        <div className="node-symbol"><Check size={17} /></div>
        <div><strong>Comandos básicos</strong><span>Mover, plantar e colher</span></div>
      </div>
      {upgrades.map((upgrade) => {
        const owned = unlocked.includes(upgrade.id);
        const available = !busy && canBuyUpgrade(upgrade, unlocked, credits);
        const prerequisite = upgrades.find(({ id }) => id === upgrade.requires);
        const Icon = icons[upgrade.id];
        return <div className="tree-entry" key={upgrade.id}>
          <CornerDownRight className="tree-connector" size={16} aria-hidden="true" />
          <div className={`tree-node ${owned ? 'tree-passed' : 'tree-locked'}`}>
            <div className="node-symbol"><Icon size={18} /></div>
            <div><strong>{upgrade.name}</strong><span>{upgrade.description}</span></div>
            {owned ? <span className="node-unlocked"><Check size={14} /> Liberado</span> : <button
              className="purchase" type="button" disabled={!available} onClick={() => onBuy(upgrade)}
              title={prerequisite && !unlocked.includes(prerequisite.id) ? `Requer ${prerequisite.name}` : undefined}
              aria-label={`Comprar ${upgrade.name} por ${upgrade.price} créditos`}>
              {available ? <Wheat size={14} /> : <LockKeyhole size={13} />}{upgrade.price} créditos
            </button>}
          </div>
        </div>;
      })}
    </div>
  </section>;
});
