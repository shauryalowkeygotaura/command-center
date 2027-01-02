// Two lightweight checklists that live alongside the daily board:
//   - LIFE     : your freeform real-life to-dos (you fill it)
//   - HANDOFFS : things only YOU can do for me (Claude curates the seed below;
//                check-off state is saved locally). Edit HANDOFF_SEED each
//                session to add/retire asks — done state survives edits.

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  note?: string;
  seeded?: boolean; // true = comes from a code seed (HANDOFF_SEED), not hand-added
  phone?: boolean; // needs Shaurya's PHONE (OTP, app, call, camera). Phone hours: lib/phoneWindow.ts
  // Your answer back to me on a handoff. replyStatus is the one-tap verdict;
  // reply is optional free text. Both survive seed refreshes and are surfaced
  // by the "Copy replies for Claude" button so I can act on them next session.
  replyStatus?: "done" | "wontdo" | "needinfo";
  reply?: string;
  // Sync metadata (used by the INBOX list's gist sync — see inboxSync.ts).
  // updatedAt: ISO stamp of the last local edit, drives last-write-wins merge.
  // deleted: tombstone instead of hard removal, so deletes propagate.
  updatedAt?: string;
  deleted?: boolean;
}

function makeStore(key: string) {
  return {
    load(): ChecklistItem[] {
      if (typeof window === "undefined") return [];
      try {
        const raw = window.localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as ChecklistItem[]) : [];
      } catch {
        return [];
      }
    },
    save(items: ChecklistItem[]): void {
      if (typeof window === "undefined") return;
      window.localStorage.setItem(key, JSON.stringify(items));
    },
  };
}

export const lifeStore = makeStore("revengine.command-center.life.v1");
export const handoffStore = makeStore("revengine.command-center.handoffs.v1");
// Mirror of the vault Inbox: drop raw ideas/tasks here, then "Copy for Claude"
// to hand them to me so I file them into Vault/Inbox + Notes/todos.
export const inboxStore = makeStore("revengine.command-center.inbox.v1");

// Merge the curated seed into stored items: refresh seeded text/note from the
// current seed (so my edits show up) while keeping each item's done/reply
// state. Display order for seeded items = SEED ARRAY ORDER (newest asks are
// listed first in the seed, so they always render on top); hand-added items
// follow in their saved order. Seeded items dropped from the seed were retired
// in code and are removed from storage too; hand-added items are never touched.
export function mergeChecklistSeed(
  existing: ChecklistItem[],
  seed: ChecklistItem[],
): ChecklistItem[] {
  const byId = new Map(existing.map((it) => [it.id, it]));
  const seeded = seed.map((s) => {
    const it = byId.get(s.id);
    return it ? { ...it, text: s.text, note: s.note, phone: s.phone, seeded: true } : s;
  });
  const handAdded = existing.filter((it) => !it.seeded && !seed.some((s) => s.id === it.id));
  return [...seeded, ...handAdded];
}

