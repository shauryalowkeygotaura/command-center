"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Task, Lane, LANES } from "@/lib/types";
import { isoDate } from "@/lib/day";
import { useToday } from "@/lib/useToday";
import { store } from "@/lib/storage";
import { buildSeedTasks } from "@/lib/seed";
import { rolloverIncompleteTasks, mergeSeed } from "@/lib/rollover";
import { StatusBar } from "./StatusBar";
import { CallList } from "./CallList";
import { LeadList } from "./LeadList";
import { PipelineOps } from "./PipelineOps";
import { ReelStudio } from "./ReelStudio";
import { Checklist } from "./Checklist";
import { HabitTracker } from "./HabitTracker";
import { KeysPanel } from "./KeysPanel";
import { OutreachSends } from "./OutreachSends";
import { Planner } from "./Planner";
import { SkillTree } from "./SkillTree";
import { KaunReports } from "./KaunReports";
import { OutreachDesk } from "./OutreachDesk";
import { LockIn } from "./LockIn";
import { DeadlineRail } from "./DeadlineRail";
import { LiveCalls } from "./LiveCalls";
import { lifeStore, handoffStore, inboxStore, HANDOFF_SEED } from "@/lib/lists";

// Section groups surfaced as a sticky tab bar so the board stops being one
// long scroll. Only the active group mounts at a time.
const TABS = [
  { id: "lockin", label: "LOCK IN" },
  { id: "planner", label: "PLANNER" },
  { id: "skills", label: "SKILL TREE" },
  { id: "calls", label: "CALL LIST" },
  { id: "live", label: "LIVE CALLS" },
  { id: "leads", label: "LEADS" },
  { id: "pipelines", label: "PIPELINES" },
  { id: "studio", label: "STUDIO" },
  { id: "desk", label: "DESK" },
  { id: "kaun", label: "KAUN" },
  { id: "drops", label: "INBOX · KEYS" },
  { id: "handoffs", label: "HANDOFFS" },
  { id: "life", label: "TO DOS · HABITS" },
] as const;
type TabId = (typeof TABS)[number]["id"];
const TAB_KEY = "cc.activeTab.v1";

export function Board() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<TabId>("lockin");
  const today = useToday();

  // Load → roll over yesterday's loose ends → seed today → persist.
  // Also restore the last-viewed tab (kept out of initial render to avoid a
  // hydration mismatch on the static export).
  useEffect(() => {
    const loaded = store.load();
    const rolled = rolloverIncompleteTasks(loaded, today);
    const merged = mergeSeed(rolled, buildSeedTasks(today));
    setTasks(merged);

    // Lock-in mode: every visit opens on LOCK IN. The last-viewed tab is
    // still saved, it is just no longer restored on load.

    setMounted(true);
  }, [today]);

  // Deep link: #desk-linkedin opens DESK on its LinkedIn view (used by the
  // LI comment drafts extension when drafts land).
  useEffect(() => {
    const go = () => {
      const m = location.hash.match(/^#desk-(\w+)$/);
      if (!m) return;
      try { localStorage.setItem("cc.desk.view.v1", m[1]); } catch { /* ignore */ }
      setTab("desk");
      window.dispatchEvent(new CustomEvent("cc-desk-view", { detail: m[1] }));
    };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);

  function selectTab(id: TabId) {
    setTab(id);
    try {
      localStorage.setItem(TAB_KEY, id);
    } catch {
      /* private mode / quota — tab just won't persist */
    }
  }

  // Persist on every change (but not the empty pre-mount state).
  useEffect(() => {
    if (mounted) store.save(tasks);
  }, [tasks, mounted]);

  const todays = useMemo(
    () => tasks.filter((t) => t.dueDate === today),
    [tasks, today],
  );
  const doneCount = todays.filter((t) => t.done).length;

  function update(id: string, patch: Partial<Task>) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }
  function remove(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }
  function add(lane: Lane, title: string) {
    const clean = title.trim();
    if (!clean) return;
    setTasks((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: clean,
        lane,
        done: false,
        createdAt: new Date().toISOString(),
        dueDate: today,
      },
    ]);
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Date text renders after mount only: the static export bakes the BUILD
          date into the HTML, which mismatched the real date on hydration. */}
      {mounted ? <StatusBar todayISO={today} /> : <div className="h-[73px] bg-burgundy/20" aria-hidden />}

      {mounted && (
        <TabNav
          tab={tab}
          onSelect={selectTab}
        />
      )}

      <main
        className={`mx-auto w-full flex-1 px-4 py-6 ${
          tab === "skills" ? "max-w-none" : "max-w-6xl"
        }`}
      >
        {!mounted ? (
          <p className="font-mono text-sm text-cream-dim">loading board…</p>
        ) : (
          <>
            {tab === "lockin" && <LockIn />}

            {/* Planner reads tasks through props and toggles via update() —
                Board owns the task store; a second writer would clobber it. */}
            {tab === "planner" && (
              <Planner
                today={today}
                tasks={tasks}
                onToggleTask={(id, done) => update(id, { done })}
              />
            )}

            {tab === "skills" && <SkillTree />}

            {tab === "pipelines" && <PipelineOps />}

            {tab === "studio" && <ReelStudio />}

            {tab === "desk" && <OutreachDesk />}

            {tab === "kaun" && <KaunReports />}

            {tab === "calls" && <CallList today={today} />}

            {tab === "live" && <LiveCalls />}

            {tab === "leads" && (
              <div className="flex flex-col gap-6">
                <OutreachSends />
                <LeadList />
              </div>
            )}

            {tab === "drops" && (
              <div className="flex flex-col gap-6">
                <Checklist
                  title="INBOX · DROP IDEAS"
                  store={inboxStore}
                  placeholder="+ drop an idea or task for Claude to file"
                  emptyText="Drop raw ideas here. They sync to every device + the vault cron files them into Inbox/ + todos automatically."
                  exportForClaude
                  sync
                />
                <KeysPanel />
              </div>
            )}

            {/* Single source of truth for handoffs: HANDOFF_SEED (lib/lists.ts)
                rendered ONLY here. The old HandoffCards component kept its own
                hardcoded list + separate localStorage key and silently drifted
                from the seed — consolidated 2026-07-03. */}
            {tab === "handoffs" && (
              <Checklist
                title="HANDOFFS · CLAUDE → YOU"
                store={handoffStore}
                seed={HANDOFF_SEED}
                placeholder="+ add your own note"
                emptyText="Things only you can do for me show up here."
                replies
                phoneFilter
              />
            )}

            {tab === "life" && (
              <div className="flex flex-col gap-5">
                <HabitTracker />
                <Checklist
                  title="TO DOS"
                  store={lifeStore}
                  placeholder="+ add a real-life to-do"
                  emptyText="Your personal real-life to-dos go here. Type below to add."
                />
              </div>
            )}
          </>
        )}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-3 text-right font-mono text-[10px] text-cream-dim/60">
        build {process.env.NEXT_PUBLIC_BUILD_STAMP ?? "dev"}
      </footer>

      {/* deadlines rail rides the right edge of EVERY tab */}
      {mounted && <DeadlineRail today={today} />}
    </div>
  );
}

