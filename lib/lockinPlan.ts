// Turns the ranked LOCK IN list into a day you can actually finish: a handful of
// picks that fit the time you have, everything else out of sight under "Later".
//
// Pure and type-only imports, so scripts/test_lockin_plan.mjs runs it directly.

import type { LockItem } from "./lockin";

export const BUDGETS = [
  { min: 30, label: "30 min" },
  { min: 60, label: "1 hour" },
  { min: 120, label: "2 hours" },
  { min: 240, label: "4 hours" },
];
export const DEFAULT_BUDGET = 120;
const MAX_PICKS = 5;
const MAX_PER_TRACK = 2; // one track can't eat the whole day

export type Needs = "phone" | "outside" | null;

/** What the task needs that you don't always have. */
export function needsOf(it: Pick<LockItem, "key" | "title">): Needs {
  if (it.key.startsWith("clinic:") || /^walk\b/i.test(it.title)) return "outside";
  if (it.key.startsWith("home:") || /^(cold )?call\b/i.test(it.title)) return "phone";
  return null;
}

/** Deadline pressure on top of the goal score. Due today and freshly overdue
 *  push up; something ignored for weeks sinks instead of nagging forever. */
export function urgencyFor(due: string | undefined, todayISO: string): number {
  if (!due) return 0;
  const late = Math.round((Date.parse(`${todayISO}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86_400_000);
  if (late < 0) return 0;
  return late === 0 ? 2 : Math.max(-3, 3 - Math.floor(late / 3));
}

export interface DayChoice {
  skip: string[]; // "Not today"
  pin: string | null; // pulled up by hand with "Do this now"
}

export interface DayPlan {
  picks: LockItem[]; // done ones stay, so ticking never pulls a new task in
  later: LockItem[];
  focus: LockItem | null;
}

export function planDay(
  ranked: LockItem[],
  isDone: (it: LockItem) => boolean,
  opts: { budget: number; phoneOpen: boolean; choice: DayChoice },
): DayPlan {
  const { budget, phoneOpen, choice } = opts;
  const pinned = ranked.find((it) => it.key === choice.pin);
  const picks: LockItem[] = pinned ? [pinned] : [];
  const perTrack: Record<string, number> = pinned ? { [pinned.track]: 1 } : {};
  let used = pinned?.minutes ?? 0;

  for (const it of ranked) {
    if (it === pinned || picks.length >= MAX_PICKS) continue;
    // Milestones (0 min) aren't tasks; errands only happen if you pin them.
    if (choice.skip.includes(it.key) || it.minutes === 0 || needsOf(it) === "outside") continue;
    if ((perTrack[it.track] ?? 0) >= MAX_PER_TRACK) continue;
    if (picks.length > 0 && used + it.minutes > budget) continue;
    picks.push(it);
    perTrack[it.track] = (perTrack[it.track] ?? 0) + 1;
    used += it.minutes;
  }

  // Calls first while the phone is here, last while it isn't.
  const open = picks.filter((it) => !isDone(it));
  const calls = open.filter((it) => needsOf(it) === "phone");
  const rest = open.filter((it) => needsOf(it) !== "phone");
  const order = phoneOpen ? [...calls, ...rest] : [...rest, ...calls];
  const focus = pinned && !isDone(pinned) ? pinned : (order[0] ?? null);

  return { picks, later: ranked.filter((it) => !picks.includes(it) && !isDone(it)), focus };
}
