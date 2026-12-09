import { BookOpen, LockKeyhole } from 'lucide-react';
import { memo } from 'react';
import { lessons } from '../../content/manual/pt-BR/lessons';
import { upgrades, type UpgradeId } from '../../content/upgrades/tree';

type Lesson = keyof typeof lessons;

export const Manual = memo(function Manual({ unlocked, selected, onSelect }: {
  unlocked: UpgradeId[]; selected: Lesson; onSelect: (lesson: Lesson) => void;
}) {
  const lesson = lessons[selected];

  return <section id="manual" className="panel bottom-panel" aria-labelledby="manual-title">
    <div className="section-heading"><div className="section-icon"><BookOpen size={18} /></div><div>
      <h2 id="manual-title">Manual de campo</h2>
      <p>Sintaxe, comandos e comportamento da fazenda.</p>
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
      {lesson.syntax && <pre><code>{lesson.syntax}</code></pre>}
    </div>
  </section>;
});
