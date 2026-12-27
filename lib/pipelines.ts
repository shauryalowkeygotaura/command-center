// Pipeline health for the PIPELINES tab.
//
// data/pipelines.json lists every pipeline (add a row there). Its state comes
// from public/status/pipelines.json, published from Shaurya's PC by
// scripts/publish_cc_usage.py: a browser cannot see private repos or Windows
// tasks, and GitHub allows only 60 anonymous calls an hour. When that feed is
// old (PC off), the public rows are asked for directly, once per visit.

import rows from "@/data/pipelines.json";

export const GH_OWNER = "shauryalowkeygotaura";

export interface PipelineCfg {
  key: string;
  group: string;
  label: string;
  what: string;
  when: string;
  lateAfterH?: number; // no run for this long means it has silently stopped
  repo?: string;
  workflow?: string;
  branch?: string;
  metrics?: string; // runs/latest.json exists; the run mode this row shows ("any" = all)
  private?: boolean;
  site?: string;
}
export const PIPELINES = rows as PipelineCfg[];

export type State = "ok" | "failed" | "running" | "skipped" | "off" | "late" | "none";
export interface RunState {
  state: Exclude<State, "late" | "none">;
  at?: string;
  url?: string;
}
export interface Feed {
  ts: string;
  states: Record<string, RunState>;
}
export interface RunMetrics {
  ts: string;
  mode: string;
  status: string;
  summary: string;
}

const RAW = `https://raw.githubusercontent.com/${GH_OWNER}`;
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { cache: "no-store" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch {
    return null;
  }
}

/** The published feed: raw GitHub first, else the copy in this build. */
export async function fetchFeed(): Promise<Feed | null> {
  for (const url of [`${RAW}/command-center/main/public/status/pipelines.json`, `${BASE}/status/pipelines.json`]) {
    const d = await getJson<Feed>(url);
    if (d?.states) return d;
  }
  return null;
}

/** One public pipeline straight from GitHub. Null when rate limited or unknown. */
export async function fetchLive(p: PipelineCfg): Promise<RunState | null> {
  if (!p.repo || !p.workflow) return null;
  const d = await getJson<{ workflow_runs?: { status: string; conclusion: string | null; run_started_at: string; html_url: string }[] }>(
    `https://api.github.com/repos/${GH_OWNER}/${p.repo}/actions/workflows/${p.workflow}/runs?per_page=1`,
  );
  const run = d?.workflow_runs?.[0];
  if (!run) return null;
  const state =
    run.status !== "completed" ? "running"
    : run.conclusion === "success" ? "ok"
    : ["skipped", "cancelled", "neutral"].includes(run.conclusion ?? "") ? "skipped"
    : "failed";
  return { state, at: run.run_started_at, url: run.html_url };
}

/** Last summary line for rows that publish one. history.jsonl holds every mode. */
export async function fetchSummary(p: PipelineCfg): Promise<RunMetrics | null> {
  if (!p.metrics || !p.repo) return null;
  const root = `${RAW}/${p.repo}/${p.branch ?? "main"}/runs`;
  if (p.metrics === "any") return getJson<RunMetrics>(`${root}/latest.json`);
  try {
    const r = await fetch(`${root}/history.jsonl`, { cache: "no-store" });
    if (!r.ok) return null;
    for (const line of (await r.text()).trim().split("\n").reverse()) {
      try {
        const m = JSON.parse(line) as RunMetrics;
        if (m.mode === p.metrics) return m;
      } catch {
        /* a half-written line: skip it */
      }
    }
  } catch {
    /* offline */
  }
  return null;
}

/** What to show: a run that worked but is overdue counts as "late". */
export function stateOf(p: PipelineCfg, s?: RunState, now = Date.now()): State {
  if (!s) return "none";
  if (s.state !== "failed" && s.state !== "off" && p.lateAfterH && s.at) {
    if (now - Date.parse(s.at) > p.lateAfterH * 3_600_000) return "late";
  }
  return s.state;
}

export function relTime(iso?: string): string {
  const then = Date.parse(iso ?? "");
  if (Number.isNaN(then)) return "never";
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  return hrs < 24 ? `${hrs}h ago` : `${Math.round(hrs / 24)}d ago`;
}
