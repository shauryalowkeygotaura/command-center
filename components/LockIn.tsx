"use client";

// LOCK IN tab: one task at a time. A focus card with a timer, the few picks that
// fit the time you have (lib/lockinPlan.ts), and everything else under "Later".
// Ticks + outcome boxes sync on their own and the 02:00 review reads them to
// build tomorrow; "backup copy" is only for when sync is down.
//
// Interaction details follow the interaction-craft skill: 44px hit targets,
// optimistic ticks with an undo toast, a hit stop per tick and a boss stop when
// the picks are cleared, all muted under prefers-reduced-motion.

import { useEffect, useMemo, useRef, useState } from "react";
import { isoDate } from "@/lib/day";
import { useToday } from "@/lib/useToday";
import { handoffStore } from "@/lib/lists";
import {
  LOCKIN,
  LockItem,
  LockState,
  Track,
  buildLockExport,
  buildLockIn,
  buildPrivate,
  brandQueueDay,
  projectedDate,
  lockStore,
  privateStore,
} from "@/lib/lockin";
import { DaySnapshot, applyEntries, mergeDays, mergeEntries, snapshotDay, toEntries } from "@/lib/lockinMerge";
import { findOrCreateLockinGist, loadSyncToken, pullLockin, pushLockin, verifyOwner } from "@/lib/lockinSync";
import { BUDGETS, DEFAULT_BUDGET, DayChoice, needsOf, planDay } from "@/lib/lockinPlan";
import { PhoneWindow, phoneWindow } from "@/lib/phoneWindow";
import { daylogEndpoint, pushDaylog, repliesFrom } from "@/lib/daylogRelay";

type SyncStatus = "off" | "syncing" | "synced" | "error";

const TRACK_STYLE: Record<Track, { label: string }> = {
  private: { label: "Non-neg" },
  clinic: { label: "Clinic" },
  seniors: { label: "Senior homes" },
  t20: { label: "T20 application" },
  brand: { label: "Brand" },
  handoff: { label: "Handoff" },
  systems: { label: "Systems" },
};

const UNDO_MS = 5000;

// Per-device view state: how long you have, what you skipped or pulled up today,
// and the running timer. Not synced: it describes this sitting, not the work.
const VIEW_KEY = "revengine.command-center.lockin.view.v1";
interface ViewState extends DayChoice {
  date: string;
  budget: number;
  timer: { key: string; startedAt: number; minutes: number } | null;
}

function loadView(today: string): ViewState {
  const fresh: ViewState = { date: today, budget: DEFAULT_BUDGET, skip: [], pin: null, timer: null };
  try {
    const v = JSON.parse(localStorage.getItem(VIEW_KEY) ?? "null") as Partial<ViewState> | null;
    if (!v) return fresh;
    const budget = BUDGETS.some((b) => b.min === v.budget) ? (v.budget as number) : DEFAULT_BUDGET;
    return v.date === today
      ? { ...fresh, budget, skip: Array.isArray(v.skip) ? v.skip : [], pin: v.pin ?? null, timer: v.timer ?? null }
      : { ...fresh, budget };
  } catch {
    return fresh;
  }
}

