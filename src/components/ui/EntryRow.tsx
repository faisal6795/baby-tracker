import { clock, describe } from '../../lib/format.ts';
import type { Entry } from '../../lib/types.ts';
import { edit } from '../../store/actions.ts';
import { isNew } from '../../store/seen.ts';

const TONED = ['feed', 'pump', 'sleep', 'diaper', 'vitd'];

// One entry in a list. A tap opens it.
export function EntryRow({ entry: e }: { entry: Entry }) {
  const [title, detail] = describe(e), fresh = isNew(e.id);
  return <button className={`item ${TONED.includes(e.type) ? e.type : 'plain'}${fresh ? ' new' : ''}`} onClick={() => edit(e.id)}>
    <time>{clock(e.start)}</time><i className="dot" />
    {e.type === 'note' ? <span className="words">{e.note}</span>
      : <span><b>{title}</b>{detail && <small>{detail}</small>}{e.note && <small>{`“${e.note}”`}</small>}</span>}
    <span className="who">{e.by}</span>
  </button>;
}
