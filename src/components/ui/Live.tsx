import { useEffect, useReducer } from 'react';

// Text that changes every second, such as a running clock.
export function Live({ text }: { text: () => string }) {
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { const t = setInterval(again, 1000); return () => clearInterval(t); }, []);
  return text();
}
