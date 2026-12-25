import { Fragment } from 'react';
import { useUi } from '../../store/ui.ts';

export function Toast() {
  const toast = useUi(s => s.toast);
  return <div id="toast"><div role="status">{toast && <Fragment key={toast.id}>
    <span>{toast.text}</span>{toast.actions.map(a => <button key={a.label} type="button" onClick={a.run}>{a.label}</button>)}
  </Fragment>}</div></div>;
}
