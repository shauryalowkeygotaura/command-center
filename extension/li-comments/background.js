// LI comment drafts: background service worker.
//
// Flow: you scroll linkedin.com/feed, click the toolbar icon.
//   1. read the posts ALREADY on the page (no scrolling, no clicks, no extra
//      requests to LinkedIn: same rule as Scripts/linkedin-feed-copy.js)
//   2. Groq drafts 2 comment options per post (li-comment rules), one call per
//      post so each one lands in the desk as soon as it is ready
//   3. results go to chrome.storage.local; cc-bridge.js mirrors them into the
//      Command Center DESK > LinkedIn tab, which opens/focuses itself
// Nothing is ever posted. You copy, open the post, paste.
//
// Groq pool, JS twin of Scripts/groq_pool.py (keys pasted in the options page):
//   key   -> rotate on 401 (dead) or a long 429 (spent daily quota)
//   model -> walk the tier on 404 / model errors
//   time  -> wait out a short per-minute 429 (Groq says how long)

const CC_URL = "https://shauryalowkeygotaura.github.io/command-center/#desk-linkedin";
const MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"];
const MAX_POSTS = 12;
const MIN_CHARS = 120;
const SEEN_DAYS = 7;          // don't redraft a post you already got drafts for
const KEEP_BATCHES = 6;
const MAX_WAIT_S = 65;        // longer 429 waits mean a spent key: rotate instead

const RULES = `You write LinkedIn comments for Shaurya, who builds AI voice agents and automation systems in public under the name Revengine (Delhi).
Real work he can cite ONLY when the post is about the same thing: a dental-clinic AI phone receptionist on Pipecat; a pool that rotates Groq API keys across accounts; VayuVani, which attributes Delhi air pollution to local sources; an automated Roblox game studio; a cold-email pipeline for clinics. Never invent numbers, clients, results or experiences. If there is no real receipt, use another comment type.

Comment types (pick by what the post is; never default to type 1):
1 Add a datum, 2 Add the missing case, 3 Respectful disagree (real agreement first, then the fork), 4 Extend one line (quote it, build on it), 5 Ask the real question (one specific question), 6 The receipt (what happened when he did it, 2 sentences), 7 The correction (only if sure), 8 The reframe ("Another way to read this:"), 9 The one-liner (under 12 words, funny or true).

Rules: 2 to 4 sentences (type 9 excepted). One idea. Say the specific thing: it must not fit under any other post on the topic. Never restate the post. Never open with "Great post", "Love this", "So true", "Couldn't agree more", "This resonates", or the author's name plus "!". No emoji. No em dashes or en dashes; use commas or full stops. No hashtags. Plain words, sounds like a sharp 20-something typing, not a brand.

Return JSON only:
{"options":[{"type":"<number> <type name>","text":"..."},{"type":"...","text":"..."}],"pick":0 or 1,"why":"one line: why post that one"}
The two options must be different types.`;

// ---------------------------------------------------------------- storage

const get = (k) => chrome.storage.local.get(k).then((o) => o[k]);
const set = (o) => chrome.storage.local.set(o);

async function keys() {
  const raw = (await get("groqKeys")) || "";
  const out = [];
  for (const k of raw.split(/[\s,]+/)) if (k.startsWith("gsk_") && !out.includes(k)) out.push(k);
  return out;
}

async function saveBatch(batch) {
  const all = ((await get("batches")) || []).filter((b) => b.id !== batch.id);
  all.unshift(batch);
  await set({ batches: all.slice(0, KEEP_BATCHES) });
}

// ---------------------------------------------------------------- page side
// These run INSIDE the LinkedIn tab via chrome.scripting.executeScript.

