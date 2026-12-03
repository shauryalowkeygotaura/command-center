// Runs on the Command Center page. Mirrors the extension's drafted batches into
// the page's localStorage and pings the DESK > LinkedIn panel (LiComments.tsx),
// which re-reads on the "cc-li-comments" event. One-way: the page never writes
// back, so a done-tick on the desk stays in the page's own storage.
const KEY = "cc.li-comments.v1";

function push(batches) {
  try {
    localStorage.setItem(KEY, JSON.stringify(batches || []));
    window.dispatchEvent(new Event("cc-li-comments"));
  } catch { /* storage blocked: the panel just shows nothing */ }
}

chrome.storage.local.get("batches").then((o) => push(o.batches));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.batches) push(changes.batches.newValue);
});
