"use client";

import { useCallback, useEffect, useState } from "react";
import { Feed, PIPELINES, RunMetrics, RunState, State, fetchFeed, fetchLive, fetchSummary, relTime, stateOf } from "@/lib/pipelines";

const FEED_STALE_MS = 2 * 3_600_000;

// Green is the brand's reserved status color (globals.css), so it is only a dot.
const LOOK: Record<State, { word: string; dot: string; text: string }> = {
  ok: { word: "working", dot: "bg-term", text: "text-cream-dim" },
  running: { word: "running now", dot: "bg-amber animate-pulse motion-reduce:animate-none", text: "text-amber" },
  skipped: { word: "skipped", dot: "bg-cream-dim", text: "text-cream-dim" },
  late: { word: "overdue", dot: "bg-amber", text: "text-amber" },
  failed: { word: "failed", dot: "bg-burgundy-bright", text: "text-[#e08a95]" },
  off: { word: "switched off", dot: "bg-line", text: "text-cream-dim" },
  none: { word: "no runs yet", dot: "bg-line", text: "text-cream-dim" },
};
const BROKEN: State[] = ["failed", "late", "off"];

export function PipelineOps() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [live, setLive] = useState<Record<string, RunState>>({});
  const [summary, setSummary] = useState<Record<string, RunMetrics>>({});
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async (askGithub: boolean) => {
    const d = await fetchFeed();
    if (d) setFeed(d);
    setLoaded(true);
    if (askGithub || !d || Date.now() - Date.parse(d.ts) > FEED_STALE_MS) {
      const got = await Promise.all(PIPELINES.map(async (p) => [p.key, await fetchLive(p)] as const));
      setLive(Object.fromEntries(got.filter((x): x is [string, RunState] => x[1] !== null)));
    }
    const sums = await Promise.all(PIPELINES.map(async (p) => [p.key, await fetchSummary(p)] as const));
    setSummary(Object.fromEntries(sums.filter((x): x is [string, RunMetrics] => x[1] !== null)));
  }, []);

  useEffect(() => {
    void refresh(false);
    const id = setInterval(() => void refresh(false), 10 * 60_000);
    return () => clearInterval(id);
  }, [refresh]);

  const items = PIPELINES.map((p) => {
    const run = live[p.key] ?? feed?.states[p.key];
    return { p, run, state: stateOf(p, run) };
  });
  const broken = items.filter((i) => BROKEN.includes(i.state));
  const groups = [...new Set(PIPELINES.map((p) => p.group))];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-sans text-2xl font-bold tracking-tight text-cream">Pipelines</h1>
          <p className="mt-1 font-sans text-sm text-cream-dim">
            {!loaded ? "Checking…" : broken.length ? `${broken.length} of ${items.length} need a look.` : `All ${items.length} are fine.`}
          </p>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs text-cream-dim">
          {feed && <span>checked {relTime(feed.ts)}</span>}
          <button onClick={() => void refresh(true)} className="min-h-9 rounded border border-line px-3 text-cream hover:border-burgundy-bright">
            Refresh
          </button>
        </div>
      </header>

      {broken.length > 0 && <Group title="Needs a look" items={broken} summary={summary} />}
      {groups.map((g) => {
        const rest = items.filter((i) => i.p.group === g && !BROKEN.includes(i.state));
        return rest.length ? <Group key={g} title={g} items={rest} summary={summary} /> : null;
      })}

      <p className="font-sans text-xs text-cream-dim">
        Jobs marked &quot;this PC&quot; and private ones update only while the PC is on.
      </p>
    </div>
  );
}

function Group({ title, items, summary }: {
  title: string;
  items: { p: (typeof PIPELINES)[number]; run?: RunState; state: State }[];
  summary: Record<string, RunMetrics>;
}) {
  return (
    <section>
      <h2 className="mb-2 font-sans text-sm font-semibold text-cream">{title}</h2>
      <ul className="divide-y divide-line rounded-lg border border-line bg-panel">
        {items.map(({ p, run, state }) => (
          <li key={p.key} className="grid gap-x-6 gap-y-1 px-4 py-3 sm:grid-cols-[1fr_auto]">
            <div className="min-w-0">
              <p className="flex items-center gap-2">
                <span className={`h-2 w-2 shrink-0 rounded-full ${LOOK[state].dot}`} aria-hidden />
                <span className="font-sans text-[15px] font-medium text-cream">{p.label}</span>
              </p>
              <p className="ml-4 mt-0.5 font-sans text-[13px] leading-snug text-cream-dim">{p.what}</p>
              {summary[p.key]?.summary && (
                <p className="ml-4 mt-1 font-mono text-xs text-cream">
                  Last run: {summary[p.key].summary}
                </p>
              )}
            </div>
            <div className="ml-4 flex flex-wrap items-baseline gap-x-3 font-mono text-xs text-cream-dim sm:ml-0 sm:flex-col sm:items-end sm:gap-y-1">
              <span className={LOOK[state].text}>
                {LOOK[state].word}{run?.at ? `, ${relTime(run.at)}` : ""}
              </span>
              <span>{p.when}</span>
              {(run?.url || p.site) && (
                <span className="flex gap-3">
                  {run?.url && <a href={run.url} target="_blank" rel="noreferrer" className="underline hover:text-cream">log</a>}
                  {p.site && <a href={p.site} target="_blank" rel="noreferrer" className="underline hover:text-cream">open</a>}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