// ── Claude's standing asks of you (curated; newest concerns first) ───────────
// Each item is something I cannot do myself and need your hands/accounts for.
// Check them off as you go; I retire them here once confirmed done.
// RANKED: array order = priority (display order). Text is prefixed P1/P2/P3.
//   P1 = this week, money or a live person waiting. P2 = unblocks automation
//   or closes a real risk. P3 = parked or nice to have. RULE: every time a
//   handoff is added, re-rank the WHOLE list, not just prepend the new one.
// Retired 2027-01-02: h-summer-nontrivial (applied, confirmed 2026-12-30).
// Retired 2026-12-26: h-portfolio-declutter (merged and live on master).
// Retired 2026-12-24: h-tapline-key (it is tapline.sh; key tested OK, in Doppler portfolio/dev as TAPLINE_API_KEY, expires 30 Jan 2027).
// Retired 2026-12-14 (later): h-vayuvani-bloss-email (sent), h-jobs-apply-3 (gig picks dropped; became h-prestige-track).
// 2026-12-14: RTI switched to the online Delhi portal (hostel, no post office); added h-vayuvani-bloss-email; dental walk-ins demoted to P2.
// Retired 2026-12-11: h-portfolio-cursor-sfx (merged to master: 093f2b4 + 930e920).
// Retired 2026-11-24: h-voice-pacing (picked E_orpheus_diana_onecall; now the format-render default),
//   h-groq-key-dead (replaced by h-groq-cleanup, one command). Every note is now numbered steps (asked 2026-11-24).
// Retired 2026-11-18: h-vayuvani-kaun-merge (PR #4 merged 18 Nov).
// Retired 2026-10-30: h-quant-explain-ml (ml_strategy.py done 10-01: lost to buy & hold),
//   h-quant-fish-channel (fish_study.py scorecard done 10-08), h-paralang-latency +
//   h-paralang-listen-perf (v0.3 hybrid mode + prewarmed worker; speed test passes, 0.4 s).
// Retired 2026-10-01: h-harvey-setup (Harvey's safeguards + desk were folded
//   into client-acquisition-pipeline and the DESK tab; no separate agent to set up).
// Retired 2026-09-25: all done items, h-format-engine-tpm-bug (info only),
//   h-clipworks-doppler-slot (resolved), h-ca-verify-first-sends (superseded by
//   h-proof-count), h-instagram-creds (dup of h-ca-instagram-creds),
//   h-autoshop-ig-session (folded into h-instagram-login), h-fish-reference-clip
//   (folded into h-fish-api-key), h-revengine-post-1 (folded into ig-autopost).
// Retired 2026-09-25 (later): h-bandit-orphaned (resolved: the 134 reward rows
//   carry no arm value, so relearning from zero is the only option).
// Retired 2026-10-22: h-revengine-linkedin-token (minted 2026-10-22, 59 days, self-stored),
//   h-deepgram-vercel-env (key added, redeployed), h-city-grid-render
//   (skipped as recommended), h-instagram-login (instagrapi dead; folded into
//   h-clipworks-meta-app).
// Retired 2026-10-15: h-proof-count (confirmed: 2 clinics), h-dental-report-commit
//   (5cbae1b), h-two-repos-still-unversioned (git init done 2026-10-08).
// Retired 2026-10-03: football licence (MIT, pushed), taste Stop hook (armed),
//   pinterest ack (wired, see h-pinterest-boards), setup-package licence (personal
//   backup, stays private), vayuvani deepgram junk (deleted), YouTube key (verified),
//   whop x2 (no dashboard access), postiz (paid), fish (parked), IG sending account
//   (parked), asteroid video (superseded by voice pacing work).
// Retired 2026-12-03: roblox 2FA + age check (done), Roblox Studio MCP plugin
//   (connected: 28 Nov sessions hot-reloaded nightcrew into live Studio).
// Retired 2026-12-21: Roblox Studio sign-in (done, playtests run again).
export const HANDOFF_SEED: ChecklistItem[] = [
  {
    id: "h-laptop-battery",
    text: "P1 · LAPTOP BATTERY is dying (46% health, losing ~1,000 mWh a day): it shuts off on unplug. Check for swelling today, then get it replaced",
    done: false,
    seeded: true,
    note: "Why: battery report (2026-12-03) shows 18,810 of 41,040 mWh after only 135 cycles, down from 36k in Sept. It reads 100% then drops to 1-3% and cuts out the moment you unplug. Software cannot fix this. A swollen cell is a fire risk.\n1. Look for swelling: trackpad lifted or stiff, gap at the bottom panel seam, laptop rocks on a flat table. If yes, stop charging it overnight and go to service this week.\n2. Until it is replaced: stay plugged in, save often.\n3. Get the serial: Settings > System > About (or the sticker under the laptop).\n4. Check warranty at support.hp.com/checkwarranty (bought ~May 2025, 1-year warranty is probably just over; still push HP, this is premature failure).\n5. Run HP's test: power off, power on while tapping F2 > Component Tests > Power > Battery. Screenshot the result (a 'Replace' verdict is what HP accepts).\n6. Note the battery part number (printed on the battery, or in the F2 test result) for model HP Laptop 15-fd1xxx.\n7. Replace it: HP service centre, or a local shop / genuine part online (expect roughly Rs 2,500-5,000). It is internal, a few screws on the bottom panel.\nReply `battery = swollen`, `battery = warranty ok`, or `battery = replaced`, plus the part number if you want me to price it.",
  },
  {
    id: "h-plivo-setup",
    text: "P1 · PLIVO: set up the Indian phone line for your new client. About Rs 800 a month for a typical clinic, in the client's name",
    done: false,
    seeded: true,
    note: "Why: you have a client coming soon and the AI receptionist needs an Indian number. Plivo costs Rs 200 a month per number plus Rs 0.38 a minute (its own price page, 26 Dec), and it connects to Pipecat. Example: 20 calls a day of 3 minutes, 26 days = Rs 793 a month, before any GST. The AI and server cost extra.\n1. Ask the client for: their GSTIN (or Udyam number or CIN), the name and email of the person who signs for the business, and that person's Aadhaar ready for DigiLocker. A business PAN alone is rejected.\n2. With the client, open https://cx.plivo.com and sign up using the CLIENT'S business email, so they own the line.\n3. When it asks for the data region, choose India. This cannot be changed later.\n4. Go to Phone Numbers > KYC (https://cx.plivo.com/phone-numbers/compliance), choose Business KYC and enter the signatory's details. Plivo emails them a link.\n5. The signatory opens the link, enters the business number, verifies with DigiLocker and uploads the authority letter. It must be signed AND sealed by a Director, the Company Secretary or the Head of Finance. Without the seal it is sent back.\n6. When KYC shows Approved, go to Buy Number, pick India and rent one 022 or 080 number.\n7. On the client's own phone, forward calls to that number: dial **21* then the number, then #. Call the clinic from another phone to check it arrives. Then dial ##21# to turn forwarding off.\n8. Ask Plivo support: 'Does my audio streaming server have to be hosted in India?' We plan to use Mumbai either way.\nDo NOT use this number for AI cold calls. 022 and 080 numbers cannot carry promotional calls. Do not paste the Plivo Auth Token in chat: use the KEYS panel, project dental-receptionist.\nReply 'plivo ready' with the number, and Claude connects the agent to it. If a step fails, reply with the step number and the message you saw.",
  },
  {
    id: "h-gmail-5-inboxes",
    text: "P1 · MAKE 5 fresh Gmail accounts + app passwords for cold email: takes the pipeline from 10 to 150 emails a day",
    done: false,
    seeded: true,
    note: "Why: 1 inbox caps you at 10 a day. 5 inboxes x 30 = 150 a day after a 3-week warmup (10, then 25, then 30 each). The per-inbox cap (30) is already live; the daily total stays 10 until the inboxes exist. Google needs a phone number + CAPTCHA per account, so only you can create them.\n1. Create each at https://accounts.google.com/signup. Never use your main or school account.\n2. Names (take whichever are free): shaurya.revengine, shauryavardhan.revengine, shaurya.builds.ai, hello.revengine.shaurya, shauryav.revengine (all @gmail.com). Do NOT put 'dpsrkp' in an address: it reads like an official school account.\n3. Name on each account: Shaurya Vardhan. The emails already mention DPS R.K. Puram in the student line.\n4. On each: Google Account > Security > turn on 2-Step Verification.\n5. Then https://myaccount.google.com/apppasswords > create one named 'pipeline' > copy the 16 letters.\n6. Drop them in the KEYS panel to project client-acquisition-pipeline as one line: GMAIL_ACCOUNTS_NEW=addr1:apppw1,addr2:apppw2,... (never in chat).\n7. Tell me; I add them to GMAIL_ACCOUNTS, raise the daily total to 150 and check each one before it sends.\n8. After week 1 (50 a day), check replies before the full ramp: last real result was 1 reply from 49.\nReply `gmail = done 5`.",
  },
  {
    id: "h-summer-ssp",
    text: "P1 · SSP 2027: ask two teachers for letters and the school for your transcript this week. Applications open Mon 4 Jan, 8:30 PM IST",
    done: false,
    seeded: true,
    note: "Why: 5 weeks of real research, need-based aid that can include airfare, and teachers disappear over winter break. Source: https://ssp.org/applicant-portal/\n1. Ask your physics or maths teacher for the REQUIRED letter (it must be a math or science teacher at your school, ideally this year's).\n2. Ask your CS teacher for the SECOND letter.\n3. Tell both: SSP emails them an upload link after 4 Jan, so you need the email address they actually check.\n4. Ask the school office for the Class 9 + 10 transcript. A school official has to send it, not you.\n5. Ask for a progress report with grades through December 2026. You upload this one.\n6. Email admissions@ssp.org the two questions in the draft (English test exemption, CS teacher). Drafts: vault Deliverables/summer-programs-2027-messages-2026-12-15.md.\n7. Book a Duolingo English Test only if they say you are not exempt.\n8. Mon 4 Jan, 8:30 PM IST: open https://ssp.org/application/, register, pick Astrophysics, and tell me the closing date and the essay prompts.\nReply `ssp = letters <names>` then `ssp = open <closing date>`.",
  },
  {
    id: "h-vayuvani-answer-key",
    text: "P1 · FILE the VayuVani RTI to DPCC ONLINE (you're in hostel, so no post office): rtionline.delhi.gov.in, Rs 10 paid online. The email to Dr Gani is SENT",
    done: false,
    seeded: true,
    note: "2026-12-14: switched from Speed Post to the Delhi online RTI portal because you're in hostel and can't reach a post office. Why: Kaun's local source calls were at chance level in the blind test; DPCC's measured hourly source data is the answer key. Draft: Projects/vayuvani/outreach-final-2026-11-23.md, section 2 (line 53).\n1. Open https://rtionline.delhi.gov.in (the Delhi government portal, NOT rtionline.gov.in, which is central-only and returns state requests without refunding the fee).\n2. Click Submit Request, sign up with your email + mobile, enter the OTP.\n3. Public Authority: pick 'Delhi Pollution Control Committee' (it may sit under the Environment Department). If DPCC is NOT in the list, stop and reply `rti = not listed`; do not file to the wrong body, the fee is not refunded.\n4. Fill name and address (your home address, replies may also come by post), Citizenship: Indian, BPL: No.\n5. Copy the questions from section 2 of the draft into the request box. If it hits a character limit, put the short version in the box and attach the full letter as a PDF (Ctrl+P > Save as PDF).\n6. Pay Rs 10 online (UPI, card or net banking; a parent's is fine).\n7. Screenshot the confirmation and note the Registration Number. The 30-day reply clock starts today; track status on the same site with that number.\n8. No reply by day 30: file a First Appeal on the same portal (free).\nReply `vayu = rti filed <registration no>` or `rti = not listed`, and later with what came back from Dr Gani or DPCC.",
  },
  {
    id: "h-prestige-track",
    text: "P1 · PRESTIGE track (T20): did you sit INAIO Stage 1 on 13 Dec? If not, send one email. Then check Rise. The Bloss email is SENT",
    done: false,
    seeded: true,
    note: "2026-12-15 CORRECTION: yesterday's note said INAIO registration was open. It was not. Stage 1 was held 13 Dec 2026 (source: https://inaio.in). SSP now has its own handoff.\n1. INAIO: if you sat Stage 1, reply with how it went. Stage 2 is 7 Feb 2027, 2 to 5 PM, in person.\n2. If you did not: there are direct routes to Stage 2, e.g. INOI 2027 qualifiers and Bebras India top scorers (list on https://inaio.in). If none fits, email inaio@acmindia.org once and ask if any late route exists. Otherwise it is gone for this cycle.\n3. Rise (Rhodes Trust + Schmidt, ages 15-17 as of 1 July): open https://risefortheworld.org/ and check whether the 2027 cycle is open. No 2027 date found yet.\n4. Bloss email: SENT (14 Dec). If he hasn't replied by Sun 27 Dec, one follow-up in the same thread. Batra next: Tue 12 to Thu 14 Jan.\n5. Optional, mid-prestige: the Taskdesk draft in Gmail (open-source startup, paid). Send it only if you still want it: drag in Code/job-hunt/apps/2026-12-12/taskdesk/resume.pdf.\nFull list with sources: Code/job-hunt/PRESTIGE.md.\nReply `inaio = sat / missed`, `rise = open / not open`.",
  },
  {
    id: "h-li-dm-pratyush",
    text: "P1 · LINKEDIN DM 1 of 3: Pratyush Kumar (\"Building voice\"). Check he is the Sarvam co-founder, then send the message",
    note: "Why: Sarvam is target 2 in your job plan, and this person is already a connection. The name is common, so check first.\n1. Open https://www.linkedin.com/in/pratyux/ and look for Sarvam under Experience.\n2. If it is not Sarvam, stop and reply `pratyush = wrong person`.\n3. If it is, click Message and check you have not already messaged him.\n4. Paste: \"Hi Pratyush, I'm a high schooler in Delhi building Hinglish phone agents on Pipecat. I'd like to test Sarvam's speech models on real code-switched calls and send your team what breaks. Who's the right person to share that with?\"\n5. Send it.\nReply `pratyush = sent` or `pratyush = <what he said>`.",
    done: false,
    seeded: true,
  },
  {
    id: "h-li-dm-shehin",
    text: "P1 · LINKEDIN DM 2 of 3: Shehin Shihab (Respan AI, YC W24). Offer to try Respan on your voice agents",
    note: "Why: Respan helps AI teams catch production failures, and you have real voice-agent failures to show.\n1. Open https://www.linkedin.com/in/shehinshihab/ and click Message.\n2. Paste: \"Hey Shehin, I build Hinglish voice agents, and they fail in ways transcripts don't show: tone, pauses, language switching. I open-sourced a library for it called paralang. Does Respan handle voice yet? I'd happily try it and send you honest feedback.\"\n3. Add the paralang GitHub link on the last line, then send.\nReply `shehin = sent` or `shehin = <what they said>`.",
    done: false,
    seeded: true,
  },
  {
    id: "h-top3-pipecat-prs",
    text: "P1 · PIPECAT #7388 is CLAIMED and FIXED (branch on your fork, 3 new tests). Waiting for a maintainer OK on the issue, then open the PR",
    done: false,
    seeded: true,
    note: "2026-12-14: claimed #7388 for you (comment https://github.com/pipecat-ai/pipecat/issues/7388#issuecomment-7697672861). The fix + 3 regression tests are on branch fix/gemini-live-multipart-model-turn of github.com/shauryalowkeygotaura/pipecat (commit 6189b84). All 3 tests fail on main and pass with the fix; 92 existing Gemini Live tests pass. PR text: C:/Users/shaur/AppData/Local/Temp/claude/s/470791342323/scratchpad/pr7388.md.\n1. You chose (14 Dec) to wait for a maintainer to OK the claim before opening the PR. Watch https://github.com/pipecat-ai/pipecat/issues/7388 for a reply.\n2. Open https://github.com/shauryalowkeygotaura/pipecat/pull/new/fix/gemini-live-multipart-model-turn, title 'Gemini Live: handle every part of a model turn', paste the PR text, Create.\n3. Note the PR number, tell me, and I add changelog/<number>.fixed.md (CI fails without it).\n4. When a maintainer comments, paste it here; I draft the reply and any changes.\n5. Backups after this merges: #7387 (realtime turn answered twice), #7385 (48 kHz labelled 16 kHz, hits Groq Whisper), #7356 (word timestamps split '9:00'). One at a time.\n6. PR #6028 needs nothing more: your 4 Dec review + Pranav's real-API test are in, conflict fixed 14 Dec, waiting on a maintainer.\nReply `pr = <number>`.",
  },
  {
    id: "h-t20-deadlines",
    text: "P1 · T20: Diamond Challenge concept due 14 Jan 2027, 5 PM EST (3:30 AM IST on 15 Jan). Lock a team of 2-4 + an adult advisor",
    done: false,
    seeded: true,
    note: "2026-12-03, re 'nasa is in nov, diamond is till jan right': yes. NASA Space Apps was 14-15 Nov and is over. Diamond closes 14 Jan 2027, 5 PM EST (3:30 AM IST on 15 Jan), so the team and idea need locking in December.\n1. If you entered Space Apps, write what you built in one line for the T20 log.\n2. Pick 1-3 classmates aged 14-18 (team of 2-4, each student on one team only).\n3. Ask a teacher or parent aged 21+ to be adult advisor.\n4. Register the team at diamondchallenge.org.\n5. Pick the idea (I suggest the dental receptionist or VayuVani; both have real data).\n6. Tell me the names and the idea, and I draft the concept narrative with you.\nReply `t20 = spaceapps <what happened>, diamond <names>`.",
  },
  {
    id: "h-lockin-log-check",
    text: "P1 · OPEN LOCK IN and check for 'log ✓' in the button row at the top: it decides whether tonight's review reads your real day",
    done: false,
    seeded: true,
    note: "Why: the 23:00 review only reads your real day if your ticks and replies reach it.\n1. Open the Command Center, LOCK IN tab.\n2. Look at the button row at the top.\n3. 'log ✓' = working, you are done.\n4. 'log ✕' = open the KEYS panel, click the settings gear, re-enter your passphrase.\n5. Reload LOCK IN and check it says 'log ✓'.\nReply `log = ok` or `log = x`.",
  },
  {
    id: "h-nightcrew-open-cloud",
    text: "P1 · CONNECT nightcrew to Roblox: make an Open Cloud API key + 2 empty games. Without it no nightcrew game is ever tested or published",
    done: false,
    seeded: true,
    note: "2026-11-24: this is the missing Roblox connection. roblox.py and all 3 workflows already read these values, but none are set, so the smoke test and publish stages skip every run.\n1. On create.roblox.com, click Create, make a new empty Baseplate experience named 'nightcrew test'. Keep it private.\n2. Make 2 more empty experiences: 'nightcrew slot 1' and 'nightcrew slot 2'.\n3. For each one, open it in Creator Hub. The URL holds the universe id, and Places shows the place id. Write each down as universeId:placeId.\n4. Open create.roblox.com/dashboard/credentials, then API Keys, then Create API Key. Name it nightcrew.\n5. Add API system 'universe-places' with Write, and 'Luau execution session' (universe.place.luau-execution-session) with Write.\n6. Add 'assets' with Read and Write, and 'universe.thumbnail' with Read and Write.\n7. For each permission, pick only the 3 nightcrew experiences, not your whole account.\n8. Accepted IP addresses: 0.0.0.0/0 (GitHub runners change IP). Set an expiry of 90 days.\n9. Click Save, then copy the key (it is shown once).\n10. In a terminal: `gh secret set ROBLOX_API_KEY -R shauryalowkeygotaura/nightcrew`, then paste the key and press Enter.\n11. `gh variable set NIGHTCREW_TEST_SLOT -R shauryalowkeygotaura/nightcrew -b <test universeId:placeId>`\n12. `gh variable set NIGHTCREW_SLOTS -R shauryalowkeygotaura/nightcrew -b <slot1>,<slot2>`\n13. `gh variable set NIGHTCREW_CREATOR -R shauryalowkeygotaura/nightcrew -b user:<your Roblox user id>` (the number in your profile URL).\n14. Sounds: 12 sounds from your library wait in Code/nightcrew/assets/sfx. With the key set I run `python tools/upload_sfx.py <your Roblox user id>` and every new game uses them (unverified accounts: 10 uploads a month).\nReply `roblox key = set` and I run the smoke stage on the next game and upload the sounds.",
  },
  {
    id: "h-summer-yale-espr",
    text: "P2 · Summer backups: decide on Yale (YYGS) by 2 Jan, and check weekly if the ESPR + PAIR form is open",
    done: false,
    seeded: true,
    note: "Why: ESPR and PAIR are free UK camps with travel scholarships. Yale can waive up to 100% of tuition but usually not the flight.\n1. Open https://pair.camp/apply. Applications open in December, the closing date is not posted yet. One form covers both: tick both.\n2. Write those answers yourself. They require you to declare any AI use.\n3. Yale: ask at home whether flight + US visa is possible. If no, skip it.\n4. If yes: apply at https://globalscholars.yale.edu/how-to-apply, pick the IST track, request the fee waiver, and complete the aid section. Aid cannot be requested later.\n5. Yale closes 6 Jan 2027, 11:59 PM ET (10:29 AM IST on 7 Jan).\nReply `yale = yes/no`, `espr = open <closing date>`.",
  },
  {
    id: "h-li-dm-james",
    text: "P2 · LINKEDIN DM 3 of 3: James Hush (Deepgram). Get the Hinglish benchmark done BEFORE 15 Jan, then message him",
    note: "Why: he is your warmest lead, so open with a finished result. The message itself is already a LOCK IN card for 15 Jan.\n1. Reply `james = build benchmark` and I build the Hinglish test (Deepgram nova-3 vs Whisper).\n2. Read the result and check you can explain it yourself.\n3. On 15 Jan open https://www.linkedin.com/in/jameshush/ and follow the LOCK IN card. If the benchmark is not ready, move the message to February.\nReply `james = build benchmark`.",
    done: false,
    seeded: true,
  },
  {
    id: "h-search-console",
    text: "P2 · GOOGLE SEARCH CONSOLE: claim the portfolio so Google indexes the new blog and we can see your rankings. About 10 minutes",
    done: false,
    seeded: true,
    note: "Why: the SEO fixes and 7 blog posts went live 26 Dec, but without Search Console we cannot see which searches show your site, or ask Google to index it. Tip: if you plan to claim the domain (next handoff) this week, do that first, so you only set this up once.\n1. Open https://search.google.com/search-console and sign in with your main Gmail.\n2. Under 'URL prefix' (the right-hand box) type https://revengine-studio.vercel.app and click Continue.\n3. Open 'HTML tag'. Copy only the code inside content=\"...\". Leave that tab open.\n4. Paste the code as your reply here and send it to Claude. It is not a secret. Claude adds it to the site and deploys.\n5. When Claude says it is live, go back to the tab and click Verify.\n6. In the left menu open Sitemaps, type sitemap.xml and click Submit.\n7. In the search bar at the top paste https://revengine-studio.vercel.app and click Request indexing. Do the same for https://revengine-studio.vercel.app/blog/ai-receptionist-dental-clinic-india-cost and https://revengine-studio.vercel.app/blog/hinglish-voice-agent.\n8. Open https://www.bing.com/webmasters, sign in, and choose Import from Google Search Console. Copilot uses Bing.\nReply with the code from step 3, then 'done' after step 8.",
  },
  {
    id: "h-portfolio-domain",
    text: "P2 · CLAIM a free .dev / .studio domain for the portfolio (Name.com, GitHub Student Pack). Open now: revengine.studio, shandilya.dev",
    done: false,
    seeded: true,
    note: "Why: revengine-studio.vercel.app reads like a test link; a real domain is free for year 1 through the Student Pack (Name.com offer: .dev, .app, .studio, .live and 20+ more). Checked open on 11 Dec: revengine.studio, shandilya.dev, shauryavs.dev, shauryavardhan.dev, revengineee.dev, shaurya.app, shaurya.live. Taken: revengine.dev, shaurya.dev, revengine.app. My pick: revengine.studio (matches the current URL and the @revengineee brand); shandilya.dev if you want the .dev.\n1. Open https://education.github.com/pack while logged in to GitHub, search 'Name.com', click 'Get access' (or go to https://name.com/partner/github-students).\n2. Sign in to Name.com with GitHub and approve the link. Use an email no other Name.com account has, or the offer gets flagged as a duplicate.\n3. Search your pick. In the cart the domain line must show $0.00 for year 1; if it shows a price, that TLD isn't in the free list, so try the next name. Note the renewal price shown for year 2.\n4. Check out. If it asks for a card at $0, stop and reply 'card wall' instead of entering one.\n5. Open https://vercel.com, project 'portfolio' > Settings > Domains > Add, type the domain, choose 'Add' (keep the www redirect it suggests).\n6. Vercel shows the DNS records it wants. On Name.com go to My Domains > your domain > Manage DNS Records and add exactly those (usually A @ 76.76.21.21 and CNAME www cname.vercel-dns.com). Delete any default parking A/CNAME records first.\n7. Wait until Vercel shows 'Valid Configuration' (5-30 min). HTTPS is automatic; .dev only works over HTTPS, which Vercel handles.\nReply `domain = <name>` and I switch the sitemap, metadata and NEXT_PUBLIC_BASE_URL to it.",
  },
  {
    id: "h-dental-targets-tier-a",
    text: "P2 · WALK INTO the 4 Tier-A Delhi clinics I handpicked (nearest 1.0 km from school). Only on a day you're out of hostel",
    done: false,
    seeded: true,
    note: "2026-12-14: moved to P2 because hostel blocks walk-ins; do it on an outing or home day. Why: a student walking in converts differently from a cold DM. List and reasoning: Deliverables/handpicked-dental-targets-2026-08-28.md (Kalra Dental lists 4 phone numbers, the strongest buy signal; New Delhi Dental Centre is 1.0 km from DPS RK Puram).\n1. Open the file and pick New Delhi Dental Centre first (closest).\n2. Call the listed number once to check it is current.\n3. Go between classes, ask the front desk how many calls they miss when busy.\n4. Offer the free 2-week trial and ask for the owner's number.\n5. Write what they said in the file under the clinic's name.\n6. Repeat for the other 3.\nReply `targets = walked <name>`, or `targets = physio` if you want the physio pitch written.",
  },
  {
    id: "h-nightcrew-studio-verify",
    text: "P2 · NIGHTCREW place1: open Studio so I can screenshot-test the new worlds, eggs, animations and metamorphosis looks (built, not yet seen live)",
    done: false,
    seeded: true,
    note: "Why: commit bff43ca added 4 worlds unlocked by metamorphosis (Crystal Caverns, Sky Kingdom, Ember Wastes, Cosmic Rift), 8 new eggs, cheer/flex/point/power poses, pet celebrations, form auras/trails/sigils and new halo/crown/horns/tail. All gates + 141 tests pass, but Studio was closed so nothing is visually checked.\n1. Open Roblox Studio and load C:/Users/shaur/Downloads/Place1.rbxl (or Code/nightcrew/playtest/place1.rbxlx for the newest build; backup at playtest/backups/place1-2026-12-03.rbxlx).\n2. Stay in Edit mode and keep the window visible (not minimized), so screenshots work.\n3. Start a Claude session in Code/nightcrew and say: verify bff43ca in Studio.\n4. I hot-load the bundle, use Admin (+5 rebirths, Go to each world) and screenshot portals, landmarks, sky moods, arrival cutscenes, world egg stations and form FX, then fix what looks off.\n5. After that, playtest yourself and tell me what feels wrong.\nReply `studio = open`.",
  },
  {
    id: "h-clipkontrast-first-payout",
    text: "P2 · CLIPKONTRAST: sign up with UPI and claim ONE campaign. Pays domestic UPI, which unblocks clipworks (Whop's payout was the blocker)",
    done: false,
    seeded: true,
    note: "Why: ClipKontrast pays Rs 25 per 1K views straight to UPI, so the clipworks payout blocker is gone. But its own counters say Rs 0 paid out so far: prove one payout before scaling.\n1. On your phone, open https://clipkontrast.com and tap 'Start earning'.\n2. Sign up and add your UPI ID (a guardian's UPI if they ask for 18+).\n3. Open Campaigns, pick ONE live campaign, copy its stream link and rules.\n4. Paste the campaign link + rules into the Command Center INBOX.\n5. I cut the clips with clipworks/publikclip; you post 3 from your accounts and submit the links.\nReply `ck = signed up` + the campaign link, or `ck = skip`.",
  },
  {
    id: "h-clipworks-meta-app",
    text: "P2 · LINK all 3 Instagram accounts (shauryascales, revengine, revengine.notes) so Claude can publish. One Facebook Page each, one Pipeboard reconnect at the end",
    done: false,
    seeded: true,
    note: "Why: Claude already has official publish tools through Pipeboard, but the login there (Wisdom Talking) has no Page and no Instagram attached. You chose all 3 accounts on 24 Dec.\n1. Use ONE Facebook login for everything. On it, create 3 Pages (https://www.facebook.com/pages/create), one per account. Each Instagram account needs its own Page.\n2. In the Instagram app, for each account: Settings, Account type, switch to Professional (Creator or Business).\n3. For each account: Edit profile, Page, connect it to its matching Page.\n4. Only after all 3 are linked: open https://pipeboard.co/connections and reconnect with that Facebook login. When Meta asks, tick all 3 Pages AND all 3 Instagram accounts.\n5. Tell me. I check that all 3 show up, then show you one test post per account before anything goes live.\n6. Later, for Threads and unattended posting from GitHub Actions: create an app at https://developers.facebook.com, then paste the App ID and App Secret in the KEYS panel, not in chat.\nReply `ig link = done` (or name the one that got stuck).",
  },
  {
    id: "h-football-autopilot-mode",
    text: "P2 · FOOTBALL autopilot is now RENDER + REVIEW (pushed 3 Dec). Run one test, and delete the old private uploads if you want",
    done: false,
    seeded: true,
    note: "Why: before 3 Dec it uploaded 3-5 private videos a day and its dry-run switch never worked. Now it renders, opens a GitHub issue for review, and only uploads when you run publish.yml.\n1. Run: gh workflow run \"Football Shorts Autopilot\" -R shauryalowkeygotaura/football-shorts-autopilot\n2. Open the run: it must say '[DRY RUN] would upload', have a download, and open a render-review issue.\n3. Watch the clips. If good: gh workflow run publish.yml -R shauryalowkeygotaura/football-shorts-autopilot -f run_id=<run id> -f asset=all (uploads PRIVATE).\n4. Optional: delete the old private uploads in YouTube Studio > Content.\nFull write-up: Projects/render-autopilot-2026-12-03.md\nReply `football = ok` or what broke.",
  },
  {
    id: "h-render-queues-empty",
    text: "P2 · RENDER queues are EMPTY: vtuber-render needs scripts, format-render needs new briefs. Both crons run but skip",
    done: false,
    seeded: true,
    note: "Why: both daily renders are live and open a review issue when they finish, but every run for a week skipped with nothing to render.\n1. vtuber-render: write a script as Code/vtuber-render/scripts/queue/YYYY-MM-DD-slug.txt (or drop the idea in INBOX and I write it).\n2. format-render: in Code/format-engine run the pipeline up to the 'brief' step for 2-3 new topics, then commit + push the brief files (or reply with topics and I do it).\nReply `vtuber = <topic>` and/or `format = <topics>`.",
  },
  {
    id: "h-pipeline-two-decisions",
    text: "P2 · TWO quick yes/no answers for the portfolio and cold email: the '90% call time cut' claim, and info@ addresses",
    done: false,
    seeded: true,
    note: "Why: both have been waiting since 16 Dec.\n1. Portfolio hero says '90% call time cut'. Is there a real source (a client, a test, a log)? If not, I remove it: a number you can't back up is the first thing a sharp client or T20 reader checks.\n2. 14 of 81 clinic sites only list info@ / contact@ style emails, and the pipeline skips them. Should it email those too? Yes = more leads, but they reach a front desk, not the owner.\nReply `hero = keep <source>` or `hero = remove`, and `info = yes` or `info = no`.",
  },
  {
    id: "h-groq-cleanup",
    text: "P2 · RUN one Groq cleanup command: the revoked key still breaks autoshop's CI and 2 other projects",
    done: false,
    seeded: true,
    note: "2026-11-24: the revoked key (ends SEX5) is still in autoshop GROQ_API_KEY_2, philosopher-pipeline GROQ_API_KEY and vayuvani GROQ_API_KEYS. autoshop's GitHub secret GROQ_API_KEY is dead too, so the 22 Nov weekly run 401'd on its first call. I wrote the fix but auto mode will not let me write secrets, so it is your one command.\n1. Open a terminal in the Vault folder.\n2. Run `python Scripts/groq_cleanup_dead.py`.\n3. It swaps the dead key for live ones in Doppler and updates autoshop's 3 GitHub secrets. It never prints a key.\n4. Check with `python Scripts/groq_key_health.py`. The last line should say 'dead: 0'.\nReply `groq = cleaned`.",
  },
  {
    id: "h-li-comment-round",
    text: "P2 · LINKEDIN comments EXTENSION is built: install it once, then scroll the feed, click the icon, and copy the drafts from DESK > LinkedIn",
    done: false,
    seeded: true,
    note: "2026-12-03, re 'I want an extension': built (Code/command-center/extension/li-comments). Click the icon on your scrolled feed. It reads only the posts already on screen (no scrolling, clicking or extra requests, so nothing LinkedIn can flag). The Groq pool drafts 2 options per post (li-comment rules, dashes stripped), skips posts already drafted in the last 7 days, and lands each post with its link and copy buttons in Command Center, DESK, LinkedIn. It never posts.\n1. In a terminal in the Vault folder run `python Scripts/groq_keys_to_clipboard.py`. It copies your live Groq keys and prints none.\n2. Chrome, chrome://extensions, turn on Developer mode (top right).\n3. Load unpacked, pick the folder Code/command-center/extension/li-comments.\n4. Puzzle-piece icon, pin 'LI comment drafts'. Right-click it, Options, paste the keys, Save.\n5. Open linkedin.com/feed, scroll past 10-15 posts, click the icon.\n6. Command Center opens on DESK, LinkedIn (hard reload it once, Ctrl+Shift+R, to get the new build). Drafts appear one by one.\n7. For each post: copy the option you like, click 'open post', paste into the comment box, edit, post, then 'mark posted'.\nReply `li ext = works, <n> drafted` or `li ext = <what broke>`.",
  },
  {
    id: "h-revengine-ig-autopost",
    text: "P2 · Revengine IG: the autoposter now RUNS ON GITHUB ACTIONS. Post each IG bundle by hand from GitHub until @revengineee is aged",
    done: false,
    seeded: true,
    note: "2026-12-03, re 'put it into github actions': done (carousel-autoposter 4d65a30). The laptop only drafts the day's artifact from your session log (that log lives on the laptop) and pushes it. GitHub Actions then renders, posts the LinkedIn draft, and commits the IG bundle to ready-to-post/<date>/ in the repo. A CI dry run rendered the 30 Nov carousel fine. IG cannot be auto-posted from GitHub with the old login method: those logins are dead, and a datacenter IP on a young account is a ban signal. The safe auto path is the Meta app (h-clipworks-meta-app).\n1. In the GitHub app, open shauryalowkeygotaura/carousel-autoposter, folder ready-to-post/<date>/ (OneDrive gets it too, the next time the laptop pulls).\n2. Save 01.jpg to 06.jpg to your phone.\n3. In Instagram, new post, pick them in order, paste caption.txt.\n4. Post, then tell me so it lands in the taste ledger.\n5. Once the account is 30+ days old with normal activity, or the Meta app is done, reply `ig = aged` and I switch posting on.\nReply `ig = posted <date>`.",
  },
  {
    id: "h-autoshop-lemon-confirmation-links",
    text: "P2 · autoshop: Lemon Squeezy SHUTS 31 Mar 2027. Open a Gumroad account and move the 6 products there (skip the Lemon links)",
    done: false,
    seeded: true,
    note: "2026-12-03, re your reply. (1) Lemon Squeezy closed to new sign-ups on 16 Nov 2026 and stops taking payments on 31 Mar 2027. Its official exit is Stripe Managed Payments, but that needs a Stripe India account: invite-only, and not open to individuals. Gumroad pays out to Indian banks (min $100) and delivers files itself, so it is the move. So skip setting the Lemon links; that time goes into Gumroad instead. (2) It already runs weekly, not daily: Sundays, scheduled 12:30 IST (GitHub often starts it hours late). The 29 Nov run was the first with the PDF fix and it published fine. (3) Quality: open this week's PDF and tell me what is still bad: https://lqaqgccoigsfbrzl.public.blob.vercel-storage.com/products/python-automation-75de5d436603f5ea.pdf\n1. Sign up at gumroad.com (same name as your Lemon account).\n2. Settings, Payments: add your Indian bank account (payouts in INR).\n3. In Code/autoshop run `doppler run -- python list_delivery_links.py`. It prints 6 fixed links (one per niche) that refresh every Sunday.\n4. Gumroad, New product, type 'Digital product', copy the title and price from the Lemon product.\n5. In the product Content, add that niche's link as the download (a link, not an uploaded file, so it always serves the fresh PDF).\n6. Publish, and repeat for all 6.\n7. Paste the 6 Gumroad product URLs to me. I switch autoshop off the Lemon API (which 405s every run) and point it at Gumroad.\nReply `gumroad = live` with the URLs, or `autoshop = pause` if you would rather stop selling.",
  },
  {
    id: "h-github-pat-scope",
    text: "P2 · REISSUE the GitHub token in Doppler: it can delete any of your repos",
    done: false,
    seeded: true,
    note: "Why: portfolio/GITHUB_API_KEY has admin:enterprise, admin:org and delete_repo, and several automated jobs read that store.\n1. github.com, Settings, Developer settings, Personal access tokens, Tokens (classic).\n2. Generate new token (classic), name 'vault-automation', 90 days.\n3. Tick only: repo, workflow, gist.\n4. Generate and copy it.\n5. Run `doppler secrets set GITHUB_API_KEY -p portfolio -c dev` and paste.\n6. Back on GitHub, delete the old token.\nReply `pat = reissued`.",
  },
  {
    id: "h-ig-daily-limit",
    text: "P2 · Instagram: set your DAILY TIME LIMIT to 2 hours on your phone (the web version has no setting for it)",
    done: false,
    seeded: true,
    note: "Why: you said raise it to what I think is safe. That is 2 hours: one full run (4 topic searches + 65 saved reels) needs about 2 hours, and the limit still protects your day after that. Only the phone app can change it.\n1. Open Instagram on your phone.\n2. Profile > menu (3 lines) > Time management (or Your activity > Time spent).\n3. Tap Daily limit, pick 2 hours, save.\n4. A night run is set for 21 Dec 00:12 if the Claude window stays open. If it was closed, say `run reels`.\nReply `ig limit = 2h`.",
  },
  {
    id: "h-dental-sarvam-path",
    text: "P2 · Dental: decide whether I test Sarvam ears + voice inside your Pipecat agent (Hinglish accuracy vs Groq Whisper)",
    done: false,
    seeded: true,
    note: "Why: Sarvam leads Hindi/Hinglish accuracy in every comparison I found, but all were run by vendors. It is a swap of 2 services in your existing Pipecat agent, not a new stack. DPDP duties apply from 13 May 2027.\n1. Record 3-5 short real clinic-style calls in Hinglish on your phone (you and a friend is fine).\n2. Save them in Code/dental-receptionist/samples/hinglish/.\n3. Sign up at dashboard.sarvam.ai and copy the API key (free credits).\n4. Run `doppler secrets set SARVAM_API_KEY -p dental-receptionist -c dev`.\nReply `dental = test sarvam` (I run the side-by-side) or `dental = keep groq whisper`.",
  },
  {
    id: "h-rt-agent-mic",
    text: "P2 · Talk to the new real-time Jio agent once, with headphones, and tell me where it felt slow",
    done: false,
    seeded: true,
    note: "Why: the selftest passed, but only a live conversation tests turn-taking.\n1. Put on headphones (without them it hears itself).\n2. Open a terminal in Code/jio-outbound/local_agent.\n3. Run the command in the docstring at the top of rt_agent.py.\n4. Talk for 2 minutes. Interrupt it mid-sentence at least once.\n5. Note where it paused too long or talked over you.\nReply `rt = <what felt off>`.",
  },
  {
    id: "h-dental-niche-risk",
    text: "P2 · READ the voice-agent finding: dental offices are named as the niche to avoid on price",
    done: false,
    seeded: true,
    note: "Why: an agency owner with 20+ industries says simple booking (dental, salons) commoditises fast. The agent is the commodity; the MAINTENANCE retainer is the product. Starting there for first revenue is fine. Full writeup: Resources/skills/voice-agent-offer/SKILL.md.\n1. Open that file and read the 'what to avoid' and 'maintenance' sections (5 min).\n2. Decide if the 0/3k/6k tiers should price monthly maintenance instead of the agent.\nReply `dental = reprice on maintenance` or `dental = leave pricing`.",
  },
  {
    id: "h-trial-reels-loop",
    text: "P2 · TRIAL REELS loop for philosopher-pipeline: confirm the account is Creator + linked to a Facebook Page",
    done: false,
    seeded: true,
    note: "Why: post hook variants of one reel to non-followers only, keep the hook that spreads. Needs the Meta app above.\n1. Finish h-clipworks-meta-app first.\n2. In the philosopher IG account: Settings, Account type, check it says Creator or Business.\n3. Settings, Accounts Center: check a Facebook Page is linked.\nReply `trial = yes` or `trial = no page`.",
  },
  {
    id: "h-format-channel-decision",
    text: "P2 · PICK a faceless niche from the second, story-first shortlist (my pick: true survival stories)",
    done: false,
    seeded: true,
    note: "2026-12-03: same reply as before (it came back via 'Copy replies'). The 'more interesting' rescan it asks for is already done, options below.\n1. Open that file (2 min).\n2. Options: 1 true survival stories, 2 places humans cannot go, 3 India's hidden vaults and mysteries, 4 discoveries that proved experts wrong.\n3. Pick the account to use: best or the god-named one.\nReply `niche = <number>, account = <name>`, or `niche = rescan <what kind>` if none grab you.",
  },
  {
    id: "h-pixabay-key",
    text: "P2 · Free Pixabay key doubles the b-roll pool for zero code",
    done: false,
    seeded: true,
    note: "Why: Pixabay search is already wired; it returns nothing because the key is unset.\n1. Sign up at pixabay.com (free).\n2. Open pixabay.com/api/docs while logged in; your key is shown in the Parameters section.\n3. Run `doppler secrets set PIXABAY_API_KEY -p creative-studio -c dev` and paste.\nReply `pixabay = set`.",
  },
  {
    id: "h-ca-whatsapp-template",
    text: "P3 · WhatsApp: your Business Settings only has a Page and an App, so no permanent token is possible there. Drop the channel (my pick)",
    done: false,
    seeded: true,
    note: "2026-12-03, re 'I can only select a Facebook page and an app': that means no WhatsApp account belongs to this business, so a System User cannot get a never-expiring WhatsApp token. The token in the pipeline came from the app's temporary test setup, which is why it died. Email is the real bottleneck, so dropping WhatsApp costs nothing.\n1. Reply `whatsapp = drop`. I turn the channel off in client-acquisition-pipeline so it stops failing every run.\n2. Only if you want WhatsApp later: Business Settings, Accounts, WhatsApp accounts, Add, then register a real number (it cannot also be on the WhatsApp app). Then the System User steps work.\nReply `whatsapp = drop` or `whatsapp = add number`.",
  },
  {
    id: "h-mistral-free-api",
    text: "P3 · Mistral free key: there is no 'Experiment plan' button any more. Free API access is now on by default; try the 3-step check",
    done: false,
    seeded: true,
    note: "2026-12-03, re 'no free experiment plan showing': right, it was renamed. Mistral Studio now says 'Free mode: API access is enabled by default, no credit card', and the old Experiment plan help pages are gone. Limits are no longer published, so treat it as a small backup, not 1B tokens. Low priority: the Groq pool covers you.\n1. Open console.mistral.ai, sign in, verify your phone number if asked.\n2. Open API Keys, Create new key, name shaurya-main. If it lets you, free mode is on. If it asks for a plan, open Admin, Subscription, Compare plans and pick the free one.\n3. Privacy settings: turn OFF 'use my data for training' if the option is there.\n4. Copy the key once and run `doppler secrets set MISTRAL_API_KEY -p dental-receptionist -c dev`. Never paste it in chat.\nReply `mistral = in doppler` or `mistral = needs card` (then I drop this).",
  },
  {
    id: "h-oracle-free-server",
    text: "P3 · WAITING ON CARD: claim the Oracle Always Free server (2 CPU / 12 GB ARM, free forever) when the card + phone are with you",
    done: false,
    seeded: true,
    note: "2026-12-03: parked until you have the card and phone together; nothing else depends on it this month.\nFull guide: Deliverables/free-cloud-ai-perks-redemption-guide-2026-11-18.md.\n1. Get a Visa or Mastercard CREDIT card ready (RuPay, prepaid and virtual fail). Turn on international transactions in the bank app.\n2. Turn OFF any VPN.\n3. Open oracle.com/cloud/free, click Start for free, country India, verify email.\n4. Pick an account name (it becomes your console URL).\n5. Home region (permanent): Hyderabad or Mumbai; Singapore if those say out of capacity.\n6. Enter address, verify phone by SMS, add the card (~Rs 100 hold, refunded), accept.\n7. Wait for the 'account provisioned' email.\n8. If 'Error Processing Transaction': stop retrying, wait 24h, try another card.\nLimit is 2 CPU / 12 GB total; anything over gets auto-deleted.\nReply `oracle = in <region>` and I set up the server with you.",
  },
  {
    id: "h-cloudflare-free",
    text: "P3 · LATER (needs iPhone): open a free Cloudflare account for HTTPS + tunnel, Workers and 10 GB R2",
    done: false,
    seeded: true,
    note: "2026-12-03: parked at your call ('I'll do it later'). It only matters once the Oracle server exists.\n1. Open dash.cloudflare.com/sign-up, use your main email, verify it.\n2. Skip 'add a domain' for now.\n3. Open Workers & Pages once and pick a workers.dev subdomain.\n4. Open R2 and click Enable (free plan, 10 GB).\n5. My Profile, API Tokens, Create Token, template 'Edit Cloudflare Workers'.\n6. Copy the token and the Account ID (right sidebar of the dashboard).\n7. Run `doppler secrets set CLOUDFLARE_API_TOKEN` and `doppler secrets set CLOUDFLARE_ACCOUNT_ID`.\nReply `cloudflare = in`.",
  },
  {
    id: "h-vtuber-avatar",
    text: "P3 · NEEDS PHONE: record your voice-clone take (5 min) from Code/vtuber-render/samples/voice/READ-THIS.md",
    done: false,
    seeded: true,
    note: "2026-12-03: parked until you have your phone.\nWhy: the manhwa avatar is ready; it still talks in a stock voice.\n1. Quietest room, fan and AC off, door shut.\n2. Phone voice recorder 15-20 cm from your mouth, a little below the chin. No earphone mic.\n3. Read the 10 lines in READ-THIS.md with reel energy, 60-90 s total.\n4. Optional: lines 1, 3, 6 and 8 again in Hinglish, the way you'd say them to a friend.\n5. Save as Code/vtuber-render/samples/voice/take1.m4a (and take2-hinglish.m4a). It is gitignored, never pushed.\nReply `take = take1.m4a`. I clone it locally first; nothing is posted without your OK.",
  },
  {
    id: "h-sheetal-call",
    text: "P3 · TELL ME how the 26 Sep call with Dr. Sheetal Badami went",
    done: false,
    seeded: true,
    note: "Why: her lead is stage=handoff, so the bot never replies to her again. A warm intro from her is worth more than 50 cold emails.\n1. Write 2 lines: what she thought of the product.\n2. Write 1 line: would she intro you to a clinic with the front-desk problem.\nReply `sheetal = <what she said>`.",
  },
  {
    id: "h-desk-unlock",
    text: "P3 · Unlock the DESK tab once (paste DESK_PASSPHRASE) to see clinic names",
    done: false,
    seeded: true,
    note: "Why: the pipeline repo is public, so clinic names are encrypted and only your browser decrypts them.\n1. Open a terminal in Code/client-acquisition-pipeline.\n2. Run `doppler secrets get DESK_PASSPHRASE --plain`.\n3. Copy the output.\n4. Open the Command Center DESK tab and paste it into any locked view.\nIt stays saved in that browser. Reply `desk = unlocked`.",
  },
  {
    id: "h-student-pack-pick",
    text: "P3 · PICK your GitHub Student Pack offers (my shortlist: Doppler Team, a free domain, Sentry, BrowserStack)",
    done: false,
    seeded: true,
    note: "Full list mapped to your projects: Deliverables/github-student-pack-picks-2026-09-25.md.\n1. Open education.github.com/pack while logged in.\n2. Open the file and tick the picks you want.\n3. Claim Doppler Team first (removes the 10-project cap).\n4. Domain: now its own handoff (h-portfolio-domain, Name.com).\nReply `pack = <picks>` and I wire each one.",
  },
];

