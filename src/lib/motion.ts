// Short animations, off when the phone asks for less motion.
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const move = (el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, ms: number, o: KeyframeAnimationOptions = {}) =>
  (calm() ? null : el.animate(frames, { duration: ms, easing: 'cubic-bezier(.2, .8, .3, 1)', ...o }));
// For a button whose colour changes at once. It still gives under the finger.
export const AT_ONCE = { transitionProperty: 'transform' };
