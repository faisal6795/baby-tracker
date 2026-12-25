// The glass cannot see that the page behind it or its colours changed: this tells all of it, and once more after things settle.
let later: ReturnType<typeof setTimeout>;
const look = () => document.querySelectorAll('[data-glass-host]').forEach(n => n.dispatchEvent(new Event('glass-measure')));
export function lookAgain() { look(); clearTimeout(later); later = setTimeout(look, 160); }
