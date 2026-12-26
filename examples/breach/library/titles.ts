// Every game the Library plays, one entry each: what a card and the player
// window say about it. The Education proposal pages in app-ui read this list
// and add their own planned titles around it.
import type { IconName } from "showcase";
import type { Band } from "./rules.js";

export type DemoId =
  | "phish"
  | "dms"
  | "keys"
  | "mystery"
  | "phone"
  | "passphrase"
  | "cipher"
  | "stranger"
  | "frontdesk"
  | "homenet"
  | "harden"
  | "deepfake"
  | "loghunt"
  | "patch"
  | "threatmodel"
  | "injection"
  | "ctf"
  | "supplychain"
  | "dayjob"
  | "defend"
  | "tap"
  | "webpage"
  | "mods"
  | "qr"
  | "chatbot"
  | "toogood"
  | "lockedout"
  | "backup"
  | "evidence"
  | "extension"
  | "wifi"
  | "upstander";

export type Track = "Spot it" | "Protect it" | "Investigate it" | "Build it";

/** The Library's four games, one per track. Each is a set of mechanics with
 *  content packs (game-bible/reviews/minigame-consolidation.md); a teacher
 *  still assigns a pack by its own name. */
export const TRACKS: { id: Track; icon: IconName; text: string; play: string }[] = [
  {
    id: "Spot it",
    icon: "eye",
    text: "Tell what’s real from what’s a trick: scams, fake sites and false stories.",
    play: "Flag what looks off, then make the call.",
  },
  {
    id: "Protect it",
    icon: "shield-check",
    text: "Keep yourself, your accounts and other people safe.",
    play: "Set it up, then see what each choice cost.",
  },
  {
    id: "Investigate it",
    icon: "search",
    text: "Follow evidence, find what happened, report it.",
    play: "Read the clues, pick the steps, say who to tell.",
  },
  {
    id: "Build it",
    icon: "code",
    text: "Design and defend systems, like the people who do it for a living.",
    play: "Trace, rank and fix, under real limits.",
  },
];

export interface GameTitle {
  /** The link's `?g=`; a high-school game's is its name, so old links land. */
  id: string;
  demo: DemoId;
  name: string;
  icon: IconName;
  tone: string;
  /** The corner badge on the thumbnail, like a video's length. */
  badge: string;
  grades: string;
  kicker: string;
  summary: string;
  practice: string;
  track: Track;
  /** The grade bands that play it. */
  bands: Band[];
}

