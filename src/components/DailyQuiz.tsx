import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { QuizOption, QuizQuestion, TermLite } from './Quiz';
import { load as loadProgress, recordAnswer } from '../lib/progress';
import { DAILY_SIZE, dayKey, dayNumber, planQuiz, rng, shuffleWith, sklopOrder, streak, type Stat } from '../lib/daily-quiz';
import './quiz.css';
import './daily-quiz.css';

export interface PoolItem {
  key: string;
  sklop: string;
  /** npr. »4 · Tlak« */
  module: string;
  q: QuizQuestion;
}
interface Props {
  pool: PoolItem[];
  terms: Record<string, TermLite>;
  lessonBase: string;
}

type Kind = 'daily' | 'quick' | 'sklop' | 'wrong';
type Run = { kind: Kind; title: string; keys: string[]; focus?: string };
type Saved = { stats: Record<string, Stat>; history: { day: string; ok: number; n: number; kind: Kind }[] };

const KEY = 'akademija-tc:dnevni-kviz';
const EMPTY: Saved = { stats: {}, history: [] };
function loadSaved(): Saved {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return EMPTY;
  }
}
function store(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* brez shranjevanja – kviz deluje, napredek se ne zapomni */
  }
}
const linkFor = (base: string, lessonLink: string) => {
  if (lessonLink.startsWith('#') || lessonLink.startsWith('/')) return lessonLink;
  const [lesson, anchor] = lessonLink.split('#');
  return `${base}${lesson}/${anchor ? `#${anchor}` : ''}`;
};
const pct = (ok: number, n: number) => (n ? Math.round((100 * ok) / n) : 0);
const vprasanj = (n: number) => (n % 100 === 1 ? 'vprašanje' : n % 100 === 2 ? 'vprašanji' : n % 100 === 3 || n % 100 === 4 ? 'vprašanja' : 'vprašanj');
const short = (sklop: string) => sklop.replace(/^[A-Z0-9 in]+ · /, '');

