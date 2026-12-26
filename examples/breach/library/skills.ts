import type { DemoId, Track } from "./titles.js";

// ── Skills ────────────────────────────────────────────────────────────────
/** The engine scores skills, not games: one skill shows up in many games, so a
 *  weakness found in one game can be practiced in another. Each game's
 *  evidence map (game bible TIE-9) tags its actions with these ids. */
export interface Skill {
  id: string;
  /** The name a security professional would recognize. */
  name: string;
  /** The same skill in a student's words. */
  plain: string;
  /** Where it sits in the NIST Cybersecurity Framework's core functions. */
  csf: "Identify" | "Protect" | "Detect" | "Respond" | "Recover";
  track: Track;
  games: DemoId[];
}

export const SKILLS: Skill[] = [
  {
    id: "sender",
    name: "Phishing and sender verification",
    plain: "Checking who a message is really from",
    csf: "Detect",
    track: "Spot it",
    games: ["phish", "dms", "frontdesk", "toogood", "deepfake"],
  },
  {
    id: "links",
    name: "URL and domain analysis",
    plain: "Reading where a link or code really goes",
    csf: "Detect",
    track: "Spot it",
    games: ["phish", "qr", "wifi", "toogood"],
  },
  {
    id: "pressure",
    name: "Social engineering tactics",
    plain: "Noticing pressure, urgency and offers too good to be true",
    csf: "Detect",
    track: "Spot it",
    games: ["phish", "toogood", "frontdesk", "tap", "dms"],
  },
  {
    id: "fakes",
    name: "Synthetic media detection",
    plain: "Telling real media from faked media",
    csf: "Detect",
    track: "Spot it",
    games: ["deepfake", "evidence"],
  },
  {
    id: "people",
    name: "Online contact risk and harassment response",
    plain: "Handling strangers and unkind people online",
    csf: "Respond",
    track: "Spot it",
    games: ["dms", "upstander", "tap", "stranger"],
  },
  {
    id: "passwords",
    name: "Authentication and MFA",
    plain: "Passwords, passkeys and two-step sign-in",
    csf: "Protect",
    track: "Protect it",
    games: ["passphrase", "lockedout", "phone"],
  },
  {
    id: "permissions",
    name: "Least privilege and access control",
    plain: "Giving apps and people only the access they need",
    csf: "Protect",
    track: "Protect it",
    games: ["keys", "extension", "mods", "phone", "wifi"],
  },
  {
    id: "privacy",
    name: "Data privacy and minimization",
    plain: "Keeping personal information private",
    csf: "Protect",
    track: "Protect it",
    games: ["stranger", "chatbot", "phone", "wifi"],
  },
  {
    id: "updates",
    name: "Patching, hardening and backups",
    plain: "Updates, backups and safe settings",
    csf: "Protect",
    track: "Protect it",
    games: ["patch", "backup", "harden", "homenet"],
  },
  {
    id: "clues",
    name: "Log analysis and threat hunting",
    plain: "Following clues to what happened",
    csf: "Detect",
    track: "Investigate it",
    games: ["mystery", "loghunt", "ctf", "evidence"],
  },
  {
    id: "respond",
    name: "Incident response and evidence preservation",
    plain: "Responding: report, save evidence, tell the right adult",
    csf: "Respond",
    track: "Investigate it",
    games: ["evidence", "lockedout", "toogood", "upstander"],
  },
  {
    id: "trust",
    name: "Software supply chain security",
    plain: "Deciding which software to trust",
    csf: "Identify",
    track: "Investigate it",
    games: ["supplychain", "mods", "extension"],
  },
  {
    id: "design",
    name: "Threat modeling and secure design",
    plain: "Finding the weak spots in how something is built",
    csf: "Identify",
    track: "Build it",
    games: ["threatmodel", "webpage", "defend", "harden"],
  },
  {
    id: "ai",
    name: "AI security and prompt injection",
    plain: "Using AI safely",
    csf: "Protect",
    track: "Build it",
    games: ["injection", "chatbot", "deepfake"],
  },
  {
    id: "code",
    name: "Secure coding and cryptography",
    plain: "Reading and fixing code",
    csf: "Protect",
    track: "Build it",
    games: ["webpage", "cipher", "ctf", "supplychain"],
  },
];

/** The skill ids a game shows evidence of, until each item carries its own. */
export const skillsFor = (game: DemoId) =>
  SKILLS.filter((s) => s.games.includes(game)).map((s) => s.id);