function readFeed(maxPosts, minChars) {
  const SEL = {
    post: '[data-urn^="urn:li:activity:"]',
    author: '.update-components-actor__title span[aria-hidden="true"], .update-components-actor__name span[aria-hidden="true"]',
    role: '.update-components-actor__description span[aria-hidden="true"]',
    text: '.update-components-text, .feed-shared-inline-show-more-text, .feed-shared-update-v2__description',
    promoted: '.update-components-actor__sub-description',
  };
  const clean = (el) => (el?.innerText || "").replace(/\n{3,}/g, "\n\n").trim();
  const seen = new Set();
  const posts = [];
  for (const node of document.querySelectorAll(SEL.post)) {
    const urn = node.getAttribute("data-urn");
    if (seen.has(urn)) continue;
    seen.add(urn);
    const p = {
      urn,
      url: `https://www.linkedin.com/feed/update/${urn}/`,
      author: clean(node.querySelector(SEL.author)) || "(unknown author)",
      role: clean(node.querySelector(SEL.role)),
      text: clean(node.querySelector(SEL.text)),
    };
    if (/promoted/i.test(clean(node.querySelector(SEL.promoted)))) continue;
    if (p.text.length < minChars) continue;
    posts.push(p);
    if (posts.length >= maxPosts) break;
  }
  return posts;
}

function toast(msg) {
  let el = document.getElementById("li-drafts-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "li-drafts-toast";
    el.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:99999;max-width:320px;padding:10px 14px;" +
      "background:#0A0807;color:#F0E4CC;border:1px solid #722F37;border-radius:6px;font:13px/1.4 monospace;" +
      "box-shadow:0 4px 16px rgba(0,0,0,.4)";
    document.body.appendChild(el);
  }
  el.textContent = msg;
  clearTimeout(el._t);
  el._t = setTimeout(() => el.remove(), 8000);
}

const say = (tabId, msg) =>
  chrome.scripting.executeScript({ target: { tabId }, func: toast, args: [msg] }).catch(() => {});

// ---------------------------------------------------------------- groq

// MV3 kills an idle service worker after ~30s; any extension API call resets
// that timer, so a long throttle wait pings one every 20s.
async function sleep(ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    await new Promise((r) => setTimeout(r, Math.min(20000, end - Date.now())));
    await chrome.runtime.getPlatformInfo();
  }
}

async function groqJSON(prompt) {
  const pool = await keys();
  if (!pool.length) throw new Error("no Groq keys: right-click the icon > Options");
  const dead = new Set();
  for (const model of MODELS) {
    for (let i = 0; i < pool.length; i++) {
      const key = pool[i];
      if (dead.has(key)) continue;
      for (let attempt = 0; attempt < 3; attempt++) {
        let res;
        try {
          res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
            method: "POST",
            headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
            body: JSON.stringify({
              model,
              messages: [{ role: "system", content: RULES }, { role: "user", content: prompt }],
              response_format: { type: "json_object" },
              temperature: 0.8,
              max_tokens: 900, // floor: gpt-oss reasons first, less truncates the JSON
              ...(model.startsWith("openai/") ? { reasoning_effort: "low" } : {}),
            }),
          });
        } catch (e) {
          await sleep(2000); // network blip / dropped connection: retry same key
          continue;
        }
        if (res.ok) {
          let data;
          try {
            data = await res.json();
            return JSON.parse(data.choices[0].message.content);
          } catch {
            break; // malformed JSON from this model: try the next one
          }
        }
        if (res.status === 401 || res.status === 403) { dead.add(key); break; }
        if (res.status === 404) break; // model gone: next key/model
        if (res.status === 429) {
          const wait = Number(res.headers.get("retry-after")) || 0;
          if (wait > 0 && wait <= MAX_WAIT_S) { await sleep(wait * 1000 + 500); continue; }
          break; // spent daily quota on this key: rotate
        }
        if (res.status >= 500) { await sleep(3000); continue; }
        break; // 400 etc: this model rejected the request
      }
    }
  }
  throw new Error(dead.size === pool.length ? "every Groq key was rejected (401)" : "all keys and models failed");
}