export const GAME_TITLES: GameTitle[] = [
  {
    id: "phish",
    demo: "phish",
    name: "Phish or Legit",
    icon: "mouse-pointer",
    tone: "#60a5fa",
    badge: "8 rounds",
    grades: "Every grade · four levels",
    kicker: "Email and texts",
    summary:
      "Emails and texts from a student’s week. Flag what looks off, then call it: phish or legit. It adapts as you play.",
    practice: "Spotting fakes and knowing why they’re fake",
    track: "Spot it",
    bands: ["K-2", "3-5", "6-8", "9-12"],
  },
  {
    id: "dms",
    demo: "dms",
    name: "Red-flag DMs",
    icon: "message-square",
    tone: "#e879f9",
    badge: "4 chats",
    grades: "Every grade · four levels",
    kicker: "Social media",
    summary:
      "A stranger, or a friend’s hacked account, slides into the DMs. Tap the red flags, then choose what to do.",
    practice: "Recognizing scams, fake offers and account-takeover tricks",
    track: "Spot it",
    bands: ["K-2", "3-5", "6-8", "9-12"],
  },
  {
    id: "keys",
    demo: "keys",
    name: "Who gets the keys?",
    icon: "key",
    tone: "#f5c451",
    badge: "3 apps",
    grades: "Every grade · four levels",
    kicker: "From Path to Launch",
    summary:
      "Apps ask for everything at once. Give each one only the access its job needs, then install.",
    practice: "Least privilege: only the access a job needs",
    track: "Protect it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "mystery",
    demo: "mystery",
    name: "“Something feels off”",
    icon: "search",
    tone: "#a78bfa",
    badge: "2 cases",
    grades: "Every grade · four levels",
    kicker: "Mystery",
    summary: "Examine the clues, work out what happened, and say who to tell.",
    practice: "Following clues to a problem, then reporting it",
    track: "Investigate it",
    bands: ["K-2", "3-5", "6-8", "9-12"],
  },
  {
    id: "phone",
    demo: "phone",
    name: "Phone check-up",
    icon: "lock",
    tone: "#2dd4bf",
    badge: "7 checks",
    grades: "Every grade · four levels",
    kicker: "Mobile devices",
    summary:
      "A private self-check of the settings that matter. Nothing is saved or sent.",
    practice: "Reviewing app permissions, lock screens and MFA",
    track: "Protect it",
    bands: ["K-2", "3-5", "6-8", "9-12"],
  },
  {
    id: "tap",
    demo: "tap",
    name: "Ask Before You Tap",
    icon: "hand",
    tone: "#e879f9",
    badge: "8 pop-ups",
    grades: "Grades K–2",
    kicker: "Spot it · Tablet games",
    summary:
      "A garden game on a pretend tablet. Prizes, buy buttons, downloads and chat messages pop up between ordinary game moments. Keep playing, or ask a grown-up? Every screen is read aloud.",
    practice:
      "Asking a grown-up before buying, downloading or chatting in a game",
    track: "Spot it",
    bands: ["K-2"],
  },
  {
    id: "upstander",
    demo: "upstander",
    name: "Stop, Block, Tell",
    icon: "users",
    tone: "#e879f9",
    badge: "8 moments",
    grades: "Grades K–2",
    kicker: "Spot it · Kind online",
    summary:
      "Comments land under drawings in a pretend kids’ art app. Most are friendly. When one is unkind, to you or a friend, the child uses the app itself: close the reply box, block, and tell a grown-up. The unkind words are never shown. Every screen is read aloud.",
    practice:
      "What to do when someone is unkind online: stop, block, tell a grown-up, and help a friend",
    track: "Spot it",
    bands: ["K-2"],
  },
  {
    id: "webpage",
    demo: "webpage",
    name: "Fix the Web Page",
    icon: "code",
    tone: "#60a5fa",
    badge: "2 builds · 5 fixes",
    grades: "Grades 3–5",
    kicker: "Build it · Code",
    summary:
      "Change a class web page’s code and watch it change. Then find the one line that makes someone else’s version misbehave, and fix it.",
    practice:
      "Seeing that apps are made of code, and spotting a line that doesn’t belong",
    track: "Build it",
    bands: ["3-5"],
  },
  {
    id: "backup",
    demo: "backup",
    name: "Backup Rescue",
    icon: "save",
    tone: "#2dd4bf",
    badge: "2 bad days",
    grades: "Grades 3–5",
    kicker: "Protect it · Backups",
    summary:
      "Choose where each of Maya’s things is backed up, then live through a bad day: a deleted file, a pop-up virus, a splash. See what comes back, fix the plan, try again.",
    practice: "Keeping a copy somewhere else, and saying yes to updates",
    track: "Protect it",
    bands: ["3-5"],
  },
  {
    id: "mods",
    demo: "mods",
    name: "Mod or Malware?",
    icon: "package",
    tone: "#e879f9",
    badge: "3 stages",
    grades: "Grades 6–8",
    kicker: "Spot it · Gaming",
    summary:
      "Install or skip game mods and cheats, handle a stranger in voice chat who wants to move apps, then find out how a stolen account ended up for sale.",
    practice:
      "Getting mods only from the official store, and locking down a gaming account",
    track: "Spot it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "passphrase-lab",
    demo: "passphrase",
    name: "Passphrase Lab",
    icon: "key",
    tone: "#2dd4bf",
    badge: "Grades 9–10",
    grades: "Grades 9–10",
    kicker: "Protect it · Sandbox",
    summary:
      "Build passwords and passphrases and watch how long a guessing attack would take. Then see what happens when the same password is reused on a site that gets breached, and try a passkey instead.",
    practice:
      "Length beats complexity, reuse is the real risk, and why password managers, passkeys and MFA exist.",
    track: "Protect it",
    bands: ["3-5", "6-8", "9-12"],
  },
  {
    id: "cipher-room",
    demo: "cipher",
    name: "Cipher Room",
    icon: "lock",
    tone: "#60a5fa",
    badge: "Grades 9–10",
    grades: "Grades 9–10",
    kicker: "Build it · Escape room",
    summary:
      "Escape a locked lab by cracking a chain of codes: a shift cipher, a keyword cipher and a hash you can’t reverse, which students met in grades 6 to 8, then the lock that is new here: a public-key lock you open without ever sharing a secret.",
    practice:
      "How encryption and hashing protect data, and why modern encryption doesn’t rely on keeping the method secret.",
    track: "Build it",
    bands: ["3-5", "6-8", "9-12"],
  },
  {
    id: "what-can-a-stranger-learn",
    demo: "stranger",
    name: "What Can a Stranger Learn?",
    icon: "eye",
    tone: "#2dd4bf",
    badge: "Grades 9–10",
    grades: "Grades 9–10",
    kicker: "Protect it · Investigation",
    summary:
      "Look through a made-up student’s public posts and list what a stranger could find out: school, schedule, pet’s name, hometown. Then fix their privacy settings and watch the list shrink.",
    practice:
      "Oversharing is the raw material for scams and account recovery tricks. Privacy settings are a security control.",
    track: "Protect it",
    bands: ["K-2", "3-5", "6-8", "9-12"],
  },
  {
    id: "front-desk-call",
    demo: "frontdesk",
    name: "Front Desk Call",
    icon: "bell",
    tone: "#e879f9",
    badge: "Grades 9–11",
    grades: "Grades 9–11",
    kicker: "Spot it · Branching dialogue",
    summary:
      "You’re at the front desk of a summer job. A caller says they’re from IT and needs a password reset code. Each reply opens a new branch, and the caller gets more convincing.",
    practice:
      "Pretexting and phone scams, checking a caller another way, and saying no politely.",
    track: "Spot it",
    bands: ["9-12"],
  },
  {
    id: "home-network-map",
    demo: "homenet",
    name: "Home Network Map",
    icon: "network",
    tone: "#2dd4bf",
    badge: "Grades 10–11",
    grades: "Grades 10–11",
    kicker: "Protect it · Interactive diagram",
    summary:
      "Map a family’s Wi-Fi: phones, a game console, a smart speaker and one device nobody recognizes. Change the router’s default password, update it, and put the smart devices on their own network.",
    practice:
      "How home networks connect, default passwords, updates, and keeping risky devices apart.",
    track: "Protect it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "harden-the-lab",
    demo: "harden",
    name: "Harden the Lab",
    icon: "shield-check",
    tone: "#60a5fa",
    badge: "Grades 10–12",
    grades: "Grades 10–12",
    kicker: "Build it · Simulation, in teams",
    summary:
      "A simulated school computer arrives misconfigured: a guest account left on, the firewall off, old software, a weak password rule. Teams find and fix each problem for points, and a clock counts up toward a team best.",
    practice:
      "Securing a real system step by step, the way high school teams do in CyberPatriot.",
    track: "Build it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "deepfake-or-real",
    demo: "deepfake",
    name: "Deepfake or Real?",
    icon: "radio",
    tone: "#e879f9",
    badge: "Grades 10–12",
    grades: "Grades 10–12",
    kicker: "Spot it · Quick rounds",
    summary:
      "A voicemail from “Mom” asking for money, a celebrity giveaway video, a photo of a teacher. Decide what’s real, then pick how you’d check: call back, use a family code word, find the original.",
    practice:
      "AI-made voices, images and video, and checking through a second channel instead of trusting your eyes.",
    track: "Spot it",
    bands: ["K-2", "3-5", "6-8", "9-12"],
  },
  {
    id: "log-hunt",
    demo: "loghunt",
    name: "Log Hunt",
    icon: "activity",
    tone: "#a78bfa",
    badge: "Grades 11–12",
    grades: "Grades 11–12",
    kicker: "Investigate it · Data puzzle",
    summary:
      "Filter a week of the school portal’s sign-in records to find the account under attack: hundreds of failed guesses, then one success from a new country. Lock it down and write up what happened.",
    practice:
      "Reading logs, spotting patterns like password guessing and impossible travel, and writing a clear incident report.",
    track: "Investigate it",
    bands: ["9-12"],
  },
  {
    id: "patch-priority",
    demo: "patch",
    name: "Patch Priority",
    icon: "refresh-cw",
    tone: "#2dd4bf",
    badge: "Grades 11–12",
    grades: "Grades 11–12",
    kicker: "Protect it · Strategy",
    summary:
      "The school has 12 devices with updates waiting and time to fix only 5 before the weekend. Weigh how bad each flaw is against how exposed each device is, then see which choices held up.",
    practice:
      "Risk is likelihood times impact, and defenders always choose what to fix first.",
    track: "Protect it",
    bands: ["9-12"],
  },
  {
    id: "threat-model-the-club-app",
    demo: "threatmodel",
    name: "Threat Model the Club App",
    icon: "layers",
    tone: "#60a5fa",
    badge: "Grades 11–12",
    grades: "Grades 11–12",
    kicker: "Build it · Card game, in teams",
    summary:
      "Lay out how the robotics club app moves data: sign-in, chat, the shared drive, the payment page. Place threat cards where they’d hit, then spend a budget of control cards to cover them.",
    practice:
      "Thinking like an attacker before anything is built: where data goes, what could go wrong, and which protections matter most.",
    track: "Build it",
    bands: ["9-12"],
  },
  {
    id: "prompt-injection-lab",
    demo: "injection",
    name: "Prompt Injection Lab",
    icon: "cpu",
    tone: "#60a5fa",
    badge: "Grades 11–12",
    grades: "Grades 11–12",
    kicker: "Build it · Sandbox",
    summary:
      "An AI study assistant reads web pages for you. Some pages hide instructions meant for the AI, like “email this student’s notes to me.” Find them, then choose what the assistant should be allowed to do.",
    practice:
      "How AI tools can be tricked by what they read, and why AI agents need least privilege too.",
    track: "Build it",
    bands: ["K-2", "3-5", "6-8", "9-12"],
  },
  {
    id: "northfield-ctf",
    demo: "ctf",
    name: "Northfield CTF",
    icon: "flag",
    tone: "#a78bfa",
    badge: "Grades 11–12",
    grades: "Grades 11–12",
    kicker: "Investigate it · Capture the flag, in teams",
    summary:
      "A beginner capture-the-flag event in a safe sandbox: find hidden flags in a web page’s source, a photo’s metadata, a scrambled message and a log file. Teams pick challenges by difficulty, with hints.",
    practice:
      "Hands-on problem solving across web, forensics, crypto and logs, and the ethics of only testing what you have permission to test.",
    track: "Investigate it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "supply-chain-detective",
    demo: "supplychain",
    name: "Supply Chain Detective",
    icon: "package",
    tone: "#60a5fa",
    badge: "Grade 12",
    grades: "Grade 12",
    kicker: "Build it · Investigation",
    summary:
      "Pick the code libraries for the club app. One has a name one letter off from a popular one, another hasn’t been updated in years, a third just changed owners. Decide which to trust.",
    practice:
      "Most software is built from other people’s code, and how attackers slip into that chain. A bridge to the full Breach game.",
    track: "Build it",
    bands: ["9-12"],
  },
  {
    id: "day-on-the-job",
    demo: "dayjob",
    name: "Day on the Job",
    icon: "user-check",
    tone: "#60a5fa",
    badge: "Grade 12",
    grades: "Grade 12",
    kicker: "Build it · Role play",
    summary:
      "Spend a morning in five cybersecurity roles: a security analyst triaging alerts, a tester hired to break in with permission, a privacy officer, an incident responder and a security engineer. Each ends with how an alum got that job.",
    practice:
      "What these jobs involve day to day, how they connect, and real paths into the field.",
    track: "Build it",
    bands: ["9-12"],
  },
  {
    id: "defend-northfield",
    demo: "defend",
    name: "Defend Northfield",
    icon: "shield-alert",
    tone: "#60a5fa",
    badge: "Grade 12",
    grades: "Grade 12",
    kicker: "Build it · Team capstone, over several weeks",
    summary:
      "Teams take over security for the fictional Northfield school district: map its systems, harden them, then defend them in a sandbox while another team plays the attacker. It ends with a short briefing to a panel, alumni included.",
    practice:
      "Everything from grades 9 to 11 in one system, plus explaining risks and choices to people who aren’t experts, the way security teams brief leadership.",
    track: "Build it",
    bands: ["9-12"],
  },
  {
    id: "qr-check",
    demo: "qr",
    name: "QR Check",
    icon: "search",
    tone: "#e879f9",
    badge: "Grades 9–10",
    grades: "Grades 9–10",
    kicker: "Spot it · Quick rounds",
    summary:
      "Posters, a parking meter, a cafeteria menu, a door tag: scan each QR code with a pretend phone camera, read where it really goes, and decide whether to open it. Then handle the one that opened anyway.",
    practice:
      "QR codes are links you can’t read by eye. Preview before you open, and watch for stickers over the real code.",
    track: "Spot it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "what-not-to-tell-a-chatbot",
    demo: "chatbot",
    name: "What Not to Tell a Chatbot",
    icon: "message-square",
    tone: "#60a5fa",
    badge: "Grades 9–11",
    grades: "Grades 9–11",
    kicker: "Build it · Drafts and settings",
    summary:
      "Seven messages you’re about to send to a school study helper and a free companion app. Send, edit out the private part, or hold it. Then set the app’s memory and data settings and see what it kept.",
    practice:
      "AI tools are useful; the skill is what to leave out, and which tools your school has approved.",
    track: "Build it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "too-good-to-be-true",
    demo: "toogood",
    name: "Too Good to Be True",
    icon: "credit-card",
    tone: "#e879f9",
    badge: "Grades 9–12",
    grades: "Grades 9–12",
    kicker: "Spot it · Cases",
    summary:
      "A sneaker sale, a payment sent “by mistake”, a gift-card text from “your aunt”, an internship with a fee, and plenty of real deals. Inspect each one, check another way, then decide. Last, what to do if you already paid.",
    practice:
      "Fake stores, payment-app and gift-card scams, fake jobs, and the steps that get money back.",
    track: "Spot it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "locked-out",
    demo: "lockedout",
    name: "Locked Out",
    icon: "lock",
    tone: "#2dd4bf",
    badge: "Grades 9–10",
    grades: "Grades 9–10",
    kicker: "Protect it · Simulation",
    summary:
      "On Monday, set up an account’s two-step sign-in, backup codes and recovery email. On Friday it gets taken over, and how you get back in depends on Monday. Then read the activity log for what the attacker did.",
    practice:
      "Two-step sign-in, passkeys and backup codes, and why recovery has to be set up before you need it.",
    track: "Protect it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "extension-inspector",
    demo: "extension",
    name: "Extension Inspector",
    icon: "globe",
    tone: "#2dd4bf",
    badge: "Grades 9–12",
    grades: "Grades 9–12",
    kicker: "Protect it · Store and audit",
    summary:
      "Judge six browser extensions from their store pages and permission lists, then find the one already installed that changed after an update.",
    practice:
      "Least privilege for browser extensions: what an extension can see, and why a new owner matters.",
    track: "Protect it",
    bands: ["9-12"],
  },
  {
    id: "caf-wi-fi",
    demo: "wifi",
    name: "Café Wi-Fi",
    icon: "activity",
    tone: "#2dd4bf",
    badge: "Grades 9–10",
    grades: "Grades 9–10",
    kicker: "Protect it · Simulation",
    summary:
      "Pick the café’s real network over a lookalike, decide what’s safe to do on it, then set which apps can see your location.",
    practice: "Public Wi-Fi, lookalike networks, HTTPS and location sharing.",
    track: "Protect it",
    bands: ["6-8", "9-12"],
  },
  {
    id: "save-the-evidence",
    demo: "evidence",
    name: "Save the Evidence",
    icon: "file-text",
    tone: "#a78bfa",
    badge: "Grades 9–10",
    grades: "Grades 9–10",
    kicker: "Investigate it · Scenarios",
    summary:
      "A hacked friend’s account, mean comments, a fake teacher account, an edited photo in a group chat. Put the steps in order, screenshot to report to block, and pick the right adult to tell.",
    practice:
      "Saving evidence, reporting in the app, and telling a trusted adult early, without blame.",
    track: "Investigate it",
    bands: ["6-8", "9-12"],
  },
];

export const gameTitle = (id: string | null) =>
  GAME_TITLES.find((t) => t.id === id) ??
  GAME_TITLES.find((t) => t.demo === id);
