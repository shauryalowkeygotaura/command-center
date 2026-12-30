"use client";

// CP50: a competitive programming course in Python, Two Sum to max flow. Each
// week has short notes, a template to steal, and problems that are checked by
// running the code for real in the browser (lib/cp50Runner.ts).
//
// Content is data/cp50.json, built and proven by scripts/cp50/build.py.
// Progress and drafts live in this browser only.

import { KeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CheckResult, Runner, TestResult } from "@/lib/cp50Runner";

const MyProjects = dynamic(() => import("./MyProjects").then((m) => m.MyProjects), {
  loading: () => <p className="font-sans text-sm text-cream-dim">Loading…</p>,
});

interface Week {
  id: string;
  n: number;
  title: string;
  tag: string;
  notes: string;
  template: string;
}
interface Problem {
  id: string;
  week: string;
  title: string;
  diff: number;
  args: string;
  ask: string;
  hints: string[];
  why: string;
  gen: string | null;
  norm: string | null;
  sol: string;
  video: { id: string; by: string; min: number; note: string };
  tests: string;
  examples: { call: string; want: string }[];
}
interface Course {
  weeks: Week[];
  problems: Problem[];
}

interface Progress {
  solved: Record<string, string>; // id -> ISO time
  peeked: Record<string, true>; // looked at the solution before solving
  hints: Record<string, number>;
  tries: Record<string, number>;
  drafts: Record<string, string>;
  last?: string;
}
const EMPTY: Progress = { solved: {}, peeked: {}, hints: {}, tries: {}, drafts: {} };
const KEY = "revengine.command-center.cp50.v1";
const DIFF = ["", "Easy", "Medium", "Hard", "Brutal"];
const TRIES_BEFORE_SOLUTION = 3;

function loadProgress(): Progress {
  try {
    return { ...EMPTY, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Progress>) };
  } catch {
    return EMPTY;
  }
}

