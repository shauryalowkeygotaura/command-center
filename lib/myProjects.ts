// "My projects" inside the CP50 tab: how to explain each project out loud.
// This page is public. Keep out client names, private lists and anything unproven.
// Facts come from each project's own results files; when those change, change this.

/** One box of the flowchart. `no` makes it a yes/no question: yes goes down. */
export interface Step {
  t: string;
  d: string;
  no?: string;
}
/** Think first, then reveal. Method from the `rederive` skill. */
export interface Puzzle {
  q: string;
  hint: string;
  a: string;
}
export interface Project {
  id: string;
  name: string;
  what: string;
  main?: true;
  link?: { href: string; label: string };
  short: string;
  long: string[];
  flow: Step[];
  puzzles: Puzzle[];
  asked: { q: string; a: string }[];
  proof?: string[];
  limits: string;
  words?: { w: string; m: string }[];
}

export const OPENERS: { q: string; a: string }[] = [
  {
    q: "Did AI write this?",
    a: "Say yes, plainly: \"I use AI coding tools for most of the code. I pick the problem, decide how it should work, and test whether it does.\" Then explain one decision and why you made it. That is what shows you understand it.",
  },
  {
    q: "What if I don't know the answer?",
    a: "\"I haven't tested that. This is how I would.\" Then describe the test. A professor will trust that more than a guess.",
  },
  {
    q: "Which project should I start with?",
    a: "VayuVani for environment, physics or data people. SecOp for medicine or engineering. The voice agent for computer science. Pick one and go deep.",
  },
];

