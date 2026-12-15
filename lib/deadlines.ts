// Deadlines rail data layer — hard dates with countdowns, docked on the
// right edge of every tab.
//
// Three writers, one store:
//   - YOU add deadlines in the rail (localStorage).
//   - CLAUDE adds them in code via DEADLINE_SEED (same merge contract as
//     HANDOFF_SEED / PLAN_SEED — your done/edit state survives deploys).
//   - GOOGLE CLASSROOM coursework due dates arrive via the synced
//     public/status/classroom-deadlines.json (written by a scheduled GitHub
//     Action — scripts/classroom_sync.py) and merge in as `source:
//     "classroom"` items. Read via raw.githubusercontent like cc-usage.
//
// Deleting a seeded/synced deadline writes a `removed: true` tombstone so
// the next merge can't resurrect it.

import { MILESTONE_DATE } from "./day";
import { GH_OWNER } from "./pipelines";

export type DeadlineSource = "manual" | "seed" | "classroom";

export interface Deadline {
  id: string;
  title: string;
  /** YYYY-MM-DD the deadline lands on */
  date: string;
  note?: string;
  done: boolean;
  /** generated from code or sync, not hand-added */
  seeded?: boolean;
  source?: DeadlineSource;
  /** tombstone: user deleted a seeded/synced item */
  removed?: boolean;
}

const KEY = "revengine.command-center.deadlines.v1";

export const deadlineStore = {
  load(): Deadline[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(KEY);
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed) ? (parsed as Deadline[]) : [];
    } catch {
      return [];
    }
  },
  save(items: Deadline[]): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(KEY, JSON.stringify(items));
  },
};

// ── CLAUDE'S SIDE: hard external dates (newest concerns first) ───────────────
export const DEADLINE_SEED: Deadline[] = [
  {
    id: "dl:dental-sprint",
    title: "Dental outreach sprint: 8 DMs + 1 demo clip out",
    date: "2026-06-12",
    note: "Interim checkpoint toward the clinic-live milestone. Actions are in HANDOFFS; named target list stays in the private vault doc, not this public repo.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:worldcup",
    title: "World Cup kicks off — football autopilot uploading for real",
    date: "2026-06-11",
    note: "YT OAuth is the only step left (see HANDOFFS).",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:clinic-live",
    title: "Clinic pilot LIVE on its real number",
    date: MILESTONE_DATE,
    note: "Day-21 milestone — the single most important mover.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:ev-india",
    title: "Apply Emergent Ventures India (self-set)",
    date: "2026-08-10",
    note: "Rolling grant — trigger is client #1 live ~30 days. Ask = VayuVani toll-free line.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:iris-w1",
    title: "IRIS National Fair submission (window 1)",
    date: "2026-08-15",
    note: "Entry = HEART paper + clinic call data. Window 2 fallback Oct 15.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:spaceapps",
    title: "NASA Space Apps weekend — VayuVani v2",
    date: "2026-11-14",
    note: "Nov 14-15 2026 (verified 2026-10-08). Registration opened Aug 26: register before the weekend.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:iris-w2",
    title: "IRIS submission window 2 (fallback)",
    date: "2026-10-15",
    note: "Only matters if Aug 15 was missed.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:conrad-activation",
    title: "Conrad Challenge activation stage (expected)",
    date: "2026-10-30",
    note: "Mirrors the 2025-26 cycle — confirm when registration opens.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:diamond-concept",
    title: "Diamond Challenge concept due (5PM EST)",
    date: "2027-01-14",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:masason-open",
    title: "Masason Foundation 11th gen expected to open",
    date: "2027-01-15",
    note: "10th gen ran Jan 15 - Mar 3 2026. Apply with paper + revenue in hand.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:rise-close",
    title: "Rise application closes (EXPECTED — confirm)",
    date: "2027-01-31",
    note: "2027 cohort dates unannounced; historically closes late Jan. Check apply.risefortheworld.org from Sept 2026.",
    done: false,
    seeded: true,
    source: "seed",
  },
  {
    id: "dl:blueocean",
    title: "Blue Ocean Competition pitch due",
    date: "2027-02-21",
    done: false,
    seeded: true,
    source: "seed",
  },
  // ── College apps plan (2026-12-11): vault Deliverables/college-apps-countries-chances-deadlines-2026-12-11.md
  ...(
    [
      ["dl:nontrivial-priority", "Non-Trivial: priority deadline", "2026-12-15", "End of day IST, about 50 min, free. Source: non-trivial.org/faqs."],
      ["dl:ssp-asks", "SSP: teachers + transcript asked (self-set)", "2026-12-19", "One math or science teacher is required. Steps in HANDOFFS."],
      ["dl:nontrivial-final", "Non-Trivial: final deadline", "2027-01-04", "Only if you missed 15 Dec. Source: non-trivial.org/faqs."],
      ["dl:ssp-open", "SSP applications OPEN (8:30 PM IST)", "2027-01-04", "Closing date not posted yet: read it the moment this opens. Source: ssp.org/application."],
      ["dl:yygs-rd", "Yale Young Global Scholars closes, aid form included", "2027-01-06", "11:59 PM ET = 10:29 AM IST on 7 Jan. Only if flight + visa are covered. Source: globalscholars.yale.edu."],
      ["dl:nightcrew-publish", "nightcrew: publish ONE game publicly", "2027-01-15", "Not perfect: mobile works, no broken buttons, monetization on. Only shipped numbers count for apps."],
      ["dl:clinic-paid", "First PAYING clinic: invoice received", "2027-01-31", "Any amount, with an invoice. Targets live in the private vault doc."],
      ["dl:essay-storybank", "Essay story bank: 20 real moments", "2027-01-31", "Failures, arguments, things that changed your mind. Voice memos are fine."],
      ["dl:pearson-ask", "Ask DPS counselor: Pearson (U of T) nomination + US/intl plan", "2027-01-20", "Pearson needs a SCHOOL nomination (~Oct 9, 2027)."],
      ["dl:nightcrew-check", "nightcrew checkpoint: 5k visits, D1 retention 15%+", "2027-03-31", "Under 1k visits: fix thumbnail/icon/title first, not gameplay."],
      ["dl:sat-may-reg", "SAT May 1: registration closes", "2027-04-16", "Late reg until Apr 20. Verify on College Board."],
      ["dl:sat-may", "SAT attempt 1", "2027-05-01", "Score targets live in the private vault doc."],
      ["dl:mext", "MEXT 2028 application (estimated)", "2027-05-01", "Embassy of Japan India; last cycle closed May 25. Degree is Japanese-taught: decide first."],
      ["dl:clinic-kill", "Clinic checkpoint: decide main application story", "2027-05-31", "Rule is in the private vault doc."],
      ["dl:sat-jun", "SAT attempt 2 (reg closes May 21)", "2027-06-05", "Superscore. Aug 28 is a provisional backup."],
      ["dl:essay-draft1", "Common App essay: draft 1", "2027-06-15", "650 words. Two outside readers by Jul 15."],
      ["dl:nightcrew-good", "nightcrew 'good': 50k visits OR 2k Robux", "2027-06-30", "Stretch 100k visits by Aug 31."],
      ["dl:numbers-freeze", "Common App FINAL + numbers freeze", "2027-08-31", "Screenshot dashboards; activities list with numbers."],
      ["dl:pearson-nom", "Pearson school nomination (estimated)", "2027-10-09", "Student application ~Nov 6. Verify on future.utoronto.ca."],
      ["dl:oxford-ucas", "Oxford UCAS (estimated, only if doing UK)", "2027-10-15", "Reach Oxford form ~late Jan 2028."],
      ["dl:kaist-early", "KAIST early round: submit (estimated)", "2027-10-15", "Last cycle closed Oct 22. Regular round runs ~Nov 10 to Jan 14."],
      ["dl:mit-ea", "SUBMIT MIT Early Action (real deadline Nov 1)", "2027-10-25", "Never submit on deadline day."],
      ["dl:hku-imea", "HKU + IMEA scheme for Indian students: submit (estimated)", "2027-11-08", "Last cycle closed Nov 13; counsellor form Nov 20. Verify on admissions.hku.hk/IMEA."],
      ["dl:hkust-priority", "HKUST priority round: submit (estimated)", "2027-11-20", "Last cycle closed Nov 25. Verify on join.hkust.edu.hk."],
      ["dl:rd-supp", "All RD supplements final", "2027-12-15", "Harvard, Yale, Princeton, Brown, Dartmouth, Notre Dame, Amherst."],
      ["dl:rd-submit", "Submit US RD + NTU + NUS", "2027-12-28", "US RD due early Jan; NTU safe date Jan 20; NUS ~Feb 17. All estimated."],
    ] as const
  ).map(([id, title, date, note]): Deadline => ({ id, title, date, note, done: false, seeded: true, source: "seed" })),
];

