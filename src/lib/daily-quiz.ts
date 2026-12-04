// Dnevni kviz: izbor vprašanj iz kvizov učne poti, razporejen po sklopih (fazah učne poti).
// Logika je ločena od prikaza, da jo pokrijejo testi.

export interface DailyItem {
  /** `${quizId}:${questionId}` – isti ključ kot v napredku in »Za ponovitev«. */
  key: string;
  /** Sklop = faza učne poti, npr. »C · Fizikalne veličine«. */
  sklop: string;
}

export interface Stat {
  /** Kolikokrat je bilo vprašanje v dnevnem kvizu. */
  seen: number;
  /** Ali je bil zadnji odgovor pravilen. */
  ok: boolean;
  /** Kdaj je bilo nazadnje odgovorjeno (ms). */
  at: number;
}

export interface Plan {
  /** Sklop, ki ima danes poudarek. */
  focus: string;
  keys: string[];
}

/** Števila za privzeti dnevni kviz s 30 vprašanji; pri krajšem kvizu se sorazmerno zmanjšajo. */
export const DAILY_SIZE = 30;
const FOCUS_SHARE = 1 / 3;
const WEAK_SHARE = 1 / 5;

/** Zaporedna številka dneva po lokalnem koledarju – isti dan da isti poudarek. */
export function dayNumber(date = new Date()) {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}
export function dayKey(date = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** Deterministično naključje (mulberry32): isti dan = isti kviz, tudi po osvežitvi strani. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffleWith<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Sklopi v vrstnem redu učne poti (vrstni red prvega pojava v zalogi). */
export function sklopOrder(pool: DailyItem[]) {
  return [...new Set(pool.map((i) => i.sklop))];
}

/**
 * Sestavi kviz:
 * 1. tretjina iz sklopa dneva (sklopi se vrtijo po dnevih),
 * 2. petina iz vprašanj, ki jih je uporabnik nazadnje zgrešil (iz katerega koli sklopa),
 * 3. ostalo enakomerno po vseh sklopih, najprej nevidena in najdlje nevidena vprašanja.
 * Na koncu so vprašanja urejena po sklopih – od osnov proti diagnostiki.
 */
export function planQuiz(pool: DailyItem[], stats: Record<string, Stat>, opts: { size?: number; seed: number; focus?: string }): Plan {
  const size = Math.min(opts.size ?? DAILY_SIZE, pool.length);
  const order = sklopOrder(pool);
  const rand = rng(opts.seed);
  const focus = opts.focus ?? order[((opts.seed % order.length) + order.length) % order.length];
  const chosen = new Set<string>();
  const take = (items: DailyItem[], n: number) => {
    for (const it of items) {
      if (n <= 0 || chosen.size >= size) break;
      if (chosen.has(it.key)) continue;
      chosen.add(it.key);
      n--;
    }
  };
  // najprej nevidena, nato najdlje nevidena; enaki izidi v naključnem vrstnem redu dneva
  const freshness = (items: DailyItem[]) =>
    shuffleWith(items, rand).sort((a, b) => (stats[a.key]?.at ?? 0) - (stats[b.key]?.at ?? 0));

  take(freshness(pool.filter((i) => i.sklop === focus)), Math.round(size * FOCUS_SHARE));
  const weak = pool.filter((i) => stats[i.key] && !stats[i.key].ok);
  take(freshness(weak), Math.round(size * WEAK_SHARE));

  // enakomerno po sklopih: po eno iz vsakega sklopa v krogu, dokler ni kviz poln
  const queues = order.map((s) => freshness(pool.filter((i) => i.sklop === s && !chosen.has(i.key))));
  while (chosen.size < size && queues.some((q) => q.length)) {
    for (const q of queues) {
      const next = q.shift();
      if (next && chosen.size < size) chosen.add(next.key);
    }
  }

  const rank = new Map(order.map((s, i) => [s, i]));
  const bySklop = new Map(pool.map((i) => [i.key, rank.get(i.sklop) ?? 0]));
  const keys = shuffleWith([...chosen], rand).sort((a, b) => (bySklop.get(a) ?? 0) - (bySklop.get(b) ?? 0));
  return { focus, keys };
}

/** Zaporedni dnevi z opravljenim dnevnim kvizom, ki se končajo danes ali včeraj. */
export function streak(days: string[], today = new Date()) {
  const set = new Set(days);
  const d = new Date(today);
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
