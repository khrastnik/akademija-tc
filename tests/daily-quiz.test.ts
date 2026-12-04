import { describe, expect, it } from 'vitest';
import { planQuiz, sklopOrder, streak, dayKey, type DailyItem, type Stat } from '../src/lib/daily-quiz';
import { loadQuizzes, loadModules } from '../src/lib/content.js';

// zaloga kot na strani /kviz/: vsa vprašanja učne poti, sklop = faza modula
const modules = new Map(loadModules().map((m: any) => [m.id, m]));
const pool: DailyItem[] = loadQuizzes()
  .map((qz: any) => ({ qz, mod: modules.get(qz.lesson.split('-')[0]) as any }))
  .filter((x: any) => x.mod)
  .sort((a: any, b: any) => a.mod.number - b.mod.number || a.qz.lesson.localeCompare(b.qz.lesson))
  .flatMap(({ qz, mod }: any) => qz.questions.map((q: any) => ({ key: `${qz.id}:${q.id}`, sklop: mod.phase })));

describe('dnevni kviz', () => {
  it('ima dovolj vprašanj iz več sklopov', () => {
    expect(pool.length).toBeGreaterThanOrEqual(60);
    expect(sklopOrder(pool).length).toBeGreaterThanOrEqual(5);
  });

  it('sestavi 30 različnih vprašanj, urejenih po sklopih učne poti', () => {
    const { keys } = planQuiz(pool, {}, { seed: 20000 });
    expect(keys).toHaveLength(30);
    expect(new Set(keys).size).toBe(30);
    const order = sklopOrder(pool);
    const rank = keys.map((k) => order.indexOf(pool.find((p) => p.key === k)!.sklop));
    expect(rank).toEqual([...rank].sort((a, b) => a - b));
  });

  it('da poudarek sklopu dneva in pokrije vse sklope', () => {
    const order = sklopOrder(pool);
    for (const focus of order) {
      const { keys } = planQuiz(pool, {}, { seed: 7, focus });
      const inFocus = keys.filter((k) => pool.find((p) => p.key === k)!.sklop === focus).length;
      const available = pool.filter((p) => p.sklop === focus).length;
      expect(inFocus).toBeGreaterThanOrEqual(Math.min(10, available));
      expect(new Set(keys.map((k) => pool.find((p) => p.key === k)!.sklop)).size).toBe(order.length);
    }
  });

  it('isti dan da isti kviz, drug dan drugačnega', () => {
    expect(planQuiz(pool, {}, { seed: 123 }).keys).toEqual(planQuiz(pool, {}, { seed: 123 }).keys);
    expect(planQuiz(pool, {}, { seed: 123 }).keys).not.toEqual(planQuiz(pool, {}, { seed: 124 }).keys);
  });

  it('vrne zgrešena vprašanja in najprej ponudi tista, ki jih še nisi videl', () => {
    const stats: Record<string, Stat> = {};
    const wrong = pool.slice(-5).map((p) => p.key);
    for (const k of wrong) stats[k] = { seen: 1, ok: false, at: 1000 };
    const first = planQuiz(pool, stats, { seed: 9 });
    for (const k of wrong) expect(first.keys).toContain(k);
    // vprašanja iz prvega kviza so videna in pravilna – drugi kviz naj jih ponovi čim manj
    for (const k of first.keys) stats[k] = { seen: 1, ok: true, at: Date.now() };
    const second = planQuiz(pool, stats, { seed: 10 });
    // zunaj sklopa dneva (ta ima lahko premalo vprašanj za poudarek) se ne ponovi nobeno, dokler je še kaj nevidenega
    const repeated = second.keys.filter((k) => first.keys.includes(k) && pool.find((p) => p.key === k)!.sklop !== second.focus).length;
    expect(repeated).toBeLessThanOrEqual(Math.max(0, 60 - pool.length));
  });

  it('šteje zaporedne dneve', () => {
    const d = (n: number) => {
      const x = new Date(2026, 11, 10);
      x.setDate(x.getDate() - n);
      return dayKey(x);
    };
    const today = new Date(2026, 11, 10);
    expect(streak([d(0), d(1), d(2), d(4)], today)).toBe(3);
    expect(streak([d(1), d(2)], today)).toBe(2);
    expect(streak([d(2)], today)).toBe(0);
  });
});
