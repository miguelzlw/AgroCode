import { BookOpen, Braces, Check, Compass, GitBranch, Grid2X2, List, LockKeyhole, Radar, Repeat2, Shield, ShieldCheck, Sprout, Sun, Target, TerminalSquare, Variable, Wheat, Zap } from 'lucide-react';
import { memo } from 'react';
import { progressionStage, stageTitles, upgrades, type Upgrade, type UpgradeId } from '../../content/upgrades/tree';
import { upgradeBlock } from '../../progression/purchase';
import type { Campaign } from '../../progression/campaign';

const icons = { repeticao: Repeat2, variaveis: Variable, decisoes: GitBranch, percurso: Compass, expansao: Grid2X2,
  listas: List, dicionarios: Braces, funcoes: TerminalSquare, sementes: Sun, motor: Zap, sensor: Radar, cerca: Shield, quarentena: ShieldCheck, iscas: Target };

const groups = stageTitles.map((title, index) => ({ title, stage: index + 1, nodes: upgrades.filter(({ stage }) => stage === index + 1) }));

export const UpgradeTree = memo(function UpgradeTree({ unlocked, credits, campaign, busy, onBuy, onRead }: {
  unlocked: UpgradeId[]; credits: number; campaign: Campaign; busy: boolean; onBuy: (upgrade: Upgrade) => void; onRead: (lesson: 'basics' | UpgradeId) => void;
}) {
  const current = progressionStage(unlocked);
  return <section id="evolucao" className="panel bottom-panel" aria-labelledby="tree-title">
    <div className="section-heading"><div className="section-icon"><Sprout size={19} /></div><div>
      <h2 id="tree-title">Árvore de evolução</h2>
      <p>Conclua missões e invista os créditos das colheitas.</p>
    </div></div>
    <ol className="tree-track">
      {groups.map(({ title, stage, nodes }) => <li className="tree-stage" key={stage} aria-current={current === stage ? 'step' : undefined}>
        <div className="stage-number">{stage}</div>
        <div className="stage-content">
          <h3>{title}</h3>
          <div className="stage-nodes">
            {stage === 1 && <div className="tree-node tree-passed">
              <div className="node-symbol"><Check size={17} /></div>
              <div><strong>Comandos básicos</strong><span>Mover, plantar e colher</span></div>
              <a className="tree-lesson" href="#manual" onClick={() => onRead('basics')} aria-label="Ler Comandos básicos no manual"><BookOpen size={15} /></a>
            </div>}
            {nodes.map((upgrade) => {
              const owned = unlocked.includes(upgrade.id);
              const blocked = upgradeBlock(upgrade, unlocked, credits, campaign);
              const available = !busy && blocked === null;
              const Icon = icons[upgrade.id];
              return <div className={`tree-node ${owned ? 'tree-passed' : 'tree-locked'}`} key={upgrade.id}>
                <div className="node-symbol"><Icon size={18} /></div>
                <div><strong>{upgrade.name}</strong><span>{upgrade.description}</span>{!owned && blocked && <span className="upgrade-requirement">{blocked}</span>}</div>
                {owned ? <a className="tree-lesson" href="#manual" onClick={() => onRead(upgrade.id)} aria-label={`Ler ${upgrade.name} no manual`} title="Abrir lição"><BookOpen size={15} /></a> : <button
                  className="purchase" type="button" disabled={!available} onClick={() => onBuy(upgrade)}
                  title={blocked ?? undefined}
                  aria-label={`Comprar ${upgrade.name} por ${upgrade.price} créditos`}>
                  {available ? <Wheat size={14} /> : <LockKeyhole size={13} />}{upgrade.price} créditos
                </button>}
              </div>;
            })}
          </div>
        </div>
      </li>)}
    </ol>
  </section>;
});
