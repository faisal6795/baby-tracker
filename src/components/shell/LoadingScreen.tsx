// Shown at once, before any code or entries have arrived. Reveal turns it into Home.
import type { CSSProperties } from 'react';

// The sky the baby was under last time, set before anything is drawn.
const LAST_SKY = "if (localStorage.getItem('sky') === 'awake') document.getElementById('load').classList.remove('asleep');";

export function LoadingScreen() {
  return <>
<div id="load" suppressHydrationWarning className="asleep" role="status" aria-label="Loading" data-glass-skip="">
<svg className="stars" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><path d="M62 141q1.6 7.4 9 9q-7.4 1.6-9 9q-1.6-7.4-9-9q7.4-1.6 9-9ZM322 664q1.4 6.6 8 8q-6.6 1.4-8 8q-1.4-6.6-8-8q6.6-1.4 8-8ZM298.2 96a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0ZM28.5 300a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0-3.0 0ZM350 236a2 2 0 1 0 4 0a2 2 0 1 0-4 0ZM94 742a2 2 0 1 0 4 0a2 2 0 1 0-4 0ZM212.5 60a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0-3.0 0ZM176.5 790a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0-3.0 0Z"/></svg>
<svg className="stars late" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><path d="M330 158q1.1 4.9 6 6q-4.9 1.1-6 6q-1.1-4.9-6-6q4.9-1.1 6-6ZM52 634q1.1 4.9 6 6q-4.9 1.1-6 6q-1.1-4.9-6-6q4.9-1.1 6-6ZM128 84a2 2 0 1 0 4 0a2 2 0 1 0-4 0ZM364.5 404a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0-3.0 0ZM22 470a2 2 0 1 0 4 0a2 2 0 1 0-4 0ZM250.2 732a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0ZM356.5 776a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0-3.0 0ZM32.5 64a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0-3.0 0Z"/></svg>
<svg className="clouds" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><path transform="translate(20 120) scale(1)" d="M22 44a20 20 0 0 1-2-40A30 30 0 0 1 76-8a24 24 0 0 1 34 14 19 19 0 0 1-2 38Z"/><path transform="translate(268 186) scale(0.7)" d="M22 44a20 20 0 0 1-2-40A30 30 0 0 1 76-8a24 24 0 0 1 34 14 19 19 0 0 1-2 38Z"/><path transform="translate(230 690) scale(1.1)" d="M22 44a20 20 0 0 1-2-40A30 30 0 0 1 76-8a24 24 0 0 1 34 14 19 19 0 0 1-2 38Z"/><path transform="translate(14 636) scale(0.6)" d="M22 44a20 20 0 0 1-2-40A30 30 0 0 1 76-8a24 24 0 0 1 34 14 19 19 0 0 1-2 38Z"/></svg>
<div className="flower">{Array.from({ length: 24 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}
<svg className="sleeper" viewBox="10 13 80 80"><g fill="#f6d3b5"><circle cx="19" cy="54" r="7.500"/><circle cx="81" cy="54" r="7.500"/></g><circle cx="50" cy="53" r="32" fill="#fbe3cb"/><g fill="#ff9dbf"><circle cx="31.500" cy="64" r="4.800"/><circle cx="68.500" cy="64" r="4.800"/></g><g fill="none" stroke="#12303f" strokeWidth="3.600" strokeLinecap="round"><path d="M50 22c-7 1-8 11 0 11 6 0 6-8 1-8M44.500 67q5.500 4.500 11 0"/><path className="shut" d="M30.500 53q6.500 6.500 13 0M56.500 53q6.500 6.500 13 0"/></g><g className="awake" fill="#12303f"><circle cx="37" cy="54" r="3"/><circle cx="63" cy="54" r="3"/></g></svg></div>
<p>Baby Tracker</p><small>Still loading. The internet looks slow.</small>
</div>
<script dangerouslySetInnerHTML={{ __html: LAST_SKY }} />
  </>;
}
