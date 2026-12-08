import { ArrowUpRight, BookOpen, Check, Copy, LockKeyhole } from 'lucide-react';
import { memo, useState } from 'react';
import { lessons } from '../../content/manual/pt-BR/lessons';
import { upgrades, type UpgradeId } from '../../content/upgrades/tree';

type Lesson = keyof typeof lessons;

export const Manual = memo(function Manual({ unlocked, busy, selected, onSelect, onUse }: {
  unlocked: UpgradeId[]; busy: boolean; selected: Lesson; onSelect: (lesson: Lesson) => void; onUse: (code: string) => void;
}) {
  const [copyState, setCopyState] = useState<{ lesson: Lesson; status: 'copied' | 'error' }>();
  const lesson = lessons[selected];
  const copied = copyState?.lesson === selected && copyState.status === 'copied';

  async function copy() {
    try {
      await navigator.clipboard.writeText(lesson.example);
      setCopyState({ lesson: selected, status: 'copied' });
    } catch {
      setCopyState({ lesson: selected, status: 'error' });
    }
  }

  return <section id="manual" className="panel bottom-panel" aria-labelledby="manual-title">
    <div className="section-heading"><div className="section-icon"><BookOpen size={18} /></div><div>
      <h2 id="manual-title">Manual de campo</h2>
      <p>Exemplos para experimentar no editor.</p>
    </div></div>
    <div className="lesson-tabs" aria-label="Lições do manual">
      <button type="button" aria-pressed={selected === 'basics'} onClick={() => onSelect('basics')}>{lessons.basics.tab}</button>
      {upgrades.map(({ id }) => <button key={id} type="button" aria-pressed={selected === id} disabled={!unlocked.includes(id)} onClick={() => onSelect(id)}>
        {!unlocked.includes(id) && <LockKeyhole size={12} />}{lessons[id].tab}
      </button>)}
    </div>
    <div className="lesson-body">
      <h3>{lesson.title}</h3>
      <p>{lesson.description}</p>
      {lesson.note && <p className="lesson-note">{lesson.note}</p>}
      <pre><code>{lesson.example}</code></pre>
      <div className="lesson-actions">
        <button type="button" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copiado' : 'Copiar'}</button>
        <button type="button" disabled={busy} onClick={() => onUse(lesson.example)}>Usar no editor <ArrowUpRight size={15} /></button>
      </div>
      {copyState?.lesson === selected && copyState.status === 'error' && <p role="status">Selecione o código acima para copiá-lo.</p>}
    </div>
  </section>;
});
