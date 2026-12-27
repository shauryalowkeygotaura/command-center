"""Publish pipeline health for the PIPELINES tab (public/status/pipelines.json).

The Claude Code Stop hook in ~/.claude/settings.json calls this file by name after
every turn, which is why it still has its old name: it used to publish token use.

Why a feed instead of the browser asking GitHub: GitHub allows 60 anonymous calls
an hour, the tab tracks 35 jobs, and a browser cannot see private repos or Windows
tasks at all. This runs with the local `gh` login and publishes only a status word
and a time. Private repo names and task names come from Vault/Scripts/
cc_pipelines_local.json, which is not in this public repo.

deploy.yml ignores the feed, so a push does not rebuild the site. Fails soft: it
runs unattended and must never disrupt a session.

    python scripts/publish_cc_usage.py --dry   # build and print, no git
"""
from __future__ import annotations

import json
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OWNER = "shauryalowkeygotaura"
REL_JSON = "public/status/pipelines.json"
OUT = REPO / REL_JSON
LOCAL_MAP = REPO.parents[1] / "Scripts" / "cc_pipelines_local.json"
MARKER = REPO / "public" / "status" / ".last_push"   # gitignored
LOCK = REPO / "public" / "status" / ".push_lock"     # gitignored
THROTTLE_SECONDS = 900
LOCK_STALE_SECONDS = 180  # a lock older than this is presumed orphaned
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)

# Windows task results that are not a failure.
TASK_OK, TASK_RUNNING, TASK_NEVER = 0, 267009, 267011


def _run(cmd: list[str], timeout: int = 30) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8",
                          errors="replace", timeout=timeout, creationflags=NO_WINDOW)


def _git(*args: str, timeout: int = 30) -> subprocess.CompletedProcess:
    return _run(["git", "-C", str(REPO), *args], timeout)


def github_state(repo: str, workflow: str, public: bool) -> dict | None:
    try:
        r = _run(["gh", "api", f"repos/{OWNER}/{repo}/actions/workflows/{workflow}/runs?per_page=1"])
        run = (json.loads(r.stdout).get("workflow_runs") or [None])[0] if r.returncode == 0 else None
    except (OSError, ValueError, subprocess.SubprocessError):
        return None
    if not run:
        return None
    end = run.get("conclusion")
    if run.get("status") != "completed":
        state = "running"
    elif end == "success":
        state = "ok"
    elif end in ("skipped", "cancelled", "neutral"):
        state = "skipped"
    else:
        state = "failed"
    out = {"state": state, "at": run.get("run_started_at") or run.get("created_at")}
    if public:
        out["url"] = run.get("html_url")
    return out


def task_states(names: list[str]) -> dict[str, dict]:
    """{task name: state} for Windows scheduled tasks, one PowerShell call for all."""
    script = ("Get-ScheduledTask | ForEach-Object { $i = $_ | Get-ScheduledTaskInfo; "
              "[pscustomobject]@{ n=$_.TaskName; on=($_.State -ne 'Disabled'); r=$i.LastTaskResult; "
              "t=if($i.LastRunTime){$i.LastRunTime.ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')} } } "
              "| ConvertTo-Json -Compress")
    try:
        rows = json.loads(_run(["powershell", "-NoProfile", "-Command", script], 60).stdout)
    except (OSError, ValueError, subprocess.SubprocessError):
        return {}
    out = {}
    for row in rows if isinstance(rows, list) else [rows]:
        if row.get("n") not in names or row.get("r") == TASK_NEVER:
            continue
        state = ("off" if not row.get("on") else "ok" if row["r"] == TASK_OK
                 else "running" if row["r"] == TASK_RUNNING else "failed")
        out[row["n"]] = {"state": state, "at": row.get("t")}
    return out


def build() -> dict:
    pipes = json.loads((REPO / "data" / "pipelines.json").read_text(encoding="utf-8"))
    try:
        local = json.loads(LOCAL_MAP.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        local = {}
    tasks = {p["key"]: local[p["key"]]["task"] for p in pipes if "task" in local.get(p["key"], {})}
    repos = {p["key"]: (p["repo"], p["workflow"], True) for p in pipes if p.get("repo")}
    repos |= {k: (v["repo"], v["workflow"], False) for k, v in local.items() if isinstance(v, dict) and "repo" in v}
    with ThreadPoolExecutor(6) as pool:
        by_task = pool.submit(task_states, list(tasks.values()))
        found = dict(zip(repos, pool.map(lambda a: github_state(*a), repos.values())))
        done = by_task.result()
    found |= {k: done.get(name) for k, name in tasks.items()}
    return {"ts": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "states": {p["key"]: found[p["key"]] for p in pipes if found.get(p["key"])}}


def main() -> None:
    dry = "--dry" in sys.argv
    now = time.time()
    if not dry:
        try:
            if MARKER.exists() and now - MARKER.stat().st_mtime < THROTTLE_SECONDS:
                return
            # Lock so two overlapping turns don't both push and race git.
            if LOCK.exists() and now - LOCK.stat().st_mtime < LOCK_STALE_SECONDS:
                return
            LOCK.write_text(str(now))
        except OSError:
            return
    try:
        feed = build()
        if dry:
            print(json.dumps(feed, indent=1))
            return
        if not feed["states"]:  # offline: keep the last good feed
            return
        OUT.write_text(json.dumps(feed, indent=1) + "\n", encoding="utf-8", newline="\n")
        # Stage only the feed: never sweep up unrelated working changes.
        if _git("add", REL_JSON).returncode != 0:
            return
        if _git("diff", "--cached", "--quiet", "--", REL_JSON).returncode == 0:
            return
        commit = _git("commit", "-m", "chore: refresh pipeline status", "--", REL_JSON)
        if commit.returncode != 0:
            print(f"WARN: commit failed: {commit.stderr.strip()}")
            return
        push = _git("push", "origin", "HEAD:main", timeout=45)
        if push.returncode != 0 and "rejected" in push.stderr:
            # CI jobs commit to main daily, so catch up and try once more.
            if _git("pull", "--rebase", "--autostash", "origin", "main", timeout=60).returncode == 0:
                push = _git("push", "origin", "HEAD:main", timeout=45)
            else:
                # Never leave the repo mid-rebase; abort also puts the autostash back.
                _git("rebase", "--abort")
        if push.returncode != 0:
            print(f"WARN: push failed: {push.stderr.strip()}")
            return
        MARKER.write_text(str(now))
        print("Published pipelines.json to main")
    finally:
        if not dry:
            LOCK.unlink(missing_ok=True)


if __name__ == "__main__":
    main()
