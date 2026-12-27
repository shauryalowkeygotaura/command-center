"use client";

import { useEffect, useState } from "react";
import { useToday } from "@/lib/useToday";
import { usePhone } from "@/lib/usePhone";
import { StatusBar } from "./StatusBar";
import { CallList } from "./CallList";
import { PipelineOps } from "./PipelineOps";
import { ReelStudio } from "./ReelStudio";
import { Checklist } from "./Checklist";
import { KeysPanel } from "./KeysPanel";
import { CP50 } from "./CP50";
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
  { id: "cp50", label: "CP50" },
  { id: "calls", label: "CALL LIST" },
  { id: "live", label: "LIVE CALLS" },
  { id: "pipelines", label: "PIPELINES" },
  { id: "studio", label: "STUDIO" },
  { id: "desk", label: "DESK" },
  { id: "kaun", label: "KAUN" },
  { id: "drops", label: "INBOX · KEYS" },
  { id: "handoffs", label: "HANDOFFS" },
  { id: "life", label: "TO DOS" },
] as const;
type TabId = (typeof TABS)[number]["id"];
const TAB_KEY = "cc.activeTab.v1";

export function Board() {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<TabId>("lockin");
  const today = useToday();
  const phone = usePhone();

  // Every visit opens on LOCK IN; the last-viewed tab is saved but not restored.
  // Mounted flag: everything below reads localStorage, so it renders client-side.
  useEffect(() => setMounted(true), []);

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

  return (
    <div className="flex min-h-screen flex-col">
      {/* Date text renders after mount only: the static export bakes the BUILD
          date into the HTML, which mismatched the real date on hydration. */}
      {mounted ? <StatusBar todayISO={today} /> : <div className="h-[73px] bg-burgundy/20" aria-hidden />}

      {mounted && (
        <TabNav
          tab={tab}
          phone={phone}
          onSelect={selectTab}
        />
      )}

      <main
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6"
      >
        {!mounted ? (
          <p className="font-mono text-sm text-cream-dim">loading board…</p>
        ) : (
          <>
            {tab === "lockin" && <LockIn onOpenCalls={() => selectTab("calls")} />}

            {tab === "cp50" && <CP50 />}

            {tab === "pipelines" && <PipelineOps />}

            {tab === "studio" && <ReelStudio />}

            {tab === "desk" && <OutreachDesk />}

            {tab === "kaun" && <KaunReports />}

            {tab === "calls" && <CallList today={today} />}

            {tab === "live" && phone && <LiveCalls />}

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
              <Checklist
                title="TO DOS"
                store={lifeStore}
                placeholder="+ add a real-life to-do"
                emptyText="Your personal real-life to-dos go here. Type below to add."
              />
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
  phone,
  onSelect,
}: {
  tab: TabId;
  phone: boolean;
  onSelect: (id: TabId) => void;
}) {
  return (
    <nav className="sticky top-0 z-20 border-b border-line bg-ink/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-3 py-2 font-mono text-xs">
        {TABS.filter((t) => t.id !== "live" || phone).map((t) => {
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
