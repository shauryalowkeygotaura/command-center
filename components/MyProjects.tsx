"use client";

// How to explain each project out loud: a ten-second line, a flowchart you can
// tap, puzzles to work out before revealing, and the questions people ask.
// Words live in lib/myProjects.ts. Method borrowed from the `rederive` skill.

import { useState } from "react";
import { OPENERS, PROJECTS, Project, Step } from "@/lib/myProjects";

const H2 = "font-sans text-[17px] font-semibold text-cream";
const BODY = "max-w-[65ch] font-sans text-[15.5px] leading-relaxed text-cream";
const DIM = "max-w-[65ch] font-sans text-[14.5px] leading-relaxed text-cream-dim";

export function MyProjects() {
  const [openId, setOpenId] = useState<string | null>(null);
  const project = PROJECTS.find((p) => p.id === openId);
  function open(id: string | null) {
    setOpenId(id);
    window.scrollTo({ top: 0 });
  }
  if (project) return <Detail key={project.id} p={project} onBack={() => open(null)} />;

  return (
    <div>
      <p className={DIM}>
        Learn the short version of each one first. Then follow the flowchart and try the puzzles, so you can explain why it
        works and not only what it does.
      </p>
      <List title="Know these well" items={PROJECTS.filter((p) => p.main)} onOpen={open} />
      <List title="Good to have ready" items={PROJECTS.filter((p) => !p.main)} onOpen={open} />
      <h2 className={`${H2} mt-10`}>Before you talk to a professor</h2>
      <div className="mt-2 border-t border-line">
        {OPENERS.map((o) => <Reveal key={o.q} q={o.q} a={o.a} />)}
      </div>
    </div>
  );
}

function List({ title, items, onOpen }: { title: string; items: Project[]; onOpen: (id: string) => void }) {
  return (
    <>
      <h2 className={`${H2} mt-8`}>{title}</h2>
      <ul className="mt-2 border-t border-line">
        {items.map((p) => (
          <li key={p.id} className="border-b border-line">
            <button onClick={() => onOpen(p.id)} className="flex min-h-14 w-full items-center gap-4 py-3 text-left">
              <span className="min-w-0 flex-1">
                <span className="block font-sans text-[16px] font-semibold text-cream">{p.name}</span>
                <span className="block font-sans text-[14px] text-cream-dim">{p.what}</span>
              </span>
              <span aria-hidden className="text-cream-dim">→</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Detail({ p, onBack }: { p: Project; onBack: () => void }) {
  return (
    <div>
      <button onClick={onBack} className="min-h-11 font-sans text-[14px] text-cream-dim hover:text-cream">← My projects</button>
      <h1 className="mt-1 font-sans text-[26px] font-bold tracking-tight text-cream">{p.name}</h1>
      <p className="mt-1 font-sans text-[14px] text-cream-dim">{p.what}</p>
      {p.link && (
        <a
          href={p.link.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center font-sans text-[14px] text-cream underline decoration-line underline-offset-4 hover:text-amber"
        >
          {p.link.label}
        </a>
      )}

      <h2 className={`${H2} mt-6`}>In ten seconds</h2>
      <p className="mt-2 max-w-[52ch] font-sans text-[19px] leading-relaxed text-cream">{p.short}</p>

      <h2 className={`${H2} mt-8`}>If they want more</h2>
      <div className="mt-2 flex flex-col gap-3">{p.long.map((t) => <p key={t} className={BODY}>{t}</p>)}</div>

      <h2 className={`${H2} mt-8`}>How it works</h2>
      <Flow steps={p.flow} />

      <h2 className={`${H2} mt-10`}>Work it out yourself</h2>
      <p className={`${DIM} mt-1`}>Say your answer out loud before you look.</p>
      <div className="mt-2 border-t border-line">
        {p.puzzles.map((z) => <Reveal key={z.q} q={z.q} hint={z.hint} a={z.a} />)}
      </div>

      <h2 className={`${H2} mt-10`}>They might ask</h2>
      <div className="mt-2 border-t border-line">
        {p.asked.map((z) => <Reveal key={z.q} q={z.q} a={z.a} />)}
      </div>

      {p.proof && (
        <>
          <h2 className={`${H2} mt-10`}>Numbers to remember</h2>
          <ul className="mt-2 flex flex-col gap-1">{p.proof.map((t) => <li key={t} className={BODY}>{t}</li>)}</ul>
        </>
      )}

      <h2 className={`${H2} mt-10`}>Be careful with</h2>
      <p className={`${BODY} mt-2`}>{p.limits}</p>

      {p.words && (
        <>
          <h2 className={`${H2} mt-10`}>Words to know</h2>
          <dl className="mt-2 flex flex-col gap-3">
            {p.words.map((x) => (
              <div key={x.w}>
                <dt className="font-sans text-[15px] font-semibold text-cream">{x.w}</dt>
                <dd className={DIM}>{x.m}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  );
}

/** Top to bottom. A yes/no box continues down on yes; the no exit sits beside it. */
function Flow({ steps }: { steps: Step[] }) {
  return (
    <ol className="mt-3">
      {steps.map((s, i) => (
        <li key={s.t}>
          <div className="flex flex-col sm:flex-row sm:items-center">
            <div className={`w-full rounded-lg border bg-panel px-4 py-3 sm:w-[400px] sm:shrink-0 ${s.no ? "border-amber/60" : "border-line"}`}>
              <p className="font-sans text-[15.5px] font-semibold text-cream">{s.t}</p>
              <p className="mt-1 font-sans text-[14px] leading-relaxed text-cream-dim">{s.d}</p>
            </div>
            {s.no && (
              <div className="ml-6 flex items-center gap-2 pt-2 font-sans text-[14px] leading-snug sm:ml-0 sm:pt-0">
                <span aria-hidden className="hidden h-px w-5 bg-amber/60 sm:block" />
                <span className="shrink-0 font-semibold text-amber">No →</span>
                <span className="text-cream">{s.no}</span>
              </div>
            )}
          </div>
          {i < steps.length - 1 && (
            <div className="ml-6 flex h-9 items-center gap-2 font-sans text-[14px]">
              <span aria-hidden className={s.no ? "text-amber" : "text-cream-dim"}>↓</span>
              {s.no && <span className="font-semibold text-amber">Yes</span>}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

function Reveal({ q, hint, a }: { q: string; hint?: string; a: string }) {
  const [shown, setShown] = useState(0); // 0 question, 1 hint, 2 answer
  const step = shown === 0 && !hint ? 1 : shown;
  return (
    <div className="border-b border-line py-4">
      <p className={BODY}>{q}</p>
      <div aria-live="polite">
        {hint && step >= 1 && <p className={`${DIM} mt-2`}>Think about this: {hint}</p>}
        {step === 2 && <p className={`${BODY} mt-2 border-l-2 border-amber/60 pl-4`}>{a}</p>}
      </div>
      <button
        onClick={() => setShown(step === 2 ? 0 : step + 1)}
        className="mt-1 min-h-11 font-sans text-[14px] text-cream-dim underline decoration-line underline-offset-4 hover:text-amber"
      >
        {step === 2 ? "Hide" : step === 1 ? "Show the answer" : "Give me a hint"}
      </button>
    </div>
  );
}