/** The notes use only **bold**, *italic* and `code`. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/).map((s, i) =>
        s.startsWith("**") && s.length > 4 ? (
          <strong key={i} className="font-semibold text-cream">{s.slice(2, -2)}</strong>
        ) : s.startsWith("`") && s.length > 2 ? (
          <code key={i} className="rounded bg-panel-2 px-1 py-0.5 font-mono text-[0.88em] text-cream">{s.slice(1, -1)}</code>
        ) : s.startsWith("*") && s.length > 2 ? (
          <em key={i}>{s.slice(1, -1)}</em>
        ) : (
          s
        ),
      )}
    </>
  );
}

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-line bg-ink px-4 py-3 font-mono text-[13px] leading-relaxed text-cream">
      {children}
    </pre>
  );
}

/** The Python course, and next to it how to explain your own projects. */
export function CP50() {
  const [view, setView] = useState<"course" | "projects">("course");
  return (
    <div>
      <div role="group" aria-label="CP50 section" className="mx-auto mb-6 flex max-w-3xl gap-6 border-b border-line">
        {([["course", "Problems"], ["projects", "My projects"]] as const).map(([id, label]) => (
          <button
            key={id}
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={`-mb-px min-h-11 border-b-2 font-sans text-[15px] font-semibold ${view === id ? "border-amber text-cream" : "border-transparent text-cream-dim hover:text-cream"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {view === "course" ? <CourseView /> : <div className="mx-auto max-w-3xl"><MyProjects /></div>}
    </div>
  );
}

function CourseView() {
  const [course, setCourse] = useState<Course | null>(null);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState<Progress>(EMPTY);
  const [openId, setOpenId] = useState<string | null>(null);
  const runner = useRef<Runner | null>(null);

  useEffect(() => {
    let alive = true;
    // Loaded on demand: 90 KB nobody needs until they open this tab.
    import("@/data/cp50.json").then(
      (m) => alive && setCourse(m.default as Course),
      () => alive && setFailed(true),
    );
    setProgress(loadProgress());
    return () => {
      alive = false;
      runner.current?.stop();
      runner.current = null;
    };
  }, []);

  function patch(fn: (p: Progress) => Progress) {
    setProgress((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* private mode: lasts for this visit */
      }
      return next;
    });
  }

  function open(id: string | null) {
    setOpenId(id);
    if (id) {
      patch((p) => ({ ...p, last: id }));
      runner.current ??= new Runner();
      runner.current.warm();
    }
    window.scrollTo({ top: 0 });
  }

  if (failed) return <p className="font-sans text-sm text-cream-dim">The course didn&apos;t load. Refresh the page to try again.</p>;
  if (!course) return <p className="font-sans text-sm text-cream-dim">Loading the course…</p>;

  const problem = course.problems.find((p) => p.id === openId);
  if (problem) {
    const i = course.problems.indexOf(problem);
    return (
      <ProblemView
        key={problem.id}
        problem={problem}
        week={course.weeks.find((w) => w.id === problem.week)!}
        next={course.problems[i + 1]}
        progress={progress}
        patch={patch}
        getRunner={() => (runner.current ??= new Runner())}
        onOpen={open}
      />
    );
  }
  return <Index course={course} progress={progress} onOpen={open} />;
}

function Index({ course, progress, onOpen }: { course: Course; progress: Progress; onOpen: (id: string) => void }) {
  const solved = course.problems.filter((p) => progress.solved[p.id]).length;
  const resume = course.problems.find((p) => p.id === progress.last && !progress.solved[p.id]);
  const next = resume ?? course.problems.find((p) => !progress.solved[p.id]);
  const [openWeek, setOpenWeek] = useState<string | null>(next?.week ?? course.weeks[0].id);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-sans text-[30px] font-bold tracking-tight text-cream">CP50</h1>
      <p className="mt-2 max-w-[60ch] font-sans text-[15px] leading-relaxed text-cream-dim">
        Competitive programming in Python, from Two Sum to max flow. Read the week&apos;s notes, then write the answers
        yourself. Your code runs right here and gets checked, including on inputs too big for a slow solution.
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-4">
        {next ? (
          <button
            onClick={() => onOpen(next.id)}
            className="min-h-11 rounded-full bg-burgundy px-6 font-sans text-[14px] font-semibold text-cream transition hover:bg-burgundy-bright active:translate-y-px"
          >
            {solved === 0 && !resume ? "Start with" : resume ? "Continue" : "Next:"} {next.title}
          </button>
        ) : (
          <p className="font-sans text-[15px] font-semibold text-amber">All {course.problems.length} solved.</p>
        )}
        <span className="font-sans text-[14px] tabular-nums text-cream-dim">
          {solved} of {course.problems.length} solved
        </span>
      </div>

      <ol className="mt-8 border-t border-line">
        {course.weeks.map((w) => {
          const list = course.problems.filter((p) => p.week === w.id);
          const done = list.filter((p) => progress.solved[p.id]).length;
          const on = openWeek === w.id;
          return (
            <li key={w.id} className="border-b border-line">
              <button
                onClick={() => setOpenWeek(on ? null : w.id)}
                aria-expanded={on}
                className="flex min-h-14 w-full items-center gap-4 py-3 text-left hover:text-amber"
              >
                <span className="w-7 shrink-0 text-right font-mono text-[14px] tabular-nums text-cream-dim">{w.n}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-sans text-[16px] font-semibold text-cream">{w.title}</span>
                  <span className="block font-sans text-[13px] text-cream-dim">{w.tag}</span>
                </span>
                <span className={`shrink-0 font-sans text-[13px] tabular-nums ${done === list.length ? "text-amber" : "text-cream-dim"}`}>
                  {done === list.length ? "done" : `${done}/${list.length}`}
                </span>
              </button>
              {on && (
                <div className="pb-6 sm:pl-11">
                  <ul className="mb-5">
                    {list.map((p) => (
                      <li key={p.id}>
                        <button
                          onClick={() => onOpen(p.id)}
                          className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left font-sans text-[15px] text-cream hover:bg-panel-2"
                        >
                          <span aria-hidden className={`w-4 font-mono ${progress.solved[p.id] ? "text-term" : "text-cream-dim"}`}>
                            {progress.solved[p.id] ? "✓" : "○"}
                          </span>
                          <span className="min-w-0 flex-1">
                            {p.title}
                            {progress.solved[p.id] && <span className="sr-only"> (solved)</span>}
                          </span>
                          <span className="text-[13px] text-cream-dim">{DIFF[p.diff]}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Notes week={w} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Notes({ week }: { week: Week }) {
  return (
    <div className="flex flex-col gap-3 font-sans text-[14.5px] leading-relaxed text-cream-dim">
      {week.notes.split(/\n\n+/).map((p, i) => (
        <p key={i} className="max-w-[65ch] whitespace-pre-line"><Rich text={p} /></p>
      ))}
      {week.template && (
        <>
          <p className="text-[13px] text-cream">Template</p>
          <Code>{week.template}</Code>
        </>
      )}
    </div>
  );
}

function ProblemView({ problem: p, week, next, progress, patch, getRunner, onOpen }: {
  problem: Problem;
  week: Week;
  next?: Problem;
  progress: Progress;
  patch: (fn: (p: Progress) => Progress) => void;
  getRunner: () => Runner;
  onOpen: (id: string | null) => void;
}) {
  const starter = useMemo(() => `def ${p.id}(${p.args}):\n    `, [p]);
  const code = progress.drafts[p.id] ?? starter;
  const [running, setRunning] = useState<string | null>(null);
  const [live, setLive] = useState<TestResult[]>([]);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [showSol, setShowSol] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const solved = Boolean(progress.solved[p.id]);
  const hints = progress.hints[p.id] ?? 0;
  const tries = progress.tries[p.id] ?? 0;
  const canPeek = solved || (tries >= TRIES_BEFORE_SOLUTION && hints >= p.hints.length);

  const setCode = (t: string) => patch((x) => ({ ...x, drafts: { ...x.drafts, [p.id]: t } }));

  async function check() {
    if (running !== null) return;
    setRunning("Starting…");
    setResult(null);
    setLive([]);
    const r = await getRunner().check(code, p, (res, what) => {
      if (!mounted.current) return;
      setLive(res);
      setRunning(what);
    });
    if (!mounted.current) return;
    setRunning(null);
    setResult(r);
    patch((x) =>
      r.passed
        ? { ...x, solved: { ...x.solved, [p.id]: x.solved[p.id] ?? new Date().toISOString() } }
        : { ...x, tries: { ...x.tries, [p.id]: (x.tries[p.id] ?? 0) + 1 } },
    );
  }

  const shown = result?.results ?? live;

  return (
    <div>
      <button onClick={() => onOpen(null)} className="min-h-11 font-sans text-[14px] text-cream-dim hover:text-cream">
        ← Week {week.n}: {week.title}
      </button>
      <div className="mt-1 grid gap-8 lg:grid-cols-[5fr_7fr]">
        <section className="min-w-0">
          <h1 className="font-sans text-[26px] font-bold tracking-tight text-cream">{p.title}</h1>
          <p className="mt-1 font-sans text-[13px] text-cream-dim">
            {DIFF[p.diff]}
            {solved && <span className="text-amber">, solved{progress.peeked[p.id] ? " after seeing the answer" : ""}</span>}
          </p>
          <div className="mt-4 flex max-w-[65ch] flex-col gap-3 font-sans text-[15.5px] leading-relaxed text-cream">
            {p.ask.split(/\n\n+/).map((t, i) => (
              <p key={i} className="whitespace-pre-line"><Rich text={t} /></p>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-2">
            {p.examples.map((e, i) => (
              <div key={i} className="overflow-x-auto rounded-lg border border-line bg-panel px-4 py-3 font-mono text-[13px] leading-relaxed text-cream">
                <p className="whitespace-pre">{e.call}</p>
                <p className="whitespace-pre text-cream-dim">→ <span className="text-amber">{e.want}</span></p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-col items-start gap-2 font-sans text-[14.5px] leading-relaxed text-cream">
            {p.hints.slice(0, hints).map((h, i) => (
              <p key={i} className="max-w-[60ch]"><span className="text-cream-dim">Hint {i + 1}: </span><Rich text={h} /></p>
            ))}
            <div className="flex flex-wrap gap-x-5">
              {hints < p.hints.length && (
                <Link onClick={() => patch((x) => ({ ...x, hints: { ...x.hints, [p.id]: hints + 1 } }))}>
                  {hints ? "Another hint" : "Give me a hint"}
                </Link>
              )}
              <Link onClick={() => setShowVideo((v) => !v)}>
                {showVideo ? "Hide video" : `Watch it explained (${p.video.min} min)`}
              </Link>
              <Link onClick={() => setShowNotes((v) => !v)}>{showNotes ? "Hide notes" : "Week's notes"}</Link>
              {canPeek ? (
                <Link
                  onClick={() => {
                    setShowSol((v) => !v);
                    if (!solved) patch((x) => ({ ...x, peeked: { ...x.peeked, [p.id]: true } }));
                  }}
                >
                  {showSol ? "Hide solution" : "Show solution"}
                </Link>
              ) : null}
            </div>
            {!canPeek && tries > 0 && (
              <p className="text-[13px] text-cream-dim">
                The solution unlocks after {TRIES_BEFORE_SOLUTION} tries and all the hints.
              </p>
            )}
          </div>
          {showVideo && (
            <div className="mt-3">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${p.video.id}`}
                title={`${p.title}, explained by ${p.video.by}`}
                allow="encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="aspect-video w-full rounded-lg border border-line"
              />
              <p className="mt-2 max-w-[60ch] font-sans text-[13.5px] leading-relaxed text-cream-dim">
                By {p.video.by}. It gives away the answer, so try the problem first. {p.video.note}{" "}
                <a
                  href={`https://www.youtube.com/watch?v=${p.video.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cream underline decoration-line underline-offset-4 hover:text-amber"
                >
                  Open on YouTube
                </a>
              </p>
            </div>
          )}
          {showSol && canPeek && (
            <div className="mt-3 flex flex-col gap-3">
              <Code>{p.sol}</Code>
              <p className="max-w-[65ch] font-sans text-[14.5px] leading-relaxed text-cream"><Rich text={p.why} /></p>
            </div>
          )}
          {showNotes && <div className="mt-4 border-t border-line pt-4"><Notes week={week} /></div>}
        </section>

        <section className="min-w-0">
          <Editor value={code} onChange={setCode} onRun={check} label={`Your code for ${p.title}`} />
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button
              onClick={check}
              disabled={running !== null}
              className="min-h-11 rounded-full bg-burgundy px-6 font-sans text-[14px] font-semibold text-cream transition hover:bg-burgundy-bright active:translate-y-px disabled:opacity-60"
            >
              {running !== null ? "Checking…" : "Check my code"}
            </button>
            <span className="hidden font-sans text-[13px] text-cream-dim sm:inline">or Ctrl + Enter</span>
            {code !== starter && (
              <button
                onClick={() => {
                  if (window.confirm("Clear your code and start this problem again?")) setCode(starter);
                }}
                className="ml-auto min-h-11 font-sans text-[13px] text-cream-dim hover:text-cream"
              >
                Start over
              </button>
            )}
          </div>

          <div aria-live="polite" className="mt-4 flex flex-col gap-3">
            {running !== null && <p className="font-sans text-[14px] text-cream-dim">{running}</p>}
            {result?.passed && (
              <div className="rounded-lg border border-amber/40 px-4 py-4">
                <p className="font-sans text-[17px] font-semibold text-amber">Solved.</p>
                <p className="mt-1 max-w-[65ch] font-sans text-[14.5px] leading-relaxed text-cream"><Rich text={p.why} /></p>
                {next && (
                  <button
                    onClick={() => onOpen(next.id)}
                    className="mt-3 min-h-11 rounded-full bg-burgundy px-5 font-sans text-[14px] font-semibold text-cream hover:bg-burgundy-bright"
                  >
                    Next: {next.title}
                  </button>
                )}
              </div>
            )}
            {result?.error && (
              <p className="whitespace-pre-wrap break-words rounded-lg border border-burgundy-bright/60 px-4 py-3 font-mono text-[13px] text-cream">
                {result.error}
              </p>
            )}
            {shown.length > 0 && (
              <ul className="flex flex-col gap-1">
                {shown.map((r, i) => <ResultRow key={i} r={r} />)}
              </ul>
            )}
            {result && !result.passed && !result.error && p.gen && !shown.some((r) => r.kind === "big") && (
              <p className="font-sans text-[13px] text-cream-dim">Get these right and it gets tried on a big input.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function Link({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className="min-h-11 font-sans text-[14px] text-cream underline decoration-line underline-offset-4 hover:text-amber">
      {children}
    </button>
  );
}

function ResultRow({ r }: { r: TestResult }) {
  return (
    <li className="flex gap-3 font-mono text-[13px] leading-relaxed">
      <span className={r.ok ? "text-term" : "text-[#e08a95]"} aria-label={r.ok ? "passed" : "failed"}>{r.ok ? "✓" : "✗"}</span>
      <div className="min-w-0 flex-1 break-words">
        <p className={r.ok ? "text-cream-dim" : "text-cream"}>
          {r.call}
          {r.ok && r.kind === "big" && r.ms !== undefined && `, ${r.ms} ms`}
        </p>
        {!r.ok && !r.slow && r.want !== undefined && <p className="text-cream-dim">should be <span className="text-cream">{r.want}</span></p>}
        {!r.ok && r.got !== undefined && <p className="text-cream-dim">you got <span className="text-cream">{r.got}</span></p>}
        {r.err && <p className="text-[#e08a95]">{r.err}</p>}
        {r.out && <pre className="mt-1 whitespace-pre-wrap border-l border-line pl-3 text-cream-dim">{r.out}</pre>}
      </div>
    </li>
  );
}

/** A plain textarea that behaves enough like an editor: Tab indents, Shift+Tab
 *  dedents, Enter keeps the indent. insertText keeps Ctrl+Z working. */
function Editor({ value, onChange, onRun, label }: { value: string; onChange: (t: string) => void; onRun: () => void; label: string }) {
  const lines = value.split("\n").length;
  function insert(el: HTMLTextAreaElement, text: string) {
    if (!document.execCommand("insertText", false, text)) {
      el.setRangeText(text, el.selectionStart, el.selectionEnd, "end");
      onChange(el.value);
    }
  }
  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    const el = e.currentTarget;
    const { selectionStart: a, selectionEnd: b } = el;
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      onRun();
      return;
    }
    if (e.key === "Escape") {
      el.blur(); // Tab is taken, so this is the keyboard way out
      return;
    }
    const lineStart = value.lastIndexOf("\n", a - 1) + 1;
    if (e.key === "Tab") {
      e.preventDefault();
      if (a === b && !e.shiftKey) {
        insert(el, "    ");
        return;
      }
      const block = value.slice(lineStart, b);
      const moved = e.shiftKey ? block.replace(/^ {1,4}/gm, "") : block.replace(/^(?=.)/gm, "    ");
      if (moved === block) return;
      el.setSelectionRange(lineStart, b);
      insert(el, moved);
      if (a === b) {
        const at = Math.max(lineStart, a + moved.length - block.length);
        el.setSelectionRange(at, at);
      } else el.setSelectionRange(lineStart, lineStart + moved.length);
    } else if (e.key === "Enter" && a === b) {
      e.preventDefault();
      const before = value.slice(lineStart, a);
      const indent = before.match(/^ */)![0];
      insert(el, "\n" + indent + (/:\s*(#.*)?$/.test(before) ? "    " : ""));
    }
  }
  return (
    <div className="flex rounded-lg border border-line bg-ink font-mono text-[14px] leading-[1.6] focus-within:border-burgundy-bright">
      <div aria-hidden className="select-none border-r border-line px-3 py-3 text-right text-cream-dim/60">
        {Array.from({ length: Math.max(lines, 16) }, (_, i) => <div key={i}>{i + 1}</div>)}
      </div>
      <textarea
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKey}
        rows={Math.max(lines, 16)}
        wrap="off"
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        className="min-w-0 flex-1 resize-none overflow-x-auto bg-transparent px-3 py-3 text-cream outline-none"
        style={{ outline: "none" }} // the frame shows focus
      />
    </div>
  );
}
