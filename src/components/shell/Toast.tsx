import { Fragment } from 'react';
import { useUi } from '../../store/ui.ts';

// The outer box is always there, so screen readers hear what arrives in it. The message itself exists only while there is one.
export function Toast() {
  const toast = useUi(s => s.toast);
  return <div role="status">{toast && <div id="toast"><Fragment key={toast.id}>
    <span>{toast.text}</span>{toast.actions.map(a => <button key={a.label} type="button" onClick={a.run}>{a.label}</button>)}
  </Fragment></div>}</div>;
}
