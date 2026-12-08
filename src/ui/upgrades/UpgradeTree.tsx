import { Check, CornerDownRight, LockKeyhole, Repeat2, Sprout, Wheat } from 'lucide-react';
import { repetition } from '../../content/upgrades/tree';

export function UpgradeTree({ unlocked, credits, busy, onBuy }: {
  unlocked: boolean; credits: number; busy: boolean; onBuy: () => void;
}) {
  const available = credits >= repetition.price && !busy;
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
      <CornerDownRight className="tree-connector" size={16} aria-hidden="true" />
      <div className={`tree-node ${unlocked ? 'tree-passed' : 'tree-locked'}`}>
        <div className="node-symbol"><Repeat2 size={18} /></div>
        <div><strong>{repetition.name}</strong><span>Automatize com <code>while</code></span></div>
        {unlocked ? <span className="node-unlocked"><Check size={14} /> Liberado</span> : <button
          className="purchase" type="button" disabled={!available} onClick={onBuy}
          aria-label={`Comprar Repetição por ${repetition.price} créditos`}>
          {available ? <Wheat size={14} /> : <LockKeyhole size={13} />}{repetition.price} créditos
        </button>}
      </div>
    </div>
  </section>;
}