function TabNav({
  tab,
  onSelect,
}: {
  tab: TabId;
  onSelect: (id: TabId) => void;
}) {
  return (
    <nav className="sticky top-0 z-20 border-b border-line bg-ink/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-3 py-2 font-mono text-xs">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              onClick={() => onSelect(t.id)}
              aria-current={active ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 transition ${
                active
                  ? "bg-burgundy font-bold text-cream"
                  : "text-cream-dim hover:bg-panel-2 hover:text-cream"
              }`}
            >
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function LaneColumn({
  label,
  accent,
  tasks,
  onToggle,
  onEdit,
  onDelete,
  onAdd,
}: {
  lane: Lane;
  label: string;
  accent: string;
  tasks: Task[];
  onToggle: (id: string, done: boolean) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onAdd: (title: string) => void;
}) {
  const done = tasks.filter((t) => t.done).length;
  return (
    <section className="hud flex flex-col rounded-lg border border-line bg-panel">
      <div
        className="flex items-center justify-between border-b border-line px-3 py-2 font-mono text-sm font-bold"
        style={{ color: accent }}
      >
        <span>{label}</span>
        <span className="tabular-nums text-cream-dim">
          {done}/{tasks.length}
        </span>
      </div>

      <ul className="flex-1 space-y-1 p-2">
        {tasks.length === 0 && (
          <li className="px-2 py-3 font-mono text-xs text-cream-dim">
            nothing queued
          </li>
        )}
        {tasks.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            onToggle={onToggle}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </ul>

      <AddTaskForm onAdd={onAdd} />
    </section>
  );
}

function TaskRow({
  task,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  onToggle: (id: string, done: boolean) => void;
  onEdit: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  function commit() {
    onEdit(task.id, draft.trim() || task.title);
    setEditing(false);
  }

  return (
    <li className="group rounded px-2 py-1.5 hover:bg-panel-2">
      <div className="flex items-start gap-2">
        <button
          aria-label={task.done ? "mark not done" : "mark done"}
          onClick={() => onToggle(task.id, !task.done)}
          className={`mt-0.5 font-mono text-sm leading-none ${
            task.done ? "text-burgundy-bright" : "text-cream-dim"
          }`}
        >
          {task.done ? "[x]" : "[ ]"}
        </button>

        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") setEditing(false);
            }}
            className="flex-1 rounded border border-line bg-ink px-1.5 py-0.5 font-sans text-sm text-cream outline-none focus:border-burgundy-bright"
          />
        ) : (
          <button
            onDoubleClick={() => {
              setDraft(task.title);
              setEditing(true);
            }}
            className={`flex-1 text-left font-sans text-sm leading-snug ${
              task.done ? "text-cream-dim line-through" : "text-cream"
            }`}
            title="double-click to edit"
          >
            {task.title}
            {task.rolledOver && (
              <span className="ml-1.5 align-middle font-mono text-[10px] text-amber">
                ↻ carried
              </span>
            )}
          </button>
        )}

        {!editing && (
          <button
            aria-label="edit task"
            onClick={() => {
              setDraft(task.title);
              setEditing(true);
            }}
            className="font-mono text-xs text-cream-dim opacity-0 transition group-hover:opacity-100 hover:text-amber"
          >
            ✎
          </button>
        )}
        <button
          aria-label="delete"
          onClick={() => onDelete(task.id)}
          className="font-mono text-xs text-cream-dim opacity-0 transition group-hover:opacity-100 hover:text-burgundy-bright"
        >
          ✕
        </button>
      </div>

      {task.note && !editing && (
        <p className="ml-7 mt-0.5 font-mono text-[11px] leading-snug text-cream-dim">
          {task.note}
        </p>
      )}
    </li>
  );
}

function AddTaskForm({ onAdd }: { onAdd: (title: string) => void }) {
  const [value, setValue] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onAdd(value);
        setValue("");
        ref.current?.focus();
      }}
      className="border-t border-line p-2"
    >
      <input
        ref={ref}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="+ add task"
        className="w-full rounded bg-ink px-2 py-1.5 font-mono text-xs text-cream outline-none placeholder:text-cream-dim focus:ring-1 focus:ring-burgundy-bright"
      />
    </form>
  );
}