// ── Classroom sync feed ──────────────────────────────────────────────────────
export const CLASSROOM_RAW_URL = `https://raw.githubusercontent.com/${GH_OWNER}/command-center/main/public/status/classroom-deadlines.json`;

export interface ClassroomFeed {
  ts: string;
  items: { id: string; title: string; course: string; date: string }[];
}

/** Map the synced Classroom feed into Deadline rows (ids prefixed `gc:` so
 *  done/tombstone state keys on the coursework id across refreshes). */
export function classroomToDeadlines(feed: ClassroomFeed): Deadline[] {
  if (!Array.isArray(feed?.items)) return [];
  return feed.items
    .filter((it) => it.id && it.date && it.title)
    .map((it) => ({
      id: `gc:${it.id}`,
      title: it.course ? `${it.course} — ${it.title}` : it.title,
      date: it.date,
      done: false,
      seeded: true,
      source: "classroom" as const,
    }));
}

// ── merge + helpers ──────────────────────────────────────────────────────────
/** Stored state wins by id; tombstones suppress; everything sorted by date. */
export function mergeDeadlines(stored: Deadline[], extra: Deadline[]): Deadline[] {
  const byId = new Map(stored.map((d) => [d.id, d]));
  const out: Deadline[] = [];
  for (const e of extra) {
    const s = byId.get(e.id);
    if (s) {
      byId.delete(e.id);
      // refresh title/date from the source, keep the user's done state
      if (!s.removed) out.push({ ...s, title: e.title, date: e.date, note: e.note ?? s.note });
      continue;
    }
    out.push(e);
  }
  for (const s of byId.values()) if (!s.removed) out.push(s);
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
}

/** Whole days from todayISO until the deadline (negative = overdue). */
export function daysLeft(dateISO: string, todayISO: string): number {
  const a = new Date(todayISO + "T00:00:00");
  const b = new Date(dateISO + "T00:00:00");
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}
