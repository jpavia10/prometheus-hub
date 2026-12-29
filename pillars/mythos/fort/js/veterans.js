/* Soldiers learn (Joseph, 23 Dec 2026: "there needs to be some sort of incentive"): whoever comes through a fight is better in the next one. A raider brought down counts a quarter, a fight on the road one. */
export const GRADES = ["", "Seasoned", "Veteran", "Champion"], BETTER = [1, 1.1, 1.22, 1.4], gradeOf = (xp = 0) => (xp >= 6 ? 3 : xp >= 3 ? 2 : xp >= 1 ? 1 : 0);
/* true when he goes up a grade: harder to bring down and harder hitting, and in better heart at once */
export function learn(m, n) { const g = gradeOf(m.xp); m.xp = (m.xp || 0) + n; const k = gradeOf(m.xp); if (k === g) return false; const b = BETTER[k] / BETTER[g]; m.max = Math.round(m.max * b * 10) / 10; m.hp = Math.min(m.max, m.hp * b); return true; }
/* "Veteran swordsman" */
export const titled = (m, name) => { const g = GRADES[gradeOf(m.xp)]; return g ? `${g} ${name[0].toLowerCase()}${name.slice(1)}` : name; };
/* clean promotion notice for both regular soldiers and named heroes (fixes "a seasoned lord joseph") */
export const rankNotice = (m, unit, personName = "", captainName = "") => { const g = GRADES[gradeOf(m.xp)]; if (!unit) return ""; if (unit.lord || unit.hero || unit.own) { const who = unit.lord ? "Lord Joseph" : m.u === "captain" && captainName ? captainName : unit.name; const r = (g || "Seasoned").toLowerCase(); return r === "seasoned" ? `${who} is now seasoned.` : `${who} is now a ${r}.`; } return `${personName || "One of your soldiers"} is now a ${titled(m, unit.name).toLowerCase()}.`; };
