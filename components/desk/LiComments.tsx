"use client";

import { useEffect, useState } from "react";

// Comment drafts from the "LI comment drafts" extension (extension/li-comments).
// The extension reads your scrolled feed, Groq drafts 2 options per post, and
// its cc-bridge.js content script writes the batches into this page's
// localStorage + fires "cc-li-comments". Nothing here posts anything: copy,
// open the post, paste, edit, post. Done-ticks live in this browser only.

const KEY = "cc.li-comments.v1";
const DONE_KEY = "cc.li-comments.done.v1";

interface Opt { type: string; text: string }
interface Post {
  urn: string; url: string; author: string; role: string; text: string;
  state: "waiting" | "ready" | "error"; options?: Opt[]; pick?: number; why?: string; error?: string;
}
interface Batch { id: string; ts: string; status: "drafting" | "done"; posts: Post[] }

function read<T>(k: string, fallback: T): T {
  try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}

export function LiComments() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [done, setDone] = useState<Record<string, number>>({});
  const [copied, setCopied] = useState("");

  useEffect(() => {
    const load = () => { setBatches(read<Batch[]>(KEY, [])); setDone(read(DONE_KEY, {})); };
    load();
    window.addEventListener("cc-li-comments", load);
    window.addEventListener("storage", load);
    return () => { window.removeEventListener("cc-li-comments", load); window.removeEventListener("storage", load); };
  }, []);

  const toggle = (urn: string) => {
    const next = { ...done };
    if (next[urn]) delete next[urn]; else next[urn] = Date.now();
    setDone(next);
    try { localStorage.setItem(DONE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const copy = async (id: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(id); setTimeout(() => setCopied(""), 1500); } catch { /* clipboard blocked */ }
  };

  if (!batches.length) {
    return (
      <section>
        <h2 className="text-cream text-lg">Comment drafts</h2>
        <p className="mt-2 text-cream-dim">
          None yet. Load <span className="text-cream">extension/li-comments</span> in Chrome (chrome://extensions, Developer mode,
          Load unpacked), add Groq keys in its options, then scroll linkedin.com/feed and click the icon.
        </p>
      </section>
    );
  }

  const posts = batches.flatMap((b) => b.posts.map((p) => ({ ...p, batch: b })));
  const ready = posts.filter((p) => p.state === "ready");
  const left = ready.filter((p) => !done[p.urn]).length;
  const drafting = batches.some((b) => b.status === "drafting");

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-cream text-lg">
          Comment drafts <span className="text-cream-dim">({left} to post{drafting ? ", drafting…" : ""})</span>
        </h2>
        <span className="text-xs text-cream-dim">copy · open post · paste · edit · post. Nothing is posted for you.</span>
      </div>
      <ul className="mt-3 flex flex-col gap-4">
        {posts.map((p) => {
          const isDone = !!done[p.urn];
          return (
            <li key={p.batch.id + p.urn} className={`border-l-2 pl-3 ${isDone ? "border-cream-dim/30 opacity-50" : p.state === "error" ? "border-burgundy-bright" : "border-amber"}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-cream">
                  {p.author}{p.role && <span className="text-cream-dim"> · {p.role.slice(0, 80)}</span>}
                </p>
                <span className="flex gap-3 text-xs">
                  <a href={p.url} target="_blank" rel="noreferrer" className="text-amber hover:underline">open post</a>
                  {p.state === "ready" && (
                    <button type="button" onClick={() => toggle(p.urn)} className="text-cream-dim hover:text-cream">
                      {isDone ? "undo" : "mark posted"}
                    </button>
                  )}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-cream-dim">{p.text}</p>
              {p.state === "waiting" && <p className="mt-2 text-cream-dim">drafting…</p>}
              {p.state === "error" && <p className="mt-2 text-burgundy-bright">failed: {p.error}</p>}
              {p.state === "ready" && !isDone && (
                <div className="mt-2 flex flex-col gap-2">
                  {(p.options ?? []).map((o, i) => {
                    const id = `${p.urn}:${i}`;
                    return (
                      <div key={id} className={`rounded border p-2 ${i === p.pick ? "border-amber/60" : "border-cream-dim/20"}`}>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-cream-dim">[{o.type}]{i === p.pick && <span className="ml-1 text-amber">pick</span>}</span>
                          <button type="button" onClick={() => copy(id, o.text)} className="rounded bg-burgundy px-2 py-0.5 text-cream">
                            {copied === id ? "copied" : "copy"}
                          </button>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-cream">{o.text}</p>
                      </div>
                    );
                  })}
                  {p.why && <p className="text-xs text-cream-dim">why: {p.why}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
