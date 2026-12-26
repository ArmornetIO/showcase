// The Field Guide: the in-game glossary. One card per concept, two or three
// plain sentences, and a real-world example to look up. Cards unlock at the
// end of the mission that teaches them.
//
// The outline asks that every real incident be checked before it is named on a
// card, so the ones that name one say so in `check`.
import type { GuideCard } from './types.js';

export interface MainCard extends GuideCard {
	topic: string;
	/** Where it is taught: mission numbers, 11 for the finale. */
	taught: number[];
	/** A real incident named here still needs its details verified. */
	check?: boolean;
}

export const GUIDE: MainCard[] = [
	{
		id: 'identity',
		title: 'Identity is the first link',
		topic: 'Social engineering and stolen credentials',
		taught: [1, 11],
		body: 'A stolen login is not a break-in. It is a legitimate session in the wrong hands, so every system downstream trusts it. The help desk, password resets and MFA enrollment are part of the supply chain.',
		lookup: 'Help desk social engineering and MFA reset attacks.'
	},
	{
		id: 'one-letter',
		title: 'One letter off',
		topic: 'Typosquatting and new-package risk',
		taught: [2],
		body: 'Attackers publish packages whose names are one keystroke from a popular one, and wait for a typo. A package that is days old, has an install script and almost no downloads deserves a second look before it runs.',
		lookup: 'Typosquatting on npm and PyPI.'
	},
	{
		id: 'editor',
		title: 'Your editor is a dependency',
		topic: 'Editor and extension risk',
		taught: [3],
		body: "Editor extensions run with the developer's own access to code, terminals and tokens. A trusted extension can change hands or ship a bad update, so an extension is reviewed like any package and the list of allowed ones is kept short.",
		lookup: 'Malicious or hijacked editor extensions.'
	},
	{
		id: 'where-built',
		title: 'Where code is built',
		topic: 'Build environment integrity and signing',
		taught: [4],
		body: 'What runs in production is only as trustworthy as the machine that built it. Clean build runners, signed releases and a signature check before deploy prove that what shipped is what was built.',
		lookup: 'Build pipeline compromises and artifact signing.'
	},
	{
		id: 'speed',
		title: 'Speed of the threat',
		topic: 'Self-spreading package compromise',
		taught: [5],
		body: 'Some malware steals publishing tokens and republishes itself into every package the victim maintains. It can reach thousands of projects in hours, faster than manual review or a weekly scan.',
		lookup: 'The Shai-Hulud npm worm.',
		check: true
	},
	{
		id: 'discovered',
		title: 'Discovered, not declared',
		topic: 'Vendor discovery from real use',
		taught: [6],
		body: "The vendor list a company declares is rarely the one it uses. SDKs in the code, domains in DNS and invoices in finance show who the company really depends on, approved or not.",
		lookup: 'Shadow IT and unapproved SaaS.'
	},
	{
		id: 'trust-decision',
		title: 'Trust as a decision, not a default',
		topic: 'Point-in-time vs continuous assessment',
		taught: [7],
		body: 'A security questionnaire is accurate on the day it is signed and silent afterward. Vendors change, get breached and ship new versions, so trust is renewed by watching them over time, not assumed from last year.',
		lookup: 'Continuous vendor monitoring.'
	},
	{
		id: 'didnt-write',
		title: "The code you didn't write",
		topic: 'Open source maintainer risk',
		taught: [8],
		body: 'Much of any application is open source, often kept up by one or two volunteers. When a maintainer burns out or hands a project to a stranger, every company that depends on it inherits the change.',
		lookup: 'The chalk and debug npm compromise.',
		check: true
	},
	{
		id: 'new-suppliers',
		title: 'New suppliers, no vendor record',
		topic: 'AI supply chain: agents, MCP servers, instruction files',
		taught: [9],
		body: 'AI coding agents read instruction files, call MCP servers and hold credentials. Each of those has a supplier behind it, and most never went through procurement. Give an agent only the access its job needs.',
		lookup: 'Prompt injection through repository instruction files.'
	},
	{
		id: 'register',
		title: 'Start with the register',
		topic: 'Risk register, risk appetite, BIA, audit evidence',
		taught: [10],
		body: 'Every assessment starts from the risk register and the risk appetite: without them a score has nothing to be measured against. Good audit evidence is a byproduct of doing the work, and exists before the auditor asks.',
		lookup: 'SOC 2 vendor management evidence.'
	},
	{
		id: 'one-record',
		title: 'One vendor record',
		topic: 'Vendor lifecycle from onboarding to offboarding',
		taught: [6, 7, 10, 11],
		body: 'Engineering knows which SDK version is running. Procurement knows the contract and its renewal date. When both work from one vendor record, onboarding, reassessment and offboarding stop falling between floors.',
		lookup: 'Third-party risk management lifecycle.'
	},
	{
		id: 'everyone-piece',
		title: 'Everyone has a piece',
		topic: 'Incident response up the chain of command',
		taught: [11],
		body: 'No one floor can answer a vendor incident alone. The help desk sees the symptoms, engineers know the versions, legal knows the clauses and leadership makes the call. Response is the work of carrying each piece up the chain.',
		lookup: 'Third-party incident response playbooks.'
	}
];

export const CARD: Record<string, MainCard> = Object.fromEntries(GUIDE.map((c) => [c.id, c]));