// Handoffs that need the PHONE in hand (OTP / authenticator, an app only on the
// phone, a call, the mic or camera). He only has it 14:00-17:00 IST, and till
// 19:30 on Sun + Wed, so the HANDOFFS tab can filter to just these. Tag new
// handoffs here when adding them.
const PHONE_HANDOFF_IDS = new Set([
  "h-roblox-creator-ready", // 2FA + age check
  "h-dental-targets-tier-a", // walk-ins, maps + calls
  "h-t20-deadlines", // messaging teammates + advisor
  "h-revengine-ig-autopost", // posting from the Instagram app
  "h-oracle-free-server", // SMS verification at signup
  "h-mistral-free-api", // phone-number verification
  "h-ig-daily-limit", // Instagram app settings
  "h-rt-agent-mic", // talk to the Jio agent
  "h-vtuber-avatar", // record voice into the phone
  "h-clipworks-meta-app", // Meta developer phone verification
  "h-trial-reels-loop", // Instagram app settings
  "h-ca-whatsapp-template", // WhatsApp business number
  "h-clipkontrast-first-payout", // UPI signup + posting clips
  "h-vayuvani-answer-key", // RTI portal signup OTP + online fee payment
]);
for (const h of HANDOFF_SEED) if (PHONE_HANDOFF_IDS.has(h.id)) h.phone = true;