export default function DailyQuiz({ pool, terms, lessonBase }: Props) {
  const [saved, setSaved] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState<Run | null>(null);
  const [idx, setIdx] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const byKey = useMemo(() => new Map(pool.map((p) => [p.key, p])), [pool]);
  const sklopi = useMemo(() => sklopOrder(pool), [pool]);
  const today = dayKey();
  const seed = dayNumber();

  useEffect(() => {
    setSaved(loadSaved());
    setReady(true);
  }, []);

  const scrollTop = () => top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  function begin(r: Run) {
    setRun(r);
    setIdx(0);
    setPicks({});
    setDone(false);
    scrollTop();
  }
  const daily = (again = false) => {
    const plan = planQuiz(pool, saved.stats, { seed: again ? Math.floor(Math.random() * 1e9) : seed, focus: again ? undefined : sklopi[seed % sklopi.length] });
    begin({ kind: 'daily', title: again ? 'Dodatni krog' : 'Dnevni kviz', keys: plan.keys, focus: plan.focus });
  };
  const quick = () => {
    const plan = planQuiz(pool, saved.stats, { size: 10, seed: Math.floor(Math.random() * 1e9) });
    begin({ kind: 'quick', title: 'Hitri kviz', keys: plan.keys });
  };
  const bySklop = (s: string) => {
    const r = rng(Math.floor(Math.random() * 1e9));
    const keys = shuffleWith(pool.filter((p) => p.sklop === s), r)
      .sort((a, b) => (saved.stats[a.key]?.at ?? 0) - (saved.stats[b.key]?.at ?? 0))
      .slice(0, DAILY_SIZE)
      .map((p) => p.key);
    begin({ kind: 'sklop', title: short(s), keys });
  };
  const weakKeys = pool.filter((p) => saved.stats[p.key] && !saved.stats[p.key].ok).map((p) => p.key);
  const wrongAgain = (keys: string[]) => begin({ kind: 'wrong', title: 'Ponovi zgrešene', keys: shuffleWith(keys, rng(Math.floor(Math.random() * 1e9))) });

  function pick(item: PoolItem, o: QuizOption) {
    if (picks[item.key]) return;
    setPicks((p) => ({ ...p, [item.key]: o.id }));
    const ok = !!o.correct;
    const next: Saved = { ...saved, stats: { ...saved.stats, [item.key]: { seen: (saved.stats[item.key]?.seen ?? 0) + 1, ok, at: Date.now() } } };
    store(next);
    setSaved(next);
    // povezava z »Za ponovitev«: napaka gre v ponavljanje 1/3/7 dni, pravilen odgovor premakne že čakajoče vprašanje naprej
    recordAnswer(item.key, ok, item.key in loadProgress().review);
  }
  function finish() {
    if (!run) return;
    const ok = run.keys.filter((k) => byKey.get(k)?.q.options.find((o) => o.id === picks[k])?.correct).length;
    const next: Saved = { ...saved, history: [{ day: today, ok, n: run.keys.length, kind: run.kind }, ...saved.history].slice(0, 120) };
    store(next);
    setSaved(next);
    setDone(true);
    scrollTop();
  }
  function nextQ() {
    if (!run) return;
    if (idx + 1 >= run.keys.length) finish();
    else {
      setIdx(idx + 1);
      scrollTop();
    }
  }

  // tipkovnica: 1–4 izbere odgovor, preslednica gre naprej (in ne klikne gumba v fokusu ali ne premakne strani)
  useEffect(() => {
    if (!run || done) return;
    const item = byKey.get(run.keys[idx]);
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)) return;
      const opts = optionsFor(item);
      const n = Number(e.key);
      if (n >= 1 && n <= opts.length && !picks[item.key]) {
        e.preventDefault();
        pick(item, opts[n - 1]);
      } else if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        if (picks[item.key]) nextQ();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const optionsFor = (item: PoolItem) =>
    item.q.type === 'truefalse' ? item.q.options : shuffleWith(item.q.options, rng(seed * 31 + item.key.length * 7 + item.key.charCodeAt(item.key.length - 1)));

  if (!ready) return <p class="muted">Nalagam …</p>;

  // ---------- rezultat ----------
  if (run && done) {
    const items = run.keys.map((k) => byKey.get(k)!).filter(Boolean);
    const isOk = (it: PoolItem) => !!it.q.options.find((o) => o.id === picks[it.key])?.correct;
    const ok = items.filter(isOk).length;
    const wrong = items.filter((it) => picks[it.key] && !isOk(it));
    const rows = sklopi
      .map((s) => {
        const its = items.filter((it) => it.sklop === s);
        return { s, n: its.length, ok: its.filter(isOk).length };
      })
      .filter((r) => r.n);
    const days = streak(saved.history.map((h) => h.day));
    return (
      <div class="dq" ref={top}>
        <div class="panel dq-result">
          <p class="eyebrow">{run.title} · rezultat</p>
          <p class="dq-big">
            {ok} / {items.length} <span>{pct(ok, items.length)} %</span>
          </p>
          <p class="muted">
            {pct(ok, items.length) >= 80 ? 'Odlično – znanje drži.' : pct(ok, items.length) >= 60 ? 'Solidno. Zgrešena vprašanja preberi še enkrat v lekciji.' : 'Danes je bilo težko. Preberi lekcije pri zgrešenih vprašanjih in jutri poskusi znova.'}
            {days > 0 && ` Zaporednih dni: ${days}.`}
          </p>
          <ul class="dq-bars">
            {rows.map((r) => (
              <li key={r.s}>
                <div class="dq-bar-top">
                  <span>{short(r.s)}</span>
                  <span>
                    {r.ok}/{r.n}
                  </span>
                </div>
                <div class="dq-bar">
                  <span class={r.ok / r.n >= 0.6 ? 'ok' : 'bad'} style={{ width: `${pct(r.ok, r.n)}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <div class="dq-actions">
            {wrong.length > 0 && (
              <button type="button" class="btn" onClick={() => wrongAgain(wrong.map((w) => w.key))}>
                Ponovi zgrešene ({wrong.length})
              </button>
            )}
            <button type="button" class="btn secondary" onClick={() => setRun(null)}>
              Nazaj na začetek
            </button>
          </div>
        </div>
        {wrong.length > 0 && (
          <div class="panel">
            <p class="eyebrow">Zgrešena vprašanja</p>
            <p class="muted dq-small">Vrnejo se tudi v »Ponovitev« čez 1, 3 in 7 dni.</p>
            <ol class="dq-wrong">
              {wrong.map((it) => {
                const right = it.q.options.find((o) => o.correct)!;
                return (
                  <li key={it.key}>
                    <strong>{it.q.text}</strong>
                    <span>
                      Pravilno: {right.text} – {right.why}
                    </span>
                    <a href={linkFor(lessonBase, it.q.lessonLink)}>Preberi v lekciji →</a>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
      </div>
    );
  }

  // ---------- reševanje ----------
  if (run) {
    const item = byKey.get(run.keys[idx]);
    if (!item) return null;
    const opts = optionsFor(item);
    const choice = picks[item.key];
    const chosen = item.q.options.find((o) => o.id === choice);
    const okSoFar = run.keys.slice(0, idx + (choice ? 1 : 0)).filter((k) => byKey.get(k)?.q.options.find((o) => o.id === picks[k])?.correct).length;
    return (
      <div class="dq" ref={top}>
        <div class="dq-head">
          <span>
            {run.title}
            {run.focus ? ` · poudarek: ${short(run.focus)}` : ''}
          </span>
          <span>
            {idx + 1} / {run.keys.length} · ✓ {okSoFar}
          </span>
        </div>
        <div class="dq-progress" role="progressbar" aria-valuemin={0} aria-valuemax={run.keys.length} aria-valuenow={idx + (choice ? 1 : 0)}>
          <span style={{ width: `${(100 * (idx + (choice ? 1 : 0))) / run.keys.length}%` }} />
        </div>
        <fieldset class="q dq-q">
          <p class="dq-chip">
            {short(item.sklop)} · modul {item.module}
          </p>
          <legend>{item.q.text}</legend>
          <details class="understand">
            <summary>Razumem vprašanje</summary>
            <p>
              <strong>Povedano preprosteje:</strong> {item.q.understand.simpler}
            </p>
            {item.q.understand.terms.length > 0 && (
              <dl>
                {item.q.understand.terms.map((t) =>
                  terms[t] ? (
                    <div key={t}>
                      <dt>
                        {terms[t].sl} <span class="muted">· {terms[t].en}</span>
                      </dt>
                      <dd>{terms[t].kratkaRazlaga}</dd>
                    </div>
                  ) : null,
                )}
              </dl>
            )}
            <p>
              <strong>Namig:</strong> {item.q.understand.hint}
            </p>
          </details>
          <div class={`options ${item.q.type === 'truefalse' ? 'tf' : ''}`} role="group" aria-label="Odgovori">
            {opts.map((o, i) => {
              const state = !choice ? '' : o.correct ? 'right' : o.id === choice ? 'wrong' : 'other';
              return (
                <button type="button" key={o.id} class={`opt ${state}`} disabled={!!choice} aria-pressed={o.id === choice} onClick={() => pick(item, o)}>
                  <span class="mark" aria-hidden="true">
                    {state === 'right' ? '✓' : state === 'wrong' ? '✗' : <kbd>{i + 1}</kbd>}
                  </span>
                  <span>{o.text}</span>
                  {state === 'right' && <span class="sr-only"> – pravilen odgovor</span>}
                  {state === 'wrong' && <span class="sr-only"> – tvoj odgovor, napačen</span>}
                </button>
              );
            })}
          </div>
          {choice && (
            <div class="explain" aria-live="polite">
              <p class={chosen?.correct ? 'verdict ok' : 'verdict bad'}>{chosen?.correct ? 'Pravilno.' : 'Ni pravilno.'}</p>
              <ul>
                {opts.map((o) => (
                  <li key={o.id} class={o.correct ? 'ok' : ''}>
                    <strong>
                      {o.correct ? '✓ ' : ''}
                      {o.text}:
                    </strong>{' '}
                    {o.why}
                  </li>
                ))}
              </ul>
              <a href={linkFor(lessonBase, item.q.lessonLink)} target="_blank" rel="noopener">
                Preberi v lekciji ↗
              </a>
            </div>
          )}
        </fieldset>
        <div class="dq-actions">
          <button type="button" class="btn" disabled={!choice} onClick={nextQ}>
            {idx + 1 >= run.keys.length ? 'Pokaži rezultat' : 'Naprej'} <kbd>preslednica</kbd>
          </button>
          <button type="button" class="btn ghost" onClick={() => (confirm('Prekinem kviz? Odgovori do zdaj so že shranjeni.') ? setRun(null) : null)}>
            Prekini
          </button>
        </div>
      </div>
    );
  }

  // ---------- začetek ----------
  const focus = sklopi[seed % sklopi.length];
  const todayRuns = saved.history.filter((h) => h.day === today && h.kind === 'daily');
  const days = streak(saved.history.map((h) => h.day));
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    const k = dayKey(d);
    return { k, did: saved.history.some((h) => h.day === k), label: `${d.getDate()}. ${d.getMonth() + 1}.` };
  });
  const seen = pool.filter((p) => saved.stats[p.key]).length;
  return (
    <div class="dq" ref={top}>
      <div class="panel dq-main">
        <p class="eyebrow">Dnevni kviz</p>
        <h2>
          {Math.min(DAILY_SIZE, pool.length)} {vprasanj(Math.min(DAILY_SIZE, pool.length))} · približno 10 minut
        </h2>
        <p>
          Poudarek danes: <strong>{short(focus)}</strong>. Tretjina vprašanj je iz tega sklopa, del iz vprašanj, ki si jih prej zgrešil, ostalo enakomerno iz vseh
          sklopov učne poti – najprej tista, ki jih najdlje nisi videl. Vrstni red gre od osnov proti diagnostiki. Sklop dneva se vrti, zato v enem tednu
          prideš skozi vse.
        </p>
        {todayRuns.length > 0 ? (
          <>
            <p class="dq-done">
              ✓ Danes opravljeno: <strong>{todayRuns[0].ok} / {todayRuns[0].n}</strong>
            </p>
            <div class="dq-actions">
              <button type="button" class="btn" onClick={() => daily(true)}>
                Še en krog (druga vprašanja)
              </button>
              <button type="button" class="btn secondary" onClick={() => daily(false)}>
                Ponovi današnji kviz
              </button>
            </div>
          </>
        ) : (
          <button type="button" class="btn wide" onClick={() => daily(false)}>
            Začni dnevni kviz
          </button>
        )}
        <div class="dq-streak" aria-label={`Zaporednih dni: ${days}`}>
          <span class="dq-streak-n">
            {days === 0 ? 'Niz zaporednih dni: začni danes' : `${days} ${days === 1 ? 'dan' : days === 2 ? 'dneva' : days === 3 || days === 4 ? 'dnevi' : 'dni'} zapored`}
          </span>
          <span class="dq-days">
            {last14.map((d) => (
              <i key={d.k} class={d.did ? 'on' : ''} title={d.label} />
            ))}
          </span>
        </div>
      </div>

      <div class="dq-grid">
        <button type="button" class="panel dq-tile" onClick={quick}>
          <strong>Hitri kviz · 10</strong>
          <span>Ko imaš samo nekaj minut. Mešano iz vseh sklopov.</span>
        </button>
        {weakKeys.length > 0 && (
          <button type="button" class="panel dq-tile dq-weak" onClick={() => wrongAgain(weakKeys)}>
            <strong>Zgrešena ({weakKeys.length})</strong>
            <span>Vprašanja, ki si jih nazadnje zgrešil. Ko jih rešiš prav, izginejo.</span>
          </button>
        )}
      </div>

      <div class="panel">
        <p class="eyebrow">Po sklopih</p>
        <p class="muted dq-small">
          Videl si {seen} od {pool.length} vprašanj učne poti. Izberi sklop za ciljno vajo.
        </p>
        <div class="dq-sklopi">
          {sklopi.map((s) => {
            const its = pool.filter((p) => p.sklop === s);
            const st = its.filter((p) => saved.stats[p.key]);
            const ok = st.filter((p) => saved.stats[p.key].ok).length;
            return (
              <button type="button" key={s} onClick={() => bySklop(s)}>
                <span class="dq-sk">
                  {short(s)}
                  <small>{st.length ? `${pct(ok, st.length)} % pravilnih · videl ${st.length}/${its.length}` : `še nič od ${its.length}`}</small>
                </span>
                <span class="dq-bar dq-bar-mini">
                  {st.length > 0 && <span class={ok / st.length >= 0.6 ? 'ok' : 'bad'} style={{ width: `${pct(ok, st.length)}%` }} />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <p class="muted dq-small">
        Vprašanja so iz kvizov v lekcijah učne poti. Napredek se shranjuje samo v tem brskalniku; zgrešena vprašanja se vrnejo tudi v »Ponovitev«.
      </p>
    </div>
  );
}