// em/en dashes are the loudest machine tell in a short comment
const deDash = (s) => String(s || "").replace(/\s*[–—]\s*/g, ", ").replace(/ ,/g, ",").trim();
const BANNED = /^(great post|love this|so true|couldn'?t agree more|this resonates)/i;

function tidy(out) {
  const options = (Array.isArray(out?.options) ? out.options : [])
    .map((o) => ({ type: String(o?.type || "").trim(), text: deDash(o?.text) }))
    .filter((o) => o.text && !BANNED.test(o.text))
    .slice(0, 2);
  if (!options.length) throw new Error("no usable option in the reply");
  const pick = out?.pick === 1 && options.length > 1 ? 1 : 0;
  return { options, pick, why: deDash(out?.why) };
}

// ---------------------------------------------------------------- main

async function openDesk() {
  const tabs = await chrome.tabs.query({ url: ["https://shauryalowkeygotaura.github.io/command-center/*", "http://localhost:3000/*"] });
  if (tabs.length) {
    await chrome.tabs.update(tabs[0].id, { active: true, url: tabs[0].url.split("#")[0] + "#desk-linkedin" });
    await chrome.windows.update(tabs[0].windowId, { focused: true });
  } else {
    await chrome.tabs.create({ url: CC_URL });
  }
}

let running = false;

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.url || !tab.url.startsWith("https://www.linkedin.com/")) {
    chrome.runtime.openOptionsPage();
    return;
  }
  if (running) return say(tab.id, "Still drafting the last batch, check the DESK tab.");
  if (!(await keys()).length) {
    await say(tab.id, "Add your Groq keys first (options page opened).");
    chrome.runtime.openOptionsPage();
    return;
  }

  const [{ result: found }] = await chrome.scripting.executeScript({
    target: { tabId: tab.id }, func: readFeed, args: [MAX_POSTS * 3, MIN_CHARS],
  });
  const seen = (await get("seen")) || {};
  const cutoff = Date.now() - SEEN_DAYS * 864e5;
  for (const [u, t] of Object.entries(seen)) if (t < cutoff) delete seen[u];
  const posts = (found || []).filter((p) => !seen[p.urn]).slice(0, MAX_POSTS);

  if (!found?.length) return say(tab.id, "0 posts found. Scroll the feed first (or LinkedIn changed its markup).");
  if (!posts.length) return say(tab.id, "Already drafted everything on screen. Scroll further and click again.");

  running = true;
  chrome.action.setBadgeBackgroundColor({ color: "#722F37" });
  const batch = { id: `b${Date.now()}`, ts: new Date().toISOString(), status: "drafting", posts: posts.map((p) => ({ ...p, state: "waiting" })) };
  await saveBatch(batch);
  await say(tab.id, `Drafting comments for ${posts.length} posts. They land in DESK > LinkedIn as each one is ready.`);
  await openDesk();

  try {
    for (let i = 0; i < batch.posts.length; i++) {
      const p = batch.posts[i];
      chrome.action.setBadgeText({ text: `${batch.posts.length - i}` });
      try {
        const out = await groqJSON(
          `Post by ${p.author}${p.role ? ` (${p.role})` : ""}:\n\n${p.text.slice(0, 3000)}`);
        Object.assign(p, tidy(out), { state: "ready" });
        seen[p.urn] = Date.now();
      } catch (e) {
        Object.assign(p, { state: "error", error: String(e.message || e) });
        if (/no Groq keys|every Groq key/.test(p.error)) {
          batch.posts.slice(i + 1).forEach((q) => Object.assign(q, { state: "error", error: p.error }));
          await saveBatch(batch);
          break;
        }
      }
      await saveBatch(batch);
    }
    batch.status = "done";
  } finally {
    running = false;
    chrome.action.setBadgeText({ text: "" });
    await set({ seen });
    await saveBatch(batch);
  }
});
