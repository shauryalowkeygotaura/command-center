"use client";

import { useEffect, useState } from "react";
import { LeadFlags, leadFlagStore, leadKey } from "@/lib/leadFlags";
import { copyText } from "@/lib/clipboard";
import { GH_OWNER } from "@/lib/pipelines";

// DESK > New leads: what the last scrape run saved (runs/leads.json in the
// pipeline repo) and which source found each one.
const LEADS_URL = `https://raw.githubusercontent.com/${GH_OWNER}/client-acquisition-pipeline/master/runs/leads.json`;

type Channels = { email?: boolean; linkedin?: boolean; whatsapp?: boolean; instagram?: boolean };
type Lead = {
  label: string;
  source: string;
  niche: string;
  score: number;
  city?: string;
  phone?: string;
  whatsapp?: string;
  website?: string;
  channels?: Channels;
};
type LeadsFile = { ts?: string; count?: number; leads?: Lead[] };

export const SOURCE_LABEL: Record<string, string> = {
  tapline: "Tapline",
  osm: "OpenStreetMap",
  maps: "Google Maps",
  indeed: "Indeed",
  google_jobs: "Google Jobs",
  apollo: "Apollo",
  older: "Before tracking",
};

const CHANNEL_LABEL: Record<keyof Channels, string> = {
  email: "emailed",
  linkedin: "LinkedIn",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
};

function e164(num?: string): string {
  const d = (num || "").replace(/\D/g, "");
  if (d.length === 10) return `+91${d}`;
  if (d.startsWith("0")) return `+91${d.slice(1)}`;
  return d ? `+${d}` : "";
}

export function LeadList() {
  const [data, setData] = useState<LeadsFile | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");
  const [source, setSource] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  // Hand-set flags. Loaded in an effect: localStorage does not exist on the server.
  const [flags, setFlags] = useState<LeadFlags>({});

  useEffect(() => {
    setFlags(leadFlagStore.load());
    let alive = true;
    fetch(LEADS_URL, { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<LeadsFile>) : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((json) => {
        if (!alive) return;
        setData(json);
        setState("ok");
      })
      .catch(() => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, []);

  function toggleMissing(l: Lead) {
    const k = leadKey(l);
    const next = { ...flags };
    if (next[k] === "missing") delete next[k];
    else next[k] = "missing";
    setFlags(next);
    leadFlagStore.save(next);
  }

  async function copy(num: string) {
    if (!(await copyText(num))) {
      window.prompt("Copy this number:", num);
      return;
    }
    setCopied(num);
    setTimeout(() => setCopied((c) => (c === num ? null : c)), 1500);
  }

  if (state === "loading") return <p className="text-cream-dim">Loading leads…</p>;
  if (state === "error") return <p className="text-cream-dim">Couldn&apos;t load the leads. Refresh to try again.</p>;

  const leads = data?.leads ?? [];
  const counts = leads.reduce<Record<string, number>>((n, l) => ({ ...n, [l.source]: (n[l.source] ?? 0) + 1 }), {});
  const shown = source ? leads.filter((l) => l.source === source) : leads;
  const chip = (on: boolean) =>
    `min-h-9 rounded border px-3 text-xs ${on ? "border-amber text-amber" : "border-line text-cream-dim hover:text-cream"}`;

  return (
    <section className="font-sans">
      <p className="text-sm text-cream-dim">
        {leads.length} from the last run{data?.ts ? ` (${data.ts.slice(0, 10)})` : ""}.
        {!counts.tapline && " Tapline leads show up after the next weekday run."}
      </p>
      {Object.keys(counts).length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={chip(source === null)} onClick={() => setSource(null)}>All {leads.length}</button>
          {Object.entries(counts).map(([s, n]) => (
            <button key={s} className={chip(source === s)} onClick={() => setSource(s)}>
              {SOURCE_LABEL[s] ?? s} {n}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-3 divide-y divide-line border-y border-line">
        {shown.map((l, i) => {
          const missing = flags[leadKey(l)] === "missing";
          const num = e164(l.phone);
          const used = (Object.keys(CHANNEL_LABEL) as (keyof Channels)[]).filter((k) => l.channels?.[k]);
          return (
            <li key={`${leadKey(l)}-${i}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-64">
                <p className={`text-[15px] font-medium ${missing ? "text-cream-dim line-through" : "text-cream"}`}>{l.label}</p>
                <p className="text-[13px] text-cream-dim">
                  {[l.niche, l.city, `score ${l.score}`, SOURCE_LABEL[l.source] ?? l.source, used.map((k) => CHANNEL_LABEL[k]).join(", ")]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {num && (
                  <>
                    <a href={`tel:${num}`} className="font-mono text-sm tabular-nums text-cream underline decoration-line underline-offset-4">{num}</a>
                    <button onClick={() => void copy(num)} className={chip(copied === num)}>{copied === num ? "Copied" : "Copy"}</button>
                  </>
                )}
                <button
                  onClick={() => toggleMissing(l)}
                  aria-pressed={missing}
                  title="Closed, moved, or a bad listing"
                  className={chip(missing)}
                >
                  {missing ? "Put back" : "Doesn't exist"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      {leads.length === 0 && <p className="mt-3 text-sm text-cream-dim">The last run saved no leads.</p>}
    </section>
  );
}
