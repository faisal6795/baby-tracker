import type { Moment, Words } from '../../lib/cheer.ts';
import { CheerArt } from './CheerArt.tsx';

// The kind words in their popup. A tap anywhere closes it, so the button needs no job of its own.
export function CheerCard({ words, moment }: { words: Words; moment: Moment }) {
  return <><CheerArt id={words.id} /><h2 id="cheer-title">{words.title(moment)}</h2><p>{words.text(moment)}</p>
    {/* showModal() looks for this attribute; React's autoFocus does not write it. */}
    <button className="btn" ref={b => { b?.setAttribute('autofocus', ''); }}>Thank you</button></>;
}
