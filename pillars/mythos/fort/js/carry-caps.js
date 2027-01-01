/* Joseph hand-carry caps (fort117): literal per-good maximum one person can carry by hand; 0 = cart-only, never by hand.
   A leaf module so the camp plan can obey the same caps without importing the whole hauling graph. */
export const HAND_CAP = Object.freeze({
  stone: 2, beams: 0, logs: 0, planks: 4, gold: 200,
  firewood: 6, iron: 2, food: 10, leaf: 10, bread: 10, grain: 10, flour: 10, barley: 10, eggs: 10, beans: 10, fruit: 10, honey: 5, meat: 10, cheese: 6, smoked: 6,
  tools: 2, cloth: 2, clothes: 2, barrels: 0, water: 2, blankets: 2,
});
export const handCap = (g) => (Object.prototype.hasOwnProperty.call(HAND_CAP, g) ? HAND_CAP[g] : 20);
export const needsCart = (left) => { for (const k in left) if (left[k] > .01 && left[k] > handCap(k)) return true; return false; };
