import { Check, ClipboardList, Lightbulb, Trophy } from 'lucide-react';
import { useState } from 'react';
import { bonusTitles, missions } from '../../content/campaign/missions';
import type { Campaign } from '../../progression/campaign';
import type { FarmSlot } from '../../persistence/save';

export function MissionPanel({ campaign, stage, firstFlight, slot, busy, onSwitch }: {
  campaign: Campaign; stage: number; firstFlight: boolean; slot: FarmSlot; busy: boolean; onSwitch: () => void;
}) {
  const [revealed, setRevealed] = useState(0);
  const [prediction, setPrediction] = useState<number>();
  const mission = missions[campaign.completed];

  return <section id="missoes" className="panel mission-panel" aria-labelledby="mission-title">
    <div className="section-heading mission-heading">
      <div className="section-icon"><ClipboardList size={18} /></div>
      <div><h2 id="mission-title">{mission ? `Missão ${campaign.completed + 1} de ${missions.length} · ${mission.title}` : 'Campanha concluída'}</h2>
        <p>{mission?.objective ?? 'Volte à fazenda para experimentar suas próprias rotinas e concluir os desafios bônus.'}</p></div>
      <button className="campaign-switch" type="button" disabled={busy} onClick={onSwitch}>
        {slot === 'original' ? 'Abrir campanha extra' : 'Voltar à fazenda original'}
      </button>
    </div>
    {mission && <ul className="mission-checks">
      {mission.criteria.map(({ metric, target, label }) => {
        const count = Math.min(campaign.counts[metric] ?? 0, target);
        return <li key={metric} className={count === target ? 'met' : undefined}>
          {count === target && <Check size={13} />}<span>{label}</span><strong>{count}/{target}</strong>
        </li>;
      })}
    </ul>}
    {mission && stage <= campaign.completed && <p className="mission-next"><a href="#evolucao">Abra a árvore</a> para liberar os comandos desta missão.</p>}
    {firstFlight && <div className="mission-predict">
      <p>Antes de testar o movimento, preveja em qual canteiro o drone chega após uma chamada a <code>mover()</code>.</p>
      <div>{[1, 2, 4].map((answer) => <button type="button" key={answer} onClick={() => setPrediction(answer)} aria-pressed={prediction === answer}>
        Canteiro {String(answer).padStart(2, '0')}
      </button>)}</div>
      {prediction !== undefined && <p role="status">{prediction === 2 ? 'Acertou. Use Passo para acompanhar o movimento quando você incluir esse comando.' : 'Acompanhe os números na rota. O drone começa no canteiro 01 e avança uma posição.'}</p>}
    </div>}
    {mission && <div className="mission-hints">
      {revealed < mission.hints.length && <button type="button" onClick={() => setRevealed(revealed + 1)}>
        <Lightbulb size={14} />{revealed ? 'Mostrar outra pista' : 'Mostrar uma pista'}
      </button>}
      {revealed > 0 && <ol>{mission.hints.slice(0, revealed).map((hint) => <li key={hint}>{hint}</li>)}</ol>}
    </div>}
    {stage >= 4 && <details className="mission-bonuses">
      <summary><Trophy size={14} /> Desafios bônus · {campaign.bonuses.length}/2</summary>
      <ul>
        <li>{campaign.bonuses.includes('volta') && <Check size={13} />} <strong>{bonusTitles.volta}</strong> · Visite os 16 canteiros com for, em 16 movimentos, e volte ao início.</li>
        <li>{campaign.bonuses.includes('protecao') && <Check size={13} />} <strong>{bonusTitles.protecao}</strong> · Registre três bloqueios ou capturas numa execução sem deixar ameaças passarem.</li>
      </ul>
    </details>}
  </section>;
}
