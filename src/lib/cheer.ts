// Kind words for both parents. Each has its own drawing in components/shell/CheerArt.tsx.
export interface Moment { name: string; night: boolean; feeds: number }
export type CheerId = 'heart' | 'moon' | 'sun' | 'milk' | 'bears' | 'flower' | 'cup';
export interface Words { id: CheerId; fits?: (c: Moment) => boolean; title: (c: Moment) => string; text: (c: Moment) => string }

// `fits` keeps a message to the moments when it is true.
export const WORDS: Words[] = [
  { id: 'heart', title: () => 'You are doing so well', text: c => `Nobody gets every day right. You are exactly who ${c.name} needs.` },
  { id: 'moon', fits: c => c.night, title: () => 'Awake again? That is love', text: c => `These nights are long, and they will pass. ${c.name} is lucky to have you.` },
  { id: 'sun', fits: c => !c.night, title: c => `You are ${c.name}’s sunshine`, text: () => 'Yours is the voice that makes everything all right.' },
  { id: 'milk', fits: c => c.feeds >= 6, title: c => `${c.feeds} feeds in 24 hours`, text: () => 'That is a lot of love for one day. You are a superhero.' },
  { id: 'bears', title: () => 'The best place in the world', text: c => `It is right next to you. Just ask ${c.name}.` },
  { id: 'flower', title: () => 'Small steps count', text: () => 'Some days are only about getting through. You did, and that is enough.' },
  { id: 'cup', title: () => 'This one is for you', text: () => 'Have some water and sit down for five minutes. You deserve looking after too.' },
];
// Every 3rd time. More than 3 when the last one had to wait because someone was already tapping.
export const isTime = (times: number) => times >= 3;
export function pick(c: Moment, lastId: string | undefined, luck: number) {
  const fit = WORDS.filter(w => w.id !== lastId && (!w.fits || w.fits(c)));
  return fit[Math.floor(luck * fit.length)];
}