export const PROJECTS: Project[] = [
  {
    id: "vayuvani",
    name: "VayuVani",
    what: "What is polluting Delhi's air, hour by hour",
    main: true,
    link: { href: "https://shauryalowkeygotaura.github.io/vayuvani/", label: "Open the live site" },
    short: "Air quality apps tell you how bad Delhi's air is. VayuVani tries to say why, and says \"unsure\" when it can't tell.",
    long: [
      "Every hour it reads Delhi's 54 official air stations, plus wind and satellite fire data. When pollution jumps at one station, it asks two things: is the whole city going up, or only this place? And which source do the clues point to: traffic, burning, industry or dust?",
      "The hard part is that nobody can hand you the right answer for each hour. So I tested it against published studies that measured the sources with lab instruments. It works well for traffic near IIT Delhi and fails in Faridabad, and I publish both results.",
    ],
    flow: [
      { t: "Read the air", d: "Every hour: PM2.5, NO2, CO, SO2 and more from 54 stations, plus wind and NASA satellite fires." },
      { t: "Is this a spike?", d: "Compare with the usual level at that same hour over the past 7 days. It must be far above normal, and at least 25 µg/m³ above it.", no: "Do nothing, check again next hour" },
      { t: "Split city from local", d: "If every station went up, that part is city-wide. Only what is left over belongs to this place." },
      { t: "Weigh eight clues", d: "Gas ratios, wind direction, time of day, humidity, nearby fires, what is built upwind. Each clue adds points to each possible source." },
      { t: "Is it 95% sure?", d: "A separate model, trained on measured studies, checks whether traffic or burning is raised.", no: "The site says \"unsure\"" },
      { t: "Show it", d: "A card on the site in Hindi and English. The source of a single spike is always marked as an unverified guess." },
      { t: "Does a person approve?", d: "A complaint to the right agency is drafted automatically, but it never sends itself.", no: "Nothing is sent" },
    ],
    puzzles: [
      { q: "One station's PM2.5 jumps at 9 pm. How do you decide if that is unusual?", hint: "9 pm is always worse than 3 pm. And one freak day last week would drag an average up.", a: "Compare with the same hour on the past 7 days, and use the median instead of the average, because one freak day barely moves a median." },
      { q: "All 54 stations rise together. Which local factory do you blame?", hint: "On winter nights the wind drops and the air layer near the ground gets thin.", a: "None. That is the city's own pollution trapped under a lid of still air. So the city-wide part is taken out first, and only the leftover is treated as local." },
      { q: "PM2.5 looks the same from a truck or a bonfire. How could you tell them apart?", hint: "The station also measures gases.", a: "By ratios. Fresh exhaust carries a lot of nitrogen oxides, smoky burning carries more carbon monoxide, and dust is mostly larger particles. The mix works like a fingerprint." },
    ],
    asked: [
      { q: "How do you know it is right?", a: "I compared it with published studies that measured sources near IIT Delhi with lab instruments. When it said traffic was raised, it was right 84 times out of 86 on hours it had never seen." },
      { q: "Where does it fail?", a: "In Faridabad the traffic calls were right only 75 of 127 times, so it doesn't transfer yet. Naming the source of one single spike is also unproven: stations under 3 km apart agreed only 34% of the time." },
      { q: "Isn't your burning detector just detecting dirty air?", a: "Largely, yes. PM2.5 alone does almost as well for burning. Traffic is where the gas chemistry really adds something." },
      { q: "What would you do next?", a: "Get measured source data from more places, so I can test it away from IIT Delhi." },
    ],
    proof: [
      "Traffic calls near IIT Delhi: 84 of 86 right on held-out hours.",
      "Diwali 2025: PM2.5 went from 126.6 on a usual night to 649.1 µg/m³.",
      "Open fires pinned to about 20 m: 40 of 40 passed a blind check.",
    ],
    limits: "Never say it finds the culprit. It cannot tie a reading to one named factory, and that test failed three times.",
    words: [
      { w: "PM2.5", m: "Particles smaller than 2.5 thousandths of a millimetre. Small enough to get deep into the lungs." },
      { w: "Source apportionment", m: "Working out how much pollution came from each kind of source. This is the field's name for the problem." },
      { w: "PMF", m: "Positive matrix factorization. The standard statistical method for splitting pollution into sources. The studies I test against used it." },
      { w: "Held-out data", m: "Data the model never saw in training, so it can't have memorised the answers." },
    ],
  },
  {
    id: "secop",
    name: "SecOp (Second Opinion)",
    what: "Astronauts examine each other in five minutes",
    main: true,
    link: { href: "https://second-opinion-ruddy.vercel.app", label: "Open the app" },
    short: "On a trip to Mars there may be no doctor. SecOp talks two crew members through a five-minute check of each other and flags changes.",
    long: [
      "I built this with my teammate Krish for NASA Space Apps 2026. The idea is that you can't see your own decline, but the person next to you can.",
      "The app guides them by voice through pupils, heart rate, balance, sleep and mood, and reaction time. Then it compares you with your own earlier results, not with an average person. It all runs on the phone with no internet, because a message from Mars can take over 20 minutes to reach Earth.",
    ],
    flow: [
      { t: "Two crew members pair up", d: "One is examined, the other follows the voice prompts and scores them." },
      { t: "Five checks", d: "Pupils react to light, heart rate sitting then standing, balance with eyes closed, sleep and mood, reaction time." },
      { t: "Compare with your own normal", d: "Your first two exams are averaged. That is your baseline." },
      { t: "Did something change?", d: "Some rules are personal, like reactions 20% slower than your normal. Some are fixed, like heart rate rising over 30 beats when you stand.", no: "Saved with no flags" },
      { t: "Show what to do", d: "The flag comes with a next step based on NASA's public medical checklist." },
      { t: "Share by QR code", d: "One phone shows a code, the other scans it. No network needed." },
    ],
    puzzles: [
      { q: "One astronaut's normal reaction time is 220 ms, another's is 300 ms. Where do you set the alarm?", hint: "One limit for everybody is too strict for one and too loose for the other.", a: "Compare each person with themselves. The app flags a reaction time 20% slower than your own baseline." },
      { q: "The app needs to save results and talk, but there is no internet. How?", hint: "Think about what can be made before launch.", a: "Record all voice prompts in advance and keep every result in the phone's own storage. The exam makes no network calls at all." },
    ],
    asked: [
      { q: "How does a phone measure heart rate?", a: "You cover the camera with a fingertip. Each heartbeat changes how much light the blood absorbs, so the picture gets slightly darker and lighter. That is called photoplethysmography, or PPG." },
      { q: "Is it medically valid?", a: "No. It is a hackathon prototype. The checks come from NASA's public checklist, but nobody has tested the app in a clinical study." },
      { q: "Why check heart rate on standing up?", a: "In low gravity the body gets worse at pushing blood up to the brain. A big jump in heart rate on standing is an early sign." },
    ],
    limits: "It is not a medical device. The camera pupil test still needs testing on many real eyes, especially dark ones.",
    words: [
      { w: "Baseline", m: "Your own normal, measured while you are healthy." },
      { w: "Orthostatic", m: "To do with standing up." },
      { w: "Romberg test", m: "Standing still with eyes closed, to check balance." },
    ],
  },
  {
    id: "voice-agent",
    name: "AI phone receptionist",
    what: "Answers a clinic's calls and books patients",
    main: true,
    link: { href: "https://clinic-demo-blond.vercel.app", label: "Try the demo" },
    short: "Small clinics miss calls when the front desk is busy. This is a voice agent that picks up, answers questions and takes bookings.",
    long: [
      "A phone conversation is a loop: listen, work out when the person has finished, turn speech into text, decide what to say, and speak. Companies sell that loop by the minute. I built my own from separate parts, so there is no platform fee.",
      "The hard part isn't the AI answering. It's timing. If it waits too long it feels broken, and if it jumps in early it talks over people.",
    ],
    flow: [
      { t: "Patient speaks", d: "Audio streams in. A framework called Pipecat passes it between all the parts." },
      { t: "Have they finished?", d: "Silero, a small model, listens for speech and silence.", no: "Keep listening" },
      { t: "Speech to text", d: "Whisper, running on Groq's fast servers, writes down what was said." },
      { t: "Decide what to say", d: "A language model reads the text and the clinic's own information, then writes a short reply." },
      { t: "Text to speech", d: "Deepgram's Andromeda voice says it in English. Hindi uses a different free voice." },
      { t: "Did they interrupt?", d: "If the caller starts talking, the agent stops and listens again.", no: "Finish the sentence, then listen" },
    ],
    puzzles: [
      { q: "The caller says \"I want an appointment on...\" and stops to think. How does the agent know not to answer yet?", hint: "Too short a wait interrupts people. Too long a wait feels dead.", a: "A voice activity detector tells speech from silence, and the agent waits for a set pause before it replies. Choosing that pause is a trade-off, and I had to test it by ear." },
      { q: "The language model invents a price the clinic never set. How do you prevent that?", hint: "It can only be trusted with facts you gave it.", a: "Give it the clinic's real information, tell it to use only that, and have it offer a person when the answer isn't there. This lowers the risk but doesn't remove it." },
    ],
    asked: [
      { q: "Why not use an existing platform?", a: "I started on one. It charges for every minute, which is hard to make work at Indian clinic prices. With my own loop the platform fee is zero, and a real phone line adds about $0.007 a minute." },
      { q: "What does it do in an emergency?", a: "It must not give medical advice. It should send the caller to a person or to emergency care." },
      { q: "Does it say it's an AI?", a: "It never pretends to be human." },
    ],
    limits: "Say \"I built it and you can try the demo\". I also made a sales-call version using Jio as the example. That was a demo, not a contract with Jio.",
    words: [
      { w: "Latency", m: "The delay between you finishing and the agent starting to speak." },
      { w: "VAD", m: "Voice activity detection. Telling speech from silence." },
      { w: "LLM", m: "Large language model. It predicts text, which is why it can sound sure and be wrong." },
    ],
  },
  {
    id: "paralang",
    name: "paralang",
    what: "Lets a voice agent hear how you say it",
    main: true,
    link: { href: "https://github.com/shauryalowkeygotaura/paralang", label: "Open the code" },
    short: "Voice agents turn speech into text and lose the tone. paralang keeps it: pauses, pace, pitch and loudness.",
    long: [
      "\"Yes, fine\" said quickly and \"yes... fine\" said after three seconds mean different things, but the text is the same. paralang measures the sound itself and passes the agent a short note, like \"took a long time to answer\".",
      "I chose not to guess emotions. Emotion models are mostly trained on actors speaking English in studios, and I didn't trust them on Hinglish phone calls. So it only reports what it can measure.",
    ],
    flow: [
      { t: "Caller finishes a turn", d: "The sound clip is copied to paralang while the text is being made." },
      { t: "Measure it", d: "Pauses, speaking pace, pitch and loudness, in about 17 thousandths of a second." },
      { t: "Compare with the same caller", d: "Their first three turns set what is normal for them. That stays fixed for the call." },
      { t: "Is anything unusual?", d: "Clear signs, like a long silence, count alone. Judgement calls, like hesitant, need two signs together.", no: "Send the text with no note" },
      { t: "Add a note to the text", d: "The language model sees the words plus the tone note." },
      { t: "Reply in a fitting way", d: "It can slow down or leave longer pauses." },
    ],
    puzzles: [
      { q: "Some people always talk fast. How do you know when someone is rushed?", hint: "The same problem as the astronauts.", a: "Compare them with themselves. The first three turns become their normal, and it is frozen, so a slow change over the call still shows up." },
      { q: "A full analysis was too slow for a live call. What would you cut?", hint: "Not every measurement is needed before the reply.", a: "Do the pitch and loudness sums right away, and run the detailed voice analysis in the background. Nothing is lost and the caller doesn't wait." },
    ],
    asked: [
      { q: "Why not detect emotions?", a: "I'd be claiming something I can't check. Pauses and pitch are measurements. \"Angry\" is an opinion." },
      { q: "How accurate is it?", a: "The measurements are tested, but the cut-off points were set by judgement. They still need tuning on many real calls." },
    ],
    limits: "Don't call it emotion detection, and don't quote an accuracy number. There isn't one yet.",
    words: [
      { w: "Paralanguage", m: "Everything in speech besides the words. The linguistics term behind the name." },
      { w: "Prosody", m: "The rhythm, stress and melody of speech." },
      { w: "z-score", m: "How many typical steps away from normal a value is." },
    ],
  },
  {
    id: "nightcrew",
    name: "nightcrew",
    what: "A team of AI agents that builds Roblox games",
    main: true,
    short: "Thirteen AI agents pitch, design, write and check a Roblox game. The interesting part is the checker, not the writers.",
    long: [
      "AI models make things up, including game functions that don't exist. So I don't try to trust them. Every file goes through automatic checks, and if it fails, the error goes back to the agent to fix.",
      "I approve the work at three points. What I learned is that code passing every check can still be a bad or broken game, so a person has to play it.",
    ],
    flow: [
      { t: "Read the charts", d: "Public data on which Roblox games are growing." },
      { t: "Pitch and design", d: "Agents suggest a game and write the plan." },
      { t: "Do I approve?", d: "The first of three points where it waits for me.", no: "Back with my notes" },
      { t: "Agents write the code", d: "In stages: the main game first, then screens, saving and polish." },
      { t: "Does it pass the checks?", d: "Real compilers, a list of banned mistakes, and tests of the game's rules.", no: "The error goes back, up to 4 tries" },
      { t: "Play it", d: "In Roblox Studio with real key presses. This finds what the checks miss." },
      { t: "Publish by hand", d: "Nothing goes live on its own." },
    ],
    puzzles: [
      { q: "The AI calls a Roblox function that doesn't exist. You could tell it \"please don't\". What works better?", hint: "A request can be ignored. What can't be?", a: "A compiler that knows every real function and rejects the rest. Rules enforced by code beat rules written in a prompt." },
      { q: "Each file is correct on its own, but the game does nothing. What went wrong?", hint: "One file sends a message, another listens for a different name.", a: "The files never connected. Now the plan lists every message name first, and a check confirms both sides use the same one." },
    ],
    asked: [
      { q: "Is any game out?", a: "Not yet. The games run in the test studio, but none is published." },
      { q: "Why 13 agents and not one?", a: "Each has a small job and only the information it needs, which makes mistakes easier to catch. I haven't proven that 13 is the right number." },
      { q: "What did it teach you?", a: "Passing tests is not the same as working. A game once passed every check and showed nothing on screen." },
    ],
    limits: "Don't say it makes good games automatically. It makes code that passes checks, and the rest still needs a person.",
    words: [
      { w: "Agent", m: "An AI model with a role, tools and a goal, run in a loop." },
      { w: "Compiler check", m: "A program that reads code and rejects what can't work." },
      { w: "Hallucination", m: "When a model states something made up as if it were real." },
    ],
  },
  {
    id: "quant-lab",
    name: "quant-lab",
    what: "Shows why most trading strategies are luck",
    main: true,
    short: "A lab for testing trading rules on old market data, with no real money. Its job is to catch me fooling myself.",
    long: [
      "If you test 50 trading rules on old data, one will look great by pure chance. Most people show you that one. My lab keeps a permanent count of everything I have tried, and works out how good the best result would look from luck alone.",
      "My best strategy scored 0.89. With 48 tries, luck alone was expected to reach about 1.24. So I rejected it.",
    ],
    flow: [
      { t: "Write an exact rule", d: "For example: buy when the price is above its long-term average." },
      { t: "Run it on old prices", d: "Every trade pays costs, and it can only act the day after the signal." },
      { t: "Write it in the ledger", d: "Every try counts forever, including the failures." },
      { t: "Does it beat luck?", d: "Work out the best score you'd expect from that many random tries. The more you try, the higher the bar.", no: "Rejected, and it stays in the ledger" },
      { t: "Paper trade", d: "Follow it on new days with pretend money. Never restart it when it does badly." },
    ],
    puzzles: [
      { q: "You flip 48 coins ten times each. One lands heads 9 times. Is it a special coin?", hint: "How surprised would you be if you had flipped only one?", a: "Probably not. With 48 coins, one lucky run is expected. Strategies work the same way, so you must count how many you tried." },
      { q: "Your test buys at Monday's closing price because Monday's close gave the signal. What's wrong?", hint: "When did you know the closing price?", a: "You used information you didn't have yet. That is called lookahead. The lab always trades on the next day." },
    ],
    asked: [
      { q: "Did you make money?", a: "No, and there is no real money in it. My strategy returned 22.5% in the test when simply holding the index returned 28.6%." },
      { q: "So what's the point?", a: "Learning how to tell a real effect from luck. The same problem comes up in medicine and psychology, wherever people test many ideas and report the best." },
    ],
    proof: ["Best score 0.89, luck threshold 1.24 after 48 tries: rejected."],
    limits: "It's a statistics project, not a money-making one.",
    words: [
      { w: "Sharpe ratio", m: "Return compared with how bumpy the ride was. Higher is better." },
      { w: "Deflated Sharpe", m: "The same score, corrected for how many strategies you tried." },
      { w: "Overfitting", m: "Learning the noise in old data instead of a real pattern." },
    ],
  },
  {
    id: "heart",
    name: "Voice agent study (HEART)",
    what: "Rules, AI or both: which fails less?",
    main: true,
    short: "A small experiment comparing three ways to build a receptionist: fixed rules, an AI model, and a mix.",
    long: [
      "I ran 30 made-up clinic calls through all three and scored each result. Rules and the mix each completed 16 of 30. The AI completed 14.",
      "That difference is far too small to mean anything with 30 calls. The most useful finding was a mistake in my design: the mix never once used its AI half, because the rules always found some match.",
    ],
    flow: [
      { t: "Write 30 call scenarios", d: "Bookings, questions and calls that need a person." },
      { t: "Run each through three systems", d: "Rules only, AI only, and rules with AI as backup. That makes 90 results." },
      { t: "Score every result", d: "Did it finish the task? If not, which kind of failure was it?" },
      { t: "Is the difference real?", d: "A statistical test asks how often chance alone would give this gap.", no: "Report it as not significant" },
      { t: "Look at how each one failed", d: "The rules misread what callers wanted more often. The AI gave vague actions more often." },
    ],
    puzzles: [
      { q: "The mix scored exactly the same as rules alone: 16 of 30. What would you check first?", hint: "When does the AI half get to run?", a: "Whether the AI half ever ran. It only ran when no rule matched, and in all 30 calls some rule matched." },
      { q: "You wrote the test calls, the rules and the scores yourself. Why is that a problem?", hint: "Whose wording do the rules recognise?", a: "The rules were tuned to my own way of writing, so they look better than they are. It needs a second person to score without knowing which system is which." },
    ],
    asked: [
      { q: "What did you prove?", a: "Nothing yet, and the paper says so. It is a pilot. It showed me what to fix before a bigger study." },
      { q: "What does p > 0.60 mean?", a: "If the systems were really equal, a gap at least this big would show up more than 60% of the time. So it is no evidence of a difference." },
    ],
    limits: "Say \"pilot study\". Thirty calls and one scorer can't support a bigger claim.",
    words: [
      { w: "Confidence interval", m: "The range of true values that fit the data. Here it was very wide: 36% to 70%." },
      { w: "Inter-rater reliability", m: "How well two people agree when they score the same thing separately." },
    ],
  },
  {
    id: "open-source",
    name: "Open source at Microsoft",
    what: "Three changes merged into .NET Aspire",
    link: { href: "https://github.com/microsoft/aspire/pull/18089", label: "See the security fix" },
    short: "I fixed three problems in Aspire, Microsoft's open tool for running apps made of many parts. Their engineers reviewed and merged them.",
    long: ["The one to talk about is the security fix. Aspire could send secret values, like passwords, in plain text to other tools on the machine. My change hides them before they leave."],
    flow: [
      { t: "Find a reported bug", d: "From the project's public issue list." },
      { t: "Does it still happen?", d: "Many old reports were already fixed.", no: "Comment that it can be closed" },
      { t: "Fix it and add tests", d: "The tests prove the bug is gone and stop it coming back." },
      { t: "Review", d: "Microsoft's engineers and automatic tests check it." },
      { t: "Merged", d: "The change becomes part of Aspire. Three of mine did, in June 2026." },
    ],
    puzzles: [
      { q: "A tool needs to show an app's settings, but some are passwords. Where do you hide them?", hint: "If each screen hides them, what happens when someone adds a new screen?", a: "Before the data leaves the program that holds it. Then no screen or tool can leak them by mistake." },
    ],
    asked: [
      { q: "How big were the changes?", a: "Small. The skill was finding the right place in a huge codebase and getting through review." },
    ],
    limits: "Say three merged pull requests at Microsoft. Leave PyTorch out: that one was closed without being merged.",
  },
  {
    id: "taste-engine",
    name: "taste-engine",
    what: "Teaches an AI coding tool your design taste",
    link: { href: "https://github.com/shauryalowkeygotaura/taste-engine", label: "Open the code" },
    short: "AI-made websites all look alike. This remembers what you like and dislike, for each project, and applies it next time.",
    long: ["You give it pictures you like and it writes down the colours, type and mood as rules. When you correct it, it writes that down too. If you make the same correction twice, it becomes a fixed rule."],
    flow: [
      { t: "Collect pictures you like", d: "Dropped in a folder for that project." },
      { t: "Turn them into written rules", d: "Colours, type, spacing, motion." },
      { t: "Design with the rules", d: "Project rules win over your general ones." },
      { t: "Did you correct it?", d: "Every correction goes in a journal.", no: "Keep the rules as they are" },
      { t: "Repeated corrections become rules", d: "Two of the same kind is enough." },
    ],
    puzzles: [
      { q: "You say \"make it darker\" once. Should every future design be dark?", hint: "It might have been about that one page.", a: "No. Keep it as a note, and only make it a rule when it happens again." },
    ],
    asked: [{ q: "Does it train a model?", a: "No. It writes text rules that the AI reads before it starts. That makes them easy to see and change." }],
    limits: "It hasn't been measured in a study. It is a tool I use.",
  },
  {
    id: "graphify",
    name: "graphify",
    what: "Turns a pile of documents into a linked map",
    short: "Give it a folder of documents and it finds the ideas in them, and links the ideas that belong together.",
    long: ["Search finds files. This finds ideas. If four documents mention the same idea, they all point to one note. Four short test documents became 25 ideas with 24 links."],
    flow: [
      { t: "Read each document", d: "One AI request per file." },
      { t: "Pull out ideas and links", d: "For example: \"context window\" limits \"memory\"." },
      { t: "Same idea as before?", d: "Names are cleaned up, so \"Agents\" and \"agent\" match.", no: "Make a new note" },
      { t: "Merge into one note", d: "It keeps links back to every source." },
      { t: "Draw the map", d: "Groups of closely linked ideas get found automatically." },
    ],
    puzzles: [
      { q: "Should each dot on the map be a file or an idea?", hint: "What happens when one idea appears in ten files?", a: "An idea. Then ten files meet at one dot, and you see a connection you would have missed." },
    ],
    asked: [{ q: "What is the hardest part?", a: "Deciding when two names mean the same idea. Too loose and different ideas merge. Too strict and the map falls into pieces." }],
    limits: "The AI picks the ideas, so it can miss some or invent a link. Every note links to its source so you can check.",
    words: [{ w: "Knowledge graph", m: "Facts stored as things and the links between them." }],
  },
  {
    id: "video",
    name: "Video pipelines",
    what: "From a topic to a finished video, on their own",
    short: "Programs that write, narrate, draw and edit videos, and run every day on free cloud machines.",
    long: ["There are a few: philosopher quotes, true survival stories, and an animated version of me that talks. They share one idea: split the work into steps, save after each step, and check the result before it is used."],
    flow: [
      { t: "Pick a topic", d: "Based on what is already working for others." },
      { t: "Write the script", d: "An AI model drafts it." },
      { t: "Does it pass the fact check?", d: "Quotes are checked separately, because the AI invented some.", no: "Thrown away, try another" },
      { t: "Make the voice and pictures", d: "Captions follow the timing of each word. Drawings are made by code." },
      { t: "Put it together", d: "A free tool called FFmpeg joins it all." },
      { t: "A person looks at it", d: "The numbers can pass while the picture shows the wrong thing." },
    ],
    puzzles: [
      { q: "The AI gives you a great Camus quote. How do you know he said it?", hint: "Asking the same AI \"are you sure?\" isn't much of a test.", a: "Use several separate checks, and reject when unsure. About half the real quotes get thrown away too, which I accept to keep fake ones out." },
    ],
    asked: [{ q: "Do they get many views?", a: "The philosopher account got almost none. Making videos automatically was the easy part. Making ones people want is the hard part." }],
    limits: "Talk about the engineering, not the audience.",
  },
  {
    id: "reel-brain",
    name: "reel-brain",
    what: "Turns saved reels into searchable notes",
    short: "I save a lot of useful reels and never watch them again. This writes down what each one says and shows.",
    long: ["It listens to the reel, looks at a few frames, and writes a short note. Notes on the same topic are then joined into one guide."],
    flow: [
      { t: "Collect saved reels", d: "From my own account." },
      { t: "Listen and look", d: "Whisper writes down the speech. A vision model reads a few frames." },
      { t: "Write a note", d: "What it claims, and how to use it." },
      { t: "Join notes by topic", d: "Many reels become one guide." },
      { t: "Do I approve it?", d: "Anything that would change how my tools work waits for me.", no: "It stays a draft" },
    ],
    puzzles: [
      { q: "A reel has no speech, only text on screen. What does your transcript say?", hint: "Which part of the video holds the information?", a: "Nothing useful. That is why it also looks at frames." },
    ],
    asked: [{ q: "Do you trust the notes?", a: "Not fully. One draft invented a step that was never in the reel, which is why I approve them by hand." }],
    limits: "A note says what the reel claimed. That doesn't make it true.",
  },
  {
    id: "outreach",
    name: "Outreach pipeline",
    what: "Finds clinics and drafts messages to them",
    short: "Finds local businesses that may need the phone receptionist, scores them, and drafts a message for each.",
    long: ["It collects public business listings, scores how good a fit each one is, and only contacts the strong ones, within daily limits. Every message sent or skipped is written to a log that shows if anyone edits it."],
    flow: [
      { t: "Collect businesses", d: "From public listings." },
      { t: "Fill in the gaps", d: "Phone, city, opening hours." },
      { t: "Is it a good fit?", d: "Each one gets a score from what is known about it.", no: "Skipped, and the reason is logged" },
      { t: "Draft a message", d: "Written for that business." },
      { t: "Send within limits", d: "In working hours, a few a day." },
      { t: "Log it", d: "Each entry is locked to the one before it." },
    ],
    puzzles: [
      { q: "How could a log prove that nobody changed an old entry?", hint: "What if each entry depended on the one before?", a: "Give each entry a code worked out from its own text plus the previous code. Change one, and every code after it stops matching." },
    ],
    asked: [{ q: "Isn't this spam?", a: "It would be if it wrote to everyone. That is why there is a score, a daily limit and a way to opt out." }],
    limits: "Keep this one short with professors. The receptionist is the better story.",
    words: [{ w: "Hash chain", m: "Records linked by codes, so a change to one breaks the rest. Blockchains use the same idea." }],
  },
  {
    id: "portfolio",
    name: "Portfolio site",
    what: "A website that rewrites and tests itself",
    link: { href: "https://revengine-studio.vercel.app", label: "Open the site" },
    short: "My website tries new wording, measures it, and goes back if it does worse.",
    long: ["Each day an AI suggests new text for the page. If visitors respond more than 10% worse, the old version comes back by itself. Returning visitors also see a page shaped by what they clicked last time."],
    flow: [
      { t: "Measure visitors", d: "What gets clicked and how far people scroll." },
      { t: "AI suggests new text", d: "Once a day." },
      { t: "Publish it", d: "Saved as a new version, so it can be undone." },
      { t: "Is it holding up?", d: "Compare with the version before.", no: "Go back to the old text" },
      { t: "Keep it", d: "It becomes the version to beat." },
    ],
    puzzles: [
      { q: "Ten people visit and six click, up from five. Is the new text better?", hint: "What if the same ten came back tomorrow?", a: "You can't tell. One click is noise. You need many more visitors before a small difference means anything." },
    ],
    asked: [{ q: "Does it work?", a: "The system works. The site doesn't have enough visitors to prove that the wording gets better." }],
    limits: "Don't claim it improves results. Say it is built to test for that.",
    words: [{ w: "A/B test", m: "Show two versions to random halves of your visitors and compare." }],
  },
  {
    id: "resume",
    name: "Resume Autopilot",
    what: "Makes a one-page resume for any job",
    link: { href: "https://shauryalowkeygotaura.github.io/resume-autopilot", label: "Open the tool" },
    short: "Type a job and it builds a one-page resume from your real history. It then checks that nothing was made up.",
    long: ["AI models like to improve a resume by inventing things. So after writing, a separate check compares every number and name with your real profile and warns you about anything that isn't there."],
    flow: [
      { t: "Your full profile", d: "Written once: everything you have really done." },
      { t: "Type the job", d: "For example: machine learning intern." },
      { t: "AI picks and rewrites", d: "It keeps the parts that matter for that job." },
      { t: "Is every fact in your profile?", d: "Numbers and names are looked up in the original.", no: "Shows a warning" },
      { t: "Fit it on one page", d: "The least useful lines go first. Then save as PDF." },
    ],
    puzzles: [
      { q: "How would you catch an invented number without asking an AI?", hint: "You have the original profile.", a: "Pull out every number and look for it in the profile. Simple code does that, and it can't be talked out of it." },
    ],
    asked: [{ q: "Can it catch every lie?", a: "No. It catches new numbers and names. It can't catch an exaggeration like \"led\" instead of \"helped\"." }],
    limits: "The check covers facts, not tone.",
  },
  {
    id: "seniors",
    name: "AI safety for seniors",
    what: "Free sessions on AI scams for old-age homes",
    short: "A free 45-minute session that teaches older people to spot AI scams, like a call in a grandchild's cloned voice.",
    long: ["A few seconds of audio can be enough to copy a voice. The session teaches one habit that works however good the fakes get: hang up, then call back on a number you already have."],
    flow: [
      { t: "An unexpected call", d: "A familiar voice needs money, fast." },
      { t: "Is it urgent, secret or about money?", d: "Those three are the warning signs.", no: "Carry on as normal" },
      { t: "Hang up", d: "A real relative will understand." },
      { t: "Call back on the number you know", d: "Never one the caller gave you." },
      { t: "Was it really them?", d: "Ask what happened.", no: "Report it on 1930, India's cyber-fraud line" },
      { t: "Now help", d: "You know who you are talking to." },
    ],
    puzzles: [
      { q: "Why not just teach people how a fake voice sounds?", hint: "Will next year's fakes sound the same?", a: "Fakes keep getting better, so listening harder stops working. Checking through another route still works." },
    ],
    asked: [{ q: "How many have you done?", a: "Give the real number on the day, even if it is zero. The outline and the list of homes are ready." }],
    limits: "Say \"I've designed it\" until the first session has happened.",
  },
  {
    id: "command-center",
    name: "Command Center",
    what: "This site: my daily list, tools and lessons",
    short: "One page that shows what to do today, ranked by what matters most, and runs without a server.",
    long: ["It is a plain set of files on GitHub, so it costs nothing to host. Even the Python in CP50 runs inside your own browser."],
    flow: [
      { t: "Goals and tasks", d: "Kept in simple text files." },
      { t: "Rank them", d: "An AI scores each task against my goals. Deadlines push tasks up." },
      { t: "Show today's list", d: "The page is built once and served as plain files." },
      { t: "Tick things off", d: "Saved in the browser and shared between my devices." },
    ],
    puzzles: [
      { q: "How can a site with no server run your Python code?", hint: "Where else is there a computer?", a: "On the visitor's machine. Python has been rebuilt to run inside the browser." },
    ],
    asked: [{ q: "Why build your own to-do app?", a: "Mostly to learn, and because I wanted my tasks ranked by my goals. A normal app would do the basics fine." }],
    limits: "Nice as a side note. Don't lead with it.",
    words: [{ w: "WebAssembly", m: "A format that lets languages like Python run in a browser at good speed." }],
  },
];