export function LockIn({ onOpenCalls }: { onOpenCalls: () => void }) {
  const [state, setState] = useState<LockState>({ done: {}, outcome: {} });
  const [handoffDone, setHandoffDone] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [privText, setPrivText] = useState("");
  const [editingPriv, setEditingPriv] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const [popKey, setPopKey] = useState<string | null>(null);
  const [boss, setBoss] = useState(false);
  const [undo, setUndo] = useState<{ key: string; title: string } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const today = useToday();
  const [view, setView] = useState<ViewState | null>(null);
  const [phone, setPhone] = useState<PhoneWindow>({ open: false, label: "" });
  // Gist sync (same PAT as INBOX). Off until a token has been pasted.
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("off");
  const syncRef = useRef<{ token: string; gist: string; ready: boolean; days: Record<string, DaySnapshot> }>({
    token: "",
    gist: "",
    ready: false,
    days: {},
  });
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const loaded = lockStore.load();
    setState(loaded);
    const token = loadSyncToken();
    if (token) {
      setSyncStatus("syncing");
      (async () => {
        try {
          await verifyOwner(token);
          const gist = await findOrCreateLockinGist(token);
          const remote = await pullLockin(token, gist);
          syncRef.current = { token, gist, ready: true, days: remote?.days ?? {} };
          // Functional update: a tick made while the pull was in flight wins
          // its own LWW stamp instead of being overwritten by `loaded`. Always a
          // fresh object, so the push effect below fires once on connect.
          setState((cur) => {
            const merged = applyEntries(cur, mergeEntries(toEntries(cur), remote?.entries ?? {}));
            lockStore.save(merged);
            return merged;
          });
          setSyncStatus("synced");
        } catch {
          setSyncStatus("error");
        }
      })();
    }
    setPrivText(privateStore.load());
    setHandoffDone(new Set(handoffStore.load().filter((h) => h.done).map((h) => h.id)));
    setMounted(true);
    return () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
  }, []);

  // New day: yesterday's skips, pin and timer don't carry over.
  useEffect(() => setView(loadView(today)), [today]);
  useEffect(() => {
    const check = () => setPhone(phoneWindow());
    check();
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, []);

  function patchView(p: Partial<ViewState>) {
    setView((v) => {
      if (!v) return v;
      const next = { ...v, ...p };
      try {
        localStorage.setItem(VIEW_KEY, JSON.stringify(next));
      } catch {
        /* private mode: lasts for this visit */
      }
      return next;
    });
  }

  const items = useMemo(
    () => (mounted ? [...buildPrivate(today, privText), ...buildLockIn(today, state, handoffDone)] : []),
    [mounted, today, state, handoffDone, privText],
  );

  // Debounced pull-merge-push whenever the list or its ticks change, so a
  // second device's edits are folded in rather than overwritten. Today's
  // snapshot (what the list showed) rides along for the vault-side review.
  useEffect(() => {
    const sync = syncRef.current;
    if (!mounted || !sync.ready) return;
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(async () => {
      setSyncStatus("syncing");
      try {
        const remote = await pullLockin(sync.token, sync.gist);
        const entries = mergeEntries(toEntries(state), remote?.entries ?? {});
        const days = mergeDays(mergeDays(sync.days, remote?.days ?? {}), {
          [today]: snapshotDay(items, state, new Date().toISOString()),
        });
        sync.days = days;
        await pushLockin(sync.token, sync.gist, { v: 1, entries, days });
        const merged = applyEntries(state, entries);
        if (JSON.stringify(merged.done) !== JSON.stringify(state.done) || JSON.stringify(merged.outcome) !== JSON.stringify(state.outcome)) {
          setState(merged);
          lockStore.save(merged);
        }
        setSyncStatus("synced");
      } catch {
        setSyncStatus("error");
      }
    }, 2500);
  }, [mounted, state, items, today]);

  // Day-log relay (no PAT needed): ticks, outcomes, today's snapshot and the
  // HANDOFFS replies go to Doppler via the KEYS passphrase, so the 02:00 review
  // reads what actually happened. Runs alongside the gist, not instead of it.
  const relayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [relayOk, setRelayOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!mounted || !daylogEndpoint().url) return;
    if (relayTimer.current) clearTimeout(relayTimer.current);
    relayTimer.current = setTimeout(async () => {
      const now = new Date().toISOString();
      try {
        await pushDaylog({
          entries: toEntries(state),
          days: { [today]: snapshotDay(items, state, now) },
          replies: repliesFrom(handoffStore.load(), now),
        });
        setRelayOk(true);
      } catch {
        setRelayOk(false);
      }
    }, 3000);
    return () => {
      if (relayTimer.current) clearTimeout(relayTimer.current);
    };
  }, [mounted, state, items, today]);

  function update(next: LockState) {
    setState(next);
    lockStore.save(next);
  }

  const stamped = (key: string) => ({ ...(state.stamps ?? {}), [key]: new Date().toISOString() });

  function setDone(it: LockItem, nowDone: boolean) {
    const done = { ...state.done };
    if (nowDone) done[it.key] = new Date().toISOString();
    else delete done[it.key];
    update({ ...state, done, stamps: stamped(it.key) });
    // A P1 handoff ticked here is ticked on the HANDOFFS tab too.
    if (it.track === "handoff") {
      const id = it.key.replace(/^handoff:/, "");
      const all = handoffStore.load();
      if (all.some((h) => h.id === id)) {
        handoffStore.save(all.map((h) => (h.id === id ? { ...h, done: nowDone } : h)));
      }
    }
    return done;
  }

  const isDone = (i: LockItem) => Boolean(state.done[i.key]);
  const plan = planDay(items.filter((i) => i.track !== "private"), isDone, {
    budget: view?.budget ?? DEFAULT_BUDGET,
    phoneOpen: phone.open,
    choice: view ?? { skip: [], pin: null },
  });

  function toggle(it: LockItem) {
    const nowDone = !state.done[it.key];
    const done = setDone(it, nowDone);
    if (!nowDone) return;
    if (view?.timer?.key === it.key) patchView({ timer: null });
    // Hit stop on the row; boss stop if that tick cleared today's picks.
    setPopKey(it.key);
    setTimeout(() => setPopKey((k) => (k === it.key ? null : k)), 260);
    if (it.track !== "private" && plan.picks.length > 0 && plan.picks.every((i) => done[i.key])) {
      setBoss(true);
      setTimeout(() => setBoss(false), 950);
    }
    // Undo instead of "are you sure": the row leaves Up next immediately.
    if (undoTimer.current) clearTimeout(undoTimer.current);
    setUndo({ key: it.key, title: it.title });
    undoTimer.current = setTimeout(() => setUndo(null), UNDO_MS);
  }

  function undoLast() {
    if (!undo) return;
    const it = items.find((i) => i.key === undo.key);
    if (it) setDone(it, false);
    setUndo(null);
  }

  function setOutcome(key: string, text: string) {
    const outcome = { ...state.outcome };
    if (text.trim() === "") delete outcome[key];
    else outcome[key] = text;
    update({ ...state, outcome, stamps: stamped(key) });
  }

  async function copyForClaude() {
    try {
      await navigator.clipboard.writeText(buildLockExport(today, items, state));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked (insecure context): nothing to copy into.
    }
  }

  if (!mounted || !view) return <SkeletonLockIn />;

  const day = brandQueueDay(state, today);
  const milestoneOn = projectedDate(state, today, 21);
  const privItems = items.filter((i) => i.track === "private");
  const { picks, later, focus } = plan;
  const thenList = picks.filter((i) => i !== focus);
  // Every tick of the day (private + ranked), newest first, for the corner sheet.
  const finishedItems = items
    .filter(isDone)
    .sort((x, y) => (state.done[y.key] ?? "").localeCompare(state.done[x.key] ?? ""));
  const picksDone = picks.filter(isDone).length;
  const minutesLeft = picks.filter((i) => !isDone(i)).reduce((s, i) => s + i.minutes, 0);
  const dateLine = new Date(today + "T00:00:00").toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const rowProps = (it: LockItem) => ({
    it,
    done: isDone(it),
    open: open === it.key,
    pop: popKey === it.key,
    outcome: state.outcome[it.key] ?? "",
    today,
    onToggle: () => toggle(it),
    onOpen: () => setOpen(open === it.key ? null : it.key),
    onOutcome: (t: string) => setOutcome(it.key, t),
    onFocus: () => {
      patchView({ pin: it.key, skip: view.skip.filter((k) => k !== it.key) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  });

  return (
    <div className={`mx-auto flex max-w-3xl flex-col gap-7 rounded-3xl pb-24 ${boss ? "cc-boss" : ""}`}>
      <header className="flex items-end justify-between gap-4 pt-2">
        <div className="min-w-0">
          <p className="font-sans text-[13px] text-cream-dim">{dateLine}</p>
          <h1 className="mt-1 font-sans text-[34px] font-bold leading-none tracking-tight text-cream">Lock In</h1>
        </div>
        <ProgressRing done={picksDone} total={picks.length} minutesLeft={minutesLeft} />
      </header>

      {/* ── How long have you got? Sets how many tasks show up ──── */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="How long do you have?">
        <span className="mr-1 font-sans text-[14px] text-cream-dim">I have</span>
        {BUDGETS.map((b) => (
          <button
            key={b.min}
            onClick={() => patchView({ budget: b.min })}
            aria-pressed={view.budget === b.min}
            className={`min-h-10 rounded-full border px-4 font-sans text-[13px] font-medium transition ${
              view.budget === b.min ? "border-amber bg-amber/10 text-amber" : "border-cream/15 text-cream hover:border-cream/40"
            }`}
          >
            {b.label}
          </button>
        ))}
      </div>

      {phone.open && (
        <div className="-mt-2 flex flex-wrap items-center justify-between gap-3 border-l-2 border-amber pl-4 font-sans text-[14px] text-cream">
          <span>You have your phone ({phone.label.replace("phone time · ", "")}). Make calls first.</span>
          <button onClick={onOpenCalls} className="min-h-10 rounded-full border border-cream/20 px-4 text-[13px] font-medium hover:border-amber hover:text-amber">
            Open call list
          </button>
        </div>
      )}

      {focus ? (
        <FocusCard
          key={focus.key}
          it={focus}
          today={today}
          phoneLabel={phone.open ? "" : phone.label}
          outcome={state.outcome[focus.key] ?? ""}
          timer={view.timer?.key === focus.key ? view.timer : null}
          onStart={() => patchView({ timer: { key: focus.key, startedAt: Date.now(), minutes: focus.minutes || 15 }, pin: focus.key })}
          onStop={() => patchView({ timer: null })}
          onExtend={() => view.timer && patchView({ timer: { ...view.timer, minutes: view.timer.minutes + 10 } })}
          onDone={() => toggle(focus)}
          onSkip={() =>
            patchView({
              skip: [...view.skip, focus.key],
              pin: view.pin === focus.key ? null : view.pin,
              timer: view.timer?.key === focus.key ? null : view.timer,
            })
          }
          onOutcome={(t) => setOutcome(focus.key, t)}
        />
      ) : (
        <div className="glass rounded-2xl px-6 py-9 font-sans">
          <p className="text-[24px] font-semibold text-cream">
            {picks.length ? "Everything you picked is done." : "Nothing left for today."}
          </p>
          <p className="mt-1 text-[14px] text-cream-dim">
            {later.length ? "Stop here, or choose more time above for more tasks." : "Come back tomorrow."}
          </p>
        </div>
      )}

      {thenList.length > 0 && (
        <Section title="Then">
          {thenList.map((it) => (
            <Row key={it.key} {...rowProps(it)} />
          ))}
        </Section>
      )}

      <DailyList
        items={privItems}
        isDone={isDone}
        popKey={popKey}
        editing={editingPriv}
        onToggle={toggle}
        onEdit={() => setEditingPriv((v) => !v)}
      />
      {editingPriv && (
        <PrivateEditor
          initial={privText}
          onSave={(t) => {
            setPrivText(t);
            privateStore.save(t);
            setEditingPriv(false);
          }}
        />
      )}

      {later.length > 0 && (
        <Fold title="Later" count={later.length}>
          <div className="glass divide-y divide-cream/[0.06] overflow-hidden rounded-2xl">
            {later.map((it) => (
              <Row key={it.key} {...rowProps(it)} note={view.skip.includes(it.key) ? "not today" : undefined} />
            ))}
          </div>
        </Fold>
      )}

      <Fold title="The bigger picture">
        <div className="px-1 font-sans text-[14px] leading-relaxed text-cream">
          {LOCKIN.vision && (
            <p>
              <span className="text-cream-dim">{LOCKIN.vision.title}: </span>
              {LOCKIN.vision.lines.join(", ")}.
            </p>
          )}
          <p className="mt-2">
            <span className="text-cream-dim">30-day reel plan: </span>
            {day === null ? "all 30 done." : `day ${day}.`}
            {milestoneOn && ` At one a day, day 21 lands on ${milestoneOn.slice(8)}/${milestoneOn.slice(5, 7)}: ${LOCKIN.milestone.label}.`}
          </p>
        </div>
      </Fold>

      <div className="flex flex-wrap items-center gap-3 px-1 font-sans text-[12px] text-cream-dim">
        {syncStatus !== "off" && (
          <span className={syncStatus === "error" ? "text-[#e08a95]" : ""}>
            {syncStatus === "synced" ? "Synced" : syncStatus === "syncing" ? "Syncing…" : "Sync failed"}
          </span>
        )}
        {relayOk !== null && (
          <span className={relayOk ? "" : "text-[#e08a95]"}>
            {relayOk ? "Tonight's review has this" : "Couldn't reach tonight's review"}
          </span>
        )}
        <button
          onClick={copyForClaude}
          title="Only needed if syncing fails: copies today's list to paste to Claude"
          className="min-h-9 underline decoration-dotted underline-offset-4 hover:text-amber"
        >
          {copied ? "Copied" : "Backup copy"}
        </button>
      </div>

      {/* ── Finished: corner button + sheet, every tick of the day is
          one tap from being undone, long after the 5s toast is gone ─── */}
      {finishedItems.length > 0 && (
        <div className="fixed bottom-5 right-4 z-30 flex flex-col items-end gap-2">
          {showDone && (
            <div className="cc-toast max-h-[60vh] w-[min(360px,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-cream/10 bg-panel py-2 shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
              <p className="px-4 pb-1 pt-1 font-sans text-[12px] font-semibold uppercase tracking-wide text-cream-dim">
                Finished today
              </p>
              {finishedItems.map((it) => (
                <div key={it.key} className="border-t border-cream/[0.06] px-4 py-2">
                 <div className="flex min-h-11 items-center gap-3">
                  <span className="min-w-0 flex-1 truncate font-sans text-[13.5px] text-cream-dim line-through decoration-cream-dim/40">
                    {it.title}
                  </span>
                  <button
                    onClick={() => setDone(it, false)}
                    className="min-h-9 shrink-0 rounded-full bg-cream/10 px-3 font-sans text-[12px] font-semibold text-amber transition hover:bg-cream/20"
                  >
                    Untick
                  </button>
                 </div>
                 {it.track !== "private" && (
                   <input
                     defaultValue={state.outcome[it.key] ?? ""}
                     onBlur={(e) => setOutcome(it.key, e.target.value)}
                     placeholder="What happened? (one line)"
                     className="mb-1 min-h-9 w-full rounded-lg border border-cream/10 bg-ink/40 px-3 font-sans text-[13px] text-cream placeholder:text-cream-dim/70 focus:border-amber/60 focus:outline-none"
                   />
                 )}
                </div>
              ))}
            </div>
          )}
          <button
            onClick={() => setShowDone((v) => !v)}
            aria-expanded={showDone}
            className="glass flex min-h-11 items-center gap-2 rounded-full pl-3 pr-4 font-sans text-[13px] font-semibold text-cream transition hover:text-amber active:translate-y-px"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-amber text-[12px] font-bold tabular-nums text-ink">
              {finishedItems.length}
            </span>
            {showDone ? "Close" : "Finished"}
          </button>
        </div>
      )}

      {/* ── Undo toast, in context, 5s ───────────────────────── */}
      {undo && !showDone && (
        <div
          role="status"
          className="cc-toast glass fixed bottom-20 left-1/2 z-30 flex max-w-[92vw] -translate-x-1/2 items-center gap-4 rounded-full py-2 pl-5 pr-2 font-sans text-[13px] text-cream"
        >
          <span className="truncate">Done: {undo.title}</span>
          <button
            onClick={undoLast}
            className="min-h-9 rounded-full bg-cream/10 px-4 font-semibold text-amber transition hover:bg-cream/20"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}

// ── pieces ──────────────────────────────────────────────────────────────────

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex min-h-9 items-center justify-between gap-2 px-1">
        <h2 className="font-sans text-[15px] font-semibold text-cream">{title}</h2>
        {action}
      </div>
      <div className="glass divide-y divide-cream/[0.06] overflow-hidden rounded-2xl">{children}</div>
    </section>
  );
}

function Fold({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  return (
    <section>
      <button
        onClick={() => setOn((v) => !v)}
        aria-expanded={on}
        className="flex min-h-11 items-center gap-2 px-1 font-sans text-[15px] font-semibold text-cream hover:text-amber"
      >
        <Chevron open={on} />
        {title}
        {count !== undefined && <span className="font-normal tabular-nums text-cream-dim">{count}</span>}
      </button>
      {on && <div className="mt-2">{children}</div>}
    </section>
  );
}

/** The one task to do, with a timer. Shows the first steps, not the whole brief. */
function FocusCard({ it, today, phoneLabel, outcome, timer, onStart, onStop, onExtend, onDone, onSkip, onOutcome }: {
  it: LockItem;
  today: string;
  phoneLabel: string;
  outcome: string;
  timer: { startedAt: number; minutes: number } | null;
  onStart: () => void;
  onStop: () => void;
  onExtend: () => void;
  onDone: () => void;
  onSkip: () => void;
  onOutcome: (t: string) => void;
}) {
  const [all, setAll] = useState(false);
  const steps = it.how.filter((h) => h.trim());
  const shown = all ? it.how.join("\n") : steps.slice(0, 3).join("\n");
  const btn = "min-h-11 rounded-full px-5 font-sans text-[14px] font-semibold transition active:translate-y-px";
  return (
    <section className="glass glass-tint rounded-2xl px-5 py-5 sm:px-7 sm:py-6">
      <p className="font-sans text-[13px] font-medium text-amber">Do this now</p>
      <h2 className="mt-1.5 font-sans text-[22px] font-semibold leading-snug text-cream">{it.title}</h2>
      <p className="mt-2 flex flex-wrap gap-x-3 font-sans text-[13px] text-cream-dim">
        <span>{TRACK_STYLE[it.track].label}</span>
        {it.minutes > 0 && <span>{it.minutes} min</span>}
        {it.due && <DueText due={it.due} today={today} />}
        {needsOf(it) === "phone" && phoneLabel && <span className="text-amber">needs your phone ({phoneLabel})</span>}
      </p>
      {it.why && <p className="mt-3 font-sans text-[14px] leading-relaxed text-cream">{it.why}</p>}
      {steps.length > 0 && (
        <div className="mt-4 whitespace-pre-wrap break-words rounded-xl bg-ink/60 px-4 py-3 font-sans text-[13.5px] leading-relaxed text-cream">
          {shown}
        </div>
      )}
      {all && (
        <textarea
          defaultValue={outcome}
          onBlur={(e) => onOutcome(e.target.value)}
          placeholder="What happened? Who you spoke to, what they said, what's next"
          rows={2}
          className="mt-3 w-full rounded-xl border border-cream/10 bg-ink/40 px-3 py-2 font-sans text-[13px] text-cream placeholder:text-cream-dim/70 focus:border-amber/60 focus:outline-none"
        />
      )}
      <button onClick={() => setAll((v) => !v)} className="mt-1 min-h-11 font-sans text-[13px] text-cream-dim underline underline-offset-4 hover:text-cream">
        {all ? "Show less" : steps.length > 3 ? `Show all ${steps.length} steps` : "Add a note"}
      </button>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {timer ? (
          <>
            <Countdown timer={timer} />
            <button onClick={onDone} className={`${btn} bg-amber text-ink hover:brightness-110`}>Done</button>
            <button onClick={onExtend} className={`${btn} border border-cream/20 text-cream hover:border-cream/50`}>+10 min</button>
            <button onClick={onStop} className={`${btn} text-cream-dim hover:text-cream`}>Stop timer</button>
          </>
        ) : (
          <>
            <button onClick={onStart} className={`${btn} bg-amber text-ink hover:brightness-110`}>
              Start {it.minutes || 15} min
            </button>
            <button onClick={onDone} className={`${btn} border border-cream/20 text-cream hover:border-cream/50`}>Done</button>
            <button onClick={onSkip} className={`${btn} text-cream-dim hover:text-cream`}>Not today</button>
          </>
        )}
      </div>
    </section>
  );
}

function Countdown({ timer }: { timer: { startedAt: number; minutes: number } }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const left = Math.round((timer.startedAt + timer.minutes * 60_000 - now) / 1000);
  const abs = Math.abs(left);
  return (
    <span role="timer" className={`mr-2 font-mono text-[26px] font-bold tabular-nums ${left < 0 ? "text-[#e08a95]" : "text-cream"}`}>
      {left < 0 && "+"}
      {Math.floor(abs / 60)}:{String(abs % 60).padStart(2, "0")}
      {left < 0 && <span className="ml-2 font-sans text-[13px] font-medium">over</span>}
    </span>
  );
}

function DueText({ due, today }: { due: string; today: string }) {
  if (due === today) return <span className="text-amber">due today</span>;
  const days = Math.round((Date.parse(today) - Date.parse(due)) / 86_400_000);
  return <span className="text-amber">{days} day{days === 1 ? "" : "s"} late</span>;
}

/** Daily rules as tap-to-tick chips. An item with steps opens them below. */
function DailyList({ items, isDone, popKey, editing, onToggle, onEdit }: {
  items: LockItem[];
  isDone: (i: LockItem) => boolean;
  popKey: string | null;
  editing: boolean;
  onToggle: (i: LockItem) => void;
  onEdit: () => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const groups = [...new Set(items.map((i) => i.group ?? "Non-negotiables"))];
  const opened = items.find((i) => i.key === openKey);
  return (
    <section>
      <div className="flex min-h-11 items-center justify-between px-1">
        <h2 className="font-sans text-[15px] font-semibold text-cream">
          Every day{" "}
          <span className="font-normal tabular-nums text-cream-dim">
            {items.filter(isDone).length} of {items.length}
          </span>
        </h2>
        <button onClick={onEdit} className="min-h-11 px-2 font-sans text-[13px] text-cream-dim hover:text-amber">
          {editing ? "Close" : "Edit"}
        </button>
      </div>
      {groups.map((g) => (
        <div key={g} className="mb-3">
          <p className="mb-1.5 px-1 font-sans text-[13px] text-cream-dim">{g}</p>
          <div className="flex flex-wrap gap-2">
            {items.filter((i) => (i.group ?? "Non-negotiables") === g).map((i) => {
              const done = isDone(i);
              return (
                <span
                  key={i.key}
                  className={`inline-flex max-w-full items-stretch overflow-hidden rounded-xl border ${
                    done ? "border-amber/50 bg-amber/10" : "border-cream/15 bg-panel"
                  } ${popKey === i.key ? "cc-hit" : ""}`}
                >
                  <button
                    onClick={() => onToggle(i)}
                    aria-pressed={done}
                    className={`min-h-11 px-3.5 text-left font-sans text-[13.5px] ${done ? "text-amber" : "text-cream hover:text-amber"}`}
                  >
                    {done && "✓ "}
                    {i.title}
                  </button>
                  {i.how.length > 0 && (
                    <button
                      onClick={() => setOpenKey(openKey === i.key ? null : i.key)}
                      aria-expanded={openKey === i.key}
                      aria-label={`steps for ${i.title}`}
                      className="grid min-w-10 place-items-center border-l border-cream/10 text-cream-dim hover:text-cream"
                    >
                      <Chevron open={openKey === i.key} />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
          {opened && (opened.group ?? "Non-negotiables") === g && (
            <div className="mt-2 whitespace-pre-wrap rounded-xl bg-panel px-4 py-3 font-sans text-[13.5px] leading-relaxed text-cream">
              {opened.how.join("\n")}
            </div>
          )}
        </div>
      ))}
      {items.length === 0 && (
        <p className="px-1 font-sans text-[13px] text-cream-dim">Nothing here. Press Edit to add your daily rules.</p>
      )}
    </section>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 12 12"
      className={`h-3 w-3 shrink-0 transition-transform duration-200 ${open ? "rotate-90" : ""}`}
      aria-hidden
    >
      <path d="M4 2l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ProgressRing({ done, total, minutesLeft }: { done: number; total: number; minutesLeft: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const pct = total ? done / total : 0;
  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <div className="relative h-[76px] w-[76px]">
        <svg viewBox="0 0 76 76" className="h-full w-full -rotate-90">
          <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(240,228,204,0.08)" strokeWidth="7" />
          <circle
            cx="38"
            cy="38"
            r={r}
            fill="none"
            stroke="url(#lockin-ring)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ transition: "stroke-dashoffset 500ms cubic-bezier(0.2,0.8,0.2,1)" }}
          />
          <defs>
            <linearGradient id="lockin-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#9a3f4a" />
              <stop offset="100%" stopColor="#ff7a1a" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 grid place-items-center">
          <span className="font-sans text-[17px] font-bold tabular-nums text-cream">
            {done}
            <span className="text-[12px] font-medium text-cream-dim">/{total}</span>
          </span>
        </div>
      </div>
      <span className="font-sans text-[12px] tabular-nums text-cream-dim">{minutesLeft} min left</span>
    </div>
  );
}

function Row({
  it,
  done,
  open,
  pop,
  outcome,
  today,
  onToggle,
  onOpen,
  onOutcome,
  onFocus,
  note,
}: {
  it: LockItem;
  done: boolean;
  open: boolean;
  pop: boolean;
  outcome: string;
  today: string;
  onToggle: () => void;
  onOpen: () => void;
  onOutcome: (t: string) => void;
  onFocus: () => void;
  note?: string;
}) {
  const ts = TRACK_STYLE[it.track];
  const needs = needsOf(it);
  return (
    <div>
      <div className="flex items-start">
        {/* 44px hit area around a 22px squircle (round would read as a radio button) */}
        <button
          aria-label={done ? "mark not done" : "mark done"}
          onClick={onToggle}
          className="grid h-11 w-11 shrink-0 place-items-center"
        >
          <span
            className={`grid h-[22px] w-[22px] place-items-center rounded-[7px] border-[1.5px] transition-colors duration-150 ${
              done ? "border-amber bg-amber text-ink" : "border-cream-dim/70"
            } ${pop ? "cc-hit" : ""}`}
          >
            {done && (
              <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden>
                <path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        </button>

        <button
          onClick={onOpen}
          aria-expanded={open}
          className={`flex min-h-11 min-w-0 flex-1 items-start gap-3 py-2.5 pb-3 pr-4 text-left`}
        >
          <span className="min-w-0 flex-1">
            <span
              className={`block font-sans text-[15px] leading-snug ${
                done ? "text-cream-dim line-through decoration-cream-dim/50" : "text-cream"
              }`}
            >
              {it.title}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-x-3 font-sans text-[12.5px] text-cream-dim">
              <span>{ts.label}</span>
              {it.minutes > 0 && <span>{it.minutes} min</span>}
              {it.due && <DueText due={it.due} today={today} />}
              {needs && <span>{needs === "phone" ? "needs your phone" : "needs you to go out"}</span>}
              {note && <span>{note}</span>}
            </span>
          </span>
          <span className="mt-1 text-cream-dim">
            <Chevron open={open} />
          </span>
        </button>
      </div>

      <div className="cc-expand" data-open={open} inert={!open}>
          <div>
            <div className="ml-11 mr-4 flex flex-col gap-3 pb-4">
              {it.how.length > 0 && (
                <div className="whitespace-pre-wrap rounded-xl bg-ink/60 px-3.5 py-3 font-sans text-[13px] leading-relaxed text-cream">
                  {it.how.join("\n")}
                </div>
              )}
              <textarea
                defaultValue={outcome}
                onBlur={(e) => onOutcome(e.target.value)}
                placeholder="What happened? Who you spoke to, what they said, what's next"
                rows={2}
                className="w-full rounded-xl border border-cream/10 bg-ink/40 px-3 py-2 font-sans text-[13px] text-cream placeholder:text-cream-dim/50 focus:border-amber/60 focus:outline-none"
              />
              {!done && (
                <button
                  onClick={onFocus}
                  className="min-h-11 self-start rounded-full border border-cream/20 px-5 font-sans text-[13px] font-semibold text-cream hover:border-amber hover:text-amber"
                >
                  Do this now
                </button>
              )}
            </div>
          </div>
      </div>
    </div>
  );
}

// Skeleton instead of a blank-then-pop: teaches the layout before data lands.
function SkeletonLockIn() {
  return (
    <div className="mx-auto flex max-w-3xl animate-pulse flex-col gap-7 motion-reduce:animate-none" aria-busy>
      <div className="flex items-end justify-between pt-2">
        <div className="flex flex-col gap-2">
          <div className="h-3 w-48 rounded bg-cream/10" />
          <div className="h-8 w-32 rounded bg-cream/10" />
        </div>
        <div className="h-[76px] w-[76px] rounded-full bg-cream/10" />
      </div>
      {[3, 1, 5].map((n, i) => (
        <div key={i} className="glass flex flex-col gap-4 rounded-2xl p-4">
          {Array.from({ length: n }).map((_, j) => (
            <div key={j} className="h-4 w-3/4 rounded bg-cream/10" />
          ))}
        </div>
      ))}
    </div>
  );
}

// Paste-in editor for private items. Text lives in this browser's
// localStorage only: never committed, never synced, never sent to Claude.
function PrivateEditor({ initial, onSave }: { initial: string; onSave: (t: string) => void }) {
  const [text, setText] = useState(initial);
  const [fileErr, setFileErr] = useState("");

  // Read a local .md/.txt straight into the box. The file never leaves this
  // browser: FileReader only, no upload.
  function loadFile(f: File | undefined) {
    if (!f) return;
    setFileErr("");
    if (f.size > 200_000) {
      setFileErr("That file is over 200 KB, pick the private list .md.");
      return;
    }
    const r = new FileReader();
    r.onload = () => setText(String(r.result ?? ""));
    r.onerror = () => setFileErr("Could not read that file.");
    r.readAsText(f);
  }

  return (
    <section className="glass rounded-2xl px-5 py-4">
      <p className="font-sans text-[12.5px] leading-snug text-cream-dim">
        <span className="font-semibold text-amber">Private</span> · stays in this browser only: not on the public site,
        not synced to other devices. One item per &quot;- &quot; line, indented lines under it are its how-to.
        Optional: &quot;| 20&quot; = minutes, &quot;@tue @sat&quot; = only those days, &quot;## Heading&quot; = a
        new section.
      </p>
      <label className="mt-3 inline-flex min-h-9 cursor-pointer items-center rounded-full border border-cream/15 px-4 font-sans text-[13px] text-cream transition hover:border-amber/60 hover:text-amber">
        Load from file
        <input
          type="file"
          accept=".md,.txt,text/markdown,text/plain"
          className="sr-only"
          onChange={(e) => loadFile(e.target.files?.[0])}
        />
      </label>
      {fileErr && <p className="mt-2 font-sans text-[12px] text-[#e08a95]">{fileErr}</p>}
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={12}
        placeholder={[
          "- Morning formula + Wim Hof + 10 min wall stare | 20",
          "    read MORNING FORMULA.md out loud",
          "- Upper A @tue | 75",
          "    pulldown 2x4-8, cable lateral raise 2x8-12",
          "- 25 cold calls | 90",
        ].join("\n")}
        className="mt-3 w-full rounded-xl border border-cream/10 bg-ink/50 px-3 py-2 font-mono text-[12px] text-cream placeholder:text-cream-dim/40 focus:border-amber/60 focus:outline-none"
      />
      <button
        onClick={() => onSave(text)}
        className="mt-3 min-h-10 rounded-full bg-amber px-5 font-sans text-[13px] font-semibold text-ink transition hover:brightness-110 active:translate-y-px"
      >
        Save private list
      </button>
    </section>
  );
}
