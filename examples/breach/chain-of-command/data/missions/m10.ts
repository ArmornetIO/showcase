import type { Mission } from '../types.js';

export const M10: Mission = {
	n: 10,
	id: 'audit-week',
	title: 'Audit Week',
	problem: 'Evidence gaps, an offboarded vendor still connected',
	floors: ['6', '5', '3', '7'],
	brief: {
		what: "Halyard's SOC 2 auditor arrives in three days and wants evidence on vendor management and change control.",
		objective: 'Gather the evidence that already exists, find any gap before the auditor does, and close it.',
		lines: [
			'Audit week. The auditor arrives Thursday and wants to see how we manage vendors and changes.',
			'Most of what they ask for should already exist. Start on the Risk floor: everything begins with the register.',
			"If we find a gap, that's good news this week. Fix it and write down what you did. Don't dress anything up."
		]
	},
	hotspots: [
		{
			floor: '6',
			spot: 'register',
			label: 'Risk register',
			clue: {
				id: 'register',
				title: 'Risk register',
				gist: 'Every vendor risk is rated against appetite. Last reviewed Oct 2.',
				doc: {
					type: 'log',
					source: 'Risk register · reviewed Oct 2',
					head: ['ID', 'Risk', 'Appetite', 'Rating', 'Owner'],
					rows: [
						['R-03', 'Identity provider outage', 'Low', 'Within', 'Ada'],
						['R-09', 'Vendor holds customer data', 'Low', 'Within', 'Marisol'],
						['R-14', 'Database provider breach', 'Low', 'Within', 'Ada'],
						['R-17', 'Build pipeline tampering', 'Low', 'Within', 'Rosa']
					]
				}
			}
		},
		{
			floor: '6',
			spot: 'bia',
			label: 'Business impact analysis',
			clue: {
				id: 'bia',
				title: 'Business impact analysis',
				gist: 'Checkout and Mobile are critical. Three vendors sit behind them.',
				doc: {
					type: 'doc',
					title: 'Business impact analysis · 2026',
					lines: [
						'Halyard Checkout: critical · down 4 hours at most',
						'Halyard Mobile: critical · down 4 hours at most',
						'Halyard Insights: important · down 2 days at most',
						'Critical vendors: Latchkey, Tessera DB, Sendwell'
					],
					mark: [3]
				}
			}
		},
		{
			floor: '6',
			spot: 'npc',
			npc: 'ada',
			label: 'Ada Whitfield',
			lines: [
				"Before anyone hands over an assessment, the auditor will want to see what we measured it against. That's the register and our risk appetite.",
				'The BIA tells us which vendors are critical. Those are the ones we assess every year.',
				'Here are this year\'s vendor assessments. Every critical vendor, on schedule.'
			],
			clue: {
				id: 'assessments',
				title: 'Vendor assessments, 2026',
				gist: 'Every critical vendor was assessed this year, on schedule.',
				doc: {
					type: 'log',
					source: 'Vendor assessments · 2026',
					head: ['Vendor', 'Tier', 'Last assessed', 'Next'],
					rows: [
						['Latchkey', 'Critical', 'Sep (reassessed)', 'Mar'],
						['Tessera DB', 'Critical', 'Feb', 'Feb'],
						['Sendwell', 'Critical', 'Aug (onboarding)', 'Aug'],
						['Brightline Analytics', '—', 'Offboarded Apr', '—']
					]
				}
			}
		},
		{
			floor: '6',
			spot: 'sticky',
			label: 'Sticky note',
			clue: {
				id: 'review-note',
				title: "Ada's note",
				gist: 'The register review minutes are signed and filed.',
				bonus: true,
				doc: { type: 'note', text: 'Q3 register review done. Minutes signed by Dana, in the Risk drive. — A.' }
			}
		},
		{
			floor: '6',
			spot: 'table',
			label: 'Meeting table',
			clue: {
				id: 'register-draft',
				title: 'Risk register, printed copy',
				gist: 'A printed register on the meeting table rates a critical vendor outside appetite.',
				dead: true,
				ruledOut: 'It is the March draft, from before Sendwell was assessed and onboarded; the October review supersedes it.',
				doc: {
					type: 'log',
					source: 'Risk register · draft, Mar 3',
					head: ['ID', 'Risk', 'Appetite', 'Rating', 'Owner'],
					rows: [
						['R-03', 'Identity provider outage', 'Low', 'Within', 'Ada'],
						['R-09', 'Vendor holds customer data', 'Low', 'Outside', 'Marisol'],
						['R-14', 'Database provider breach', 'Low', 'Within', 'Ada']
					],
					mark: [1]
				}
			}
		},
		{
			floor: '5',
			spot: 'npc',
			npc: 'marisol',
			label: 'Marisol Grant',
			lines: [
				'Renewals and exits are all in one place. Brightline went smoothly on our side.',
				"Contract ended, data deletion certified. The access step went to Engineering as a ticket. I never saw it close."
			],
			clue: {
				id: 'renewals',
				title: 'Renewals and exits',
				gist: 'Brightline was offboarded in April. Its access ticket, ENG-1187, is still open.',
				doc: {
					type: 'log',
					source: 'Renewals and exits · 2026',
					head: ['Vendor', 'Event', 'Date', 'Status'],
					rows: [
						['Latchkey', 'Renewed', 'Mar 1', 'Done'],
						['Sendwell', 'Onboarded', 'Aug 12', 'Done'],
						['Tessera DB', 'Renews', 'Jan 15', 'On track'],
						['Brightline', 'Offboarded', 'Apr 14', 'ENG-1187 open']
					],
					mark: [3]
				}
			}
		},
		{
			floor: '5',
			spot: 'npc',
			npc: 'ken',
			label: 'Ken Adair',
			lines: [
				"Brightline's contract required them to delete our data within 30 days of exit. They certified it in May.",
				'The certificate covers what they stored. It says nothing about the keys we gave them.'
			],
			clue: {
				id: 'deletion-cert',
				title: 'Certificate of deletion',
				gist: "Brightline certified it deleted Halyard's data in May.",
				bonus: true,
				doc: {
					type: 'doc',
					title: 'Brightline Analytics · data deletion',
					lines: [
						'§11.2: delete Halyard data within 30 days of exit',
						'Certificate of deletion received May 9',
						"Signed by Brightline's security lead",
						'Covers stored data. Does not cover access keys.'
					],
					mark: [3]
				}
			}
		},
		{
			floor: '5',
			spot: 'invoices',
			label: 'Invoice tray',
			clue: {
				id: 'brightline-invoice',
				title: 'Brightline invoice, October',
				gist: 'An October invoice from Brightline, six months after the exit.',
				dead: true,
				ruledOut: 'It is from Brightline Signage, the company that made the lobby sign, not Brightline Analytics.',
				doc: {
					type: 'doc',
					title: 'Invoice BL-2291 · Oct 28',
					lines: ['From: Brightline Signage Co.', 'To: Halyard Systems, Facilities', 'Lobby sign, annual cleaning and relamp', 'Amount due: $640 · net 30']
				}
			}
		},
		{
			floor: '3',
			spot: 'monitor',
			label: "Rosa's monitor",
			clue: {
				id: 'build-logs',
				title: 'Deploy log, October sample',
				gist: 'Every sampled deploy has an approved review and a verified signature.',
				tool: 'signature-checker',
				doc: {
					type: 'log',
					source: 'Deploy log · sample of 5, Oct',
					head: ['Deploy', 'Review', 'Signature', 'Verified'],
					rows: [
						['web #812', 'Approved', 'Signed', 'Yes'],
						['payments-api #440', 'Approved', 'Signed', 'Yes'],
						['infra #97', 'Approved', 'Signed', 'Yes'],
						['web #819', 'Approved', 'Signed', 'Yes'],
						['payments-api #446', 'Approved', 'Signed', 'Yes']
					]
				}
			}
		},
		{
			floor: '3',
			spot: 'npc',
			npc: 'rosa',
			label: 'Rosa Delgado',
			lines: [
				"Gateway keys live with us. ENG-1187? Let me look. Here's the brightline-export key's log.",
				"It's still answering. Their nightly pull never stopped, and the ticket never reached our board. I can revoke it now."
			],
			clue: {
				id: 'live-key',
				title: 'Gateway log: brightline-export',
				gist: "Brightline's export key still works. Its nightly pull ran two nights ago.",
				doc: {
					type: 'log',
					source: 'API gateway · key brightline-export',
					head: ['Date', 'Time', 'Event', 'Result'],
					rows: [
						['Apr 13', '02:00', 'Nightly pull', '200 OK'],
						['Apr 14', '—', 'Brightline offboarded', '—'],
						['Nov 3', '02:00', 'Nightly pull', '200 OK'],
						['Nov 4', '02:00', 'Nightly pull', '200 OK']
					],
					mark: [2, 3]
				}
			}
		},
		{
			floor: '3',
			spot: 'bin',
			label: 'Recycling bin',
			clue: {
				id: 'unsigned-deploy',
				title: 'Deploy printout, web #815',
				gist: 'A crumpled October deploy record with no signature on it.',
				dead: true,
				ruledOut: 'Web #815 was a staging dry run that never reached production, so it is outside the change-control sample.',
				doc: {
					type: 'log',
					source: 'Deploy log · web #815',
					head: ['Deploy', 'Review', 'Signature', 'Target'],
					rows: [['web #815 (dry run)', '—', 'Not signed', 'Staging only']],
					mark: [0]
				}
			}
		},
		{
			floor: '7',
			spot: 'pack',
			label: "Auditor's request list",
			clue: {
				id: 'request-list',
				title: "Auditor's request list",
				gist: 'Five requests, from vendor ratings to offboarding evidence.',
				doc: {
					type: 'doc',
					title: "Auditor's request list · SOC 2",
					lines: [
						'1. Vendor inventory with risk ratings',
						'2. Assessments for critical vendors',
						'3. Evidence for vendors exited this year',
						'4. Change control: a sample of deploys',
						'5. Risk register review, with sign-off'
					],
					mark: [2]
				}
			}
		},
		{
			floor: '7',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'key-report',
				title: 'Quarterly key report',
				gist: 'A Brightline key on the quarterly key report, last used in April.',
				dead: true,
				ruledOut: 'That reporting key was revoked on exit day as planned; the key still working was a different one, brightline-export.',
				doc: {
					type: 'doc',
					title: 'Vendor keys · Q2 report',
					lines: ['Key: brightline-reports', 'Owner: Brightline Analytics', 'Last used: Apr 12', 'Status: Revoked Apr 14'],
					mark: [0]
				}
			}
		},
		{
			floor: '7',
			spot: 'npc',
			npc: 'dana',
			label: 'Dana Kerr',
			lines: [
				"The auditor will ask me one question: can we show we did what we said we do? I'd like the answer in a sentence.",
				"Most of it should already exist. If something doesn't, I'd rather we find it this week than they do."
			]
		}
	],
	links: [
		{ a: 'request-list', b: 'register', why: 'The auditor asks how vendors are rated. The register already rates each one against appetite.' },
		{ a: 'register', b: 'bia', why: "Each rating starts from the BIA: what breaks, and for how long, if that vendor fails." },
		{ a: 'bia', b: 'assessments', why: 'The vendors behind critical services in the BIA are the ones assessed this year, on schedule.' },
		{ a: 'request-list', b: 'build-logs', why: 'Change control evidence already exists: each sampled deploy has an approved review and a verified signature.' },
		{ a: 'renewals', b: 'live-key', why: 'Brightline was offboarded in April, but its export key still worked two nights ago.' }
	],
	contain: {
		kind: 'steps',
		title: 'Evidence Hunt',
		prompt: 'The auditor arrives Thursday. Pick what to hand over and what to do. Leave out the busywork.',
		items: [
			{ text: 'Export the risk register with its last review date', good: true, why: 'It already exists, and it shows appetite was set before any vendor was scored.' },
			{ text: "Hand over this year's assessments for critical vendors", good: true, why: 'They were done on schedule, so they answer the request as they are.' },
			{ text: 'Pull a sample of deploys with reviews and signature checks', good: true, why: 'Change control evidence is already sitting in the build logs.' },
			{ text: "Revoke Brightline's export key", good: true, why: 'The gap is closed by revoking access, not by explaining it.' },
			{ text: "Add the revocation date to Brightline's offboarding record", good: true, why: 'The record now shows every step done, with a date, gap and fix included.' },
			{ text: 'Write a new vendor policy this week to show the auditor', good: false, why: 'A policy dated three days before the audit shows nothing was done under it.' },
			{ text: 'Backdate the offboarding record to April', good: false, why: 'Evidence made up after the fact is worse than a gap that was found and fixed.' },
			{ text: 'Rerun every vendor questionnaire before Thursday', good: false, why: 'The assessments on file are current. Rushing new ones adds work, not evidence.' }
		]
	},
	debrief: {
		happened: [
			{
				text: "The evidence already existed in the register, assessments and build logs. One offboarding step was never finished: Brightline's export key still worked.",
				good: true,
				why: 'Right. The work was done all year; one step fell between floors.'
			},
			{
				text: 'Halyard had to build its audit evidence from scratch this week.',
				good: false,
				why: 'The register, BIA, assessments and build logs were already there. One gap was found and closed.'
			},
			{
				text: 'Brightline broke into Halyard after its contract ended.',
				good: false,
				why: 'Brightline used a key nobody had revoked, on a schedule nobody switched off. The fix was ours to make.'
			}
		],
		inform: { who: ['rosa', 'marisol', 'dana'], why: 'Rosa revokes the key, Marisol closes the offboarding record, and Dana presents the gap and its fix to the auditor.' },
		changes: [
			{
				text: "An offboarding isn't closed until every key and connection is revoked and the vendor record shows the date.",
				good: true,
				why: 'It turns the step that fell between Procurement and Platform into a box nobody can skip.'
			},
			{
				text: 'Freeze vendor changes until the audit is over.',
				good: false,
				why: 'Pausing work to look tidy slows down teams that were doing fine, and the auditor wants to see the process run.'
			},
			{
				text: 'Reassess every vendor before each audit.',
				good: false,
				why: 'The assessments on file are current. Repeating them adds work without adding evidence.'
			}
		]
	},
	review: {
		summary:
			"The auditor's five requests were answered from evidence Halyard already had: the risk register, the BIA, this year's assessments and the deploy logs. One gap turned up: Brightline Analytics, offboarded in April, still had a working export key. Rosa revoked it, Marisol completed the offboarding record, and the auditor gets the gap and its fix, with dates.",
		well: [
			'The register was reviewed on schedule, with appetite set before any vendor was scored.',
			'Every sampled deploy had an approved review and a verified signature.',
			'Halyard found the gap itself, three days before the audit.'
		],
		change: [
			'Offboarding has an engineering step: revoke every key and connection.',
			"A vendor record isn't closed until that step has a date.",
			'Gateway keys are checked against the vendor list every quarter.'
		],
		takeaway: 'Every assessment starts from the risk register and risk appetite. Good evidence already exists before the auditor asks.'
	},
	unlocks: [
		{ kind: 'badge', badge: 'executive' },
		{ kind: 'guide', card: 'register' }
	],
	guide: 'register',
	bonusCard: {
		id: 'offboarding',
		title: 'Offboarding is a checklist',
		body: 'Ending a contract does not end access. Offboarding is done when data is deleted, keys and accounts are revoked, and the vendor record says so with dates.',
		lookup: 'Vendor offboarding checklists.'
	}
};
