import type { Mission } from '../types.js';

export const M07: Mission = {
	n: 7,
	id: 'last-years-answers',
	title: "Last Year's Answers",
	problem: 'Stale vendor questionnaire',
	floors: ['5', '6', '2', '7'],
	brief: {
		what: "Latchkey, Halyard's sign-in provider, passed its security questionnaire last spring. This morning it disclosed an incident, and Engineering has upgraded latchkey-sdk twice since that review.",
		objective: "Find out what changed since the review, re-score Latchkey against Halyard's risk appetite, and brief the CISO in plain terms.",
		lines: [
			'Latchkey sent a security notice this morning. Every customer signs in through them, so this one climbs.',
			"Last spring's questionnaire says they were fine. The question is what that answer still covers.",
			"Start with Procurement on 5. You'll end on 7 with Dana, so keep it plain."
		]
	},
	hotspots: [
		{
			floor: '5',
			spot: 'npc',
			npc: 'marisol',
			label: 'Marisol Grant',
			lines: [
				'Latchkey is a critical vendor in the risk register, rated high impact in the business impact analysis. Its assessment is what our renewal leans on.',
				'That assessment was last April. This notice came in an hour ago.'
			],
			clue: {
				id: 'notice',
				title: 'Latchkey security notice',
				gist: 'Latchkey disclosed access to a support system that serves SDK 4.x remote config. Investigation ongoing.',
				doc: {
					type: 'email',
					from: 'Latchkey Trust Center <trust@latchkey.example>',
					to: 'procurement@halyardsystems.example',
					subject: 'Security notice: unauthorized access to a support system',
					date: 'Nov 5',
					body: 'On Oct 29 we detected unauthorized access to an internal support system that also serves remote configuration for SDK 4.x. We confirmed the incident on Nov 3. Sign-in credentials were not affected. Our investigation is ongoing. We recommend customers rotate API keys and review remote configuration.'
				}
			}
		},
		{
			floor: '5',
			spot: 'npc',
			npc: 'ken',
			label: 'Ken Adair',
			lines: [
				'Before I read a clause I check what the register says we can live with. Then the contract.',
				'The clause gives Latchkey 72 hours from confirming an incident. The notice landed in 48. On time, and it still tells us nothing about what changed since spring.'
			],
			clue: {
				id: 'clause',
				title: 'Incident notification clause',
				gist: 'Latchkey must notify within 72 hours of confirming an incident, not of detecting it.',
				doc: {
					type: 'doc',
					title: 'Latchkey master agreement · §9.2',
					lines: [
						'Vendor will notify Customer of a Security Incident',
						'affecting Customer Data within 72 hours',
						'of Vendor confirming the incident.',
						'Notice goes to the security contact on file.'
					],
					mark: [1, 2]
				}
			}
		},
		{
			floor: '5',
			spot: 'vendors',
			label: 'Vendor list',
			clue: {
				id: 'vendor-record',
				title: 'Vendor File: Latchkey',
				gist: 'Latchkey is critical, assessed against SDK 3.4, and its review is overdue.',
				tool: 'vendor-file',
				doc: {
					type: 'doc',
					title: 'Vendor File · Latchkey',
					lines: [
						'Service: sign-in for every product',
						'Tier: critical · Owner: Marisol Grant',
						'Assessed: Apr 12, last year (questionnaire)',
						'SDK on record: 3.4',
						'Next review: due last month'
					],
					mark: [2, 3, 4]
				}
			}
		},
		{
			floor: '5',
			spot: 'whiteboard',
			label: 'Whiteboard',
			clue: {
				id: 'renewal',
				title: 'Renewals board',
				gist: 'Latchkey auto-renews in January with a 90-day notice period.',
				bonus: true,
				doc: { type: 'note', text: 'Renewals this quarter: Latchkey auto-renews Jan 15. 90-day notice!! Coinrail Feb 2. Postline Mar 1.' }
			}
		},
		{
			floor: '5',
			spot: 'inbox',
			label: 'Procurement inbox',
			clue: {
				id: 'coinrail-notice',
				title: 'Coinrail security bulletin',
				gist: 'A second critical vendor sent a security notice this morning.',
				dead: true,
				ruledOut: "Coinrail's bulletin announces a planned certificate rotation, not an incident, and payments-api already trusts the new certificate.",
				doc: {
					type: 'email',
					from: 'Coinrail Security <security@coinrail.example>',
					to: 'procurement@halyardsystems.example',
					subject: 'Security bulletin: API certificate rotation on Nov 12',
					date: 'Nov 5',
					body: 'As scheduled, we will rotate the TLS certificate for api.coinrail.example on Nov 12. No customer data or credentials are affected. Clients that pin certificates should trust the new chain, published on our trust center since Oct 1.'
				}
			}
		},
		{
			floor: '6',
			spot: 'npc',
			npc: 'ada',
			label: 'Ada Whitfield',
			lines: [
				"Start with the register. Latchkey's line scores 10, under an appetite of 12. That score came from last April's assessment.",
				"The business impact analysis hasn't changed: every customer signs in through Latchkey, so impact stays high.",
				'Everything else in that score is a year old. Re-score it with what we know today.'
			],
			clue: {
				id: 'register',
				title: 'Risk register: R-112',
				gist: "Latchkey's register line scores 10 against an appetite of 12, last reviewed a year ago.",
				doc: {
					type: 'log',
					source: 'Risk register · vendor risks',
					head: ['ID', 'Risk', 'Score', 'Appetite', 'Reviewed'],
					rows: [
						['R-104', 'Payments processor outage', '9', '≤ 12', 'Sep'],
						['R-112', 'Latchkey compromise', '10', '≤ 12', 'Apr, last year'],
						['R-118', 'Cloud region outage', '8', '≤ 12', 'Aug']
					],
					mark: [1]
				}
			}
		},
		{
			floor: '6',
			spot: 'files',
			label: 'Assessment files',
			clue: {
				id: 'questionnaire',
				title: 'Signed questionnaire',
				gist: 'Last spring: no incidents, and only SDK 3.x in scope.',
				doc: {
					type: 'doc',
					title: 'Security questionnaire · Latchkey · signed Apr 12',
					lines: [
						'Incidents in the last 24 months: None',
						'Customer data encrypted at rest: Yes',
						'SDK versions in scope: 3.x',
						'Support access to customer config: Approved, logged',
						'Signed: Latchkey security team'
					],
					mark: [0, 2]
				}
			}
		},
		{
			floor: '6',
			spot: 'sticky',
			label: 'Sticky note',
			clue: {
				id: 'slipped',
				title: 'Reassessment note',
				gist: "Latchkey's yearly reassessment slipped and was never rebooked.",
				bonus: true,
				doc: { type: 'note', text: 'Latchkey reassessment: planned April → moved to Q3 (audit prep) → ?' }
			}
		},
		{
			floor: '6',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'audit-report',
				title: 'Latchkey audit report cover',
				gist: "Latchkey's latest independent audit lists no exceptions.",
				dead: true,
				ruledOut: 'The audit period ended June 30, months before the October incident, so it neither confirms nor clears anything about the breach.',
				doc: {
					type: 'doc',
					title: 'Independent service audit · Latchkey Inc.',
					lines: ['Report type: Type II', 'Period: Jul 1 – Jun 30', 'Issued: Aug 18', 'Exceptions noted: none'],
					mark: [3]
				}
			}
		},
		{
			floor: '2',
			spot: 'monitors',
			label: "Sam's monitors",
			clue: {
				id: 'changelog',
				title: 'latchkey-sdk changelog',
				gist: 'Halyard runs 4.2.0, which pulls remote config from Latchkey. The review covered 3.x.',
				doc: {
					type: 'doc',
					title: 'latchkey-sdk changelog',
					lines: [
						'4.2.0 · Sep · Remote config from Latchkey cloud',
						'4.0.0 · Jun · New session refresh, breaking changes',
						'3.4.1 · Mar · Bug fixes',
						'Halyard runs 4.2.0 in web, mobile, payments-api'
					],
					mark: [0, 3]
				}
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'sam',
			label: 'Sam Lin',
			lines: [
				'We upgraded latchkey-sdk twice: 4.0 for faster sign-in, 4.2 for remote config. Both went through code review.',
				"Nobody told us the vendor review was tied to a version. How would we know? It's not in the repo."
			]
		},
		{
			floor: '2',
			spot: 'bin',
			label: 'Recycling bin',
			clue: {
				id: 'signin-spike',
				title: 'Failed sign-in spike',
				gist: 'Hundreds of failed sign-ins through Latchkey on Tuesday morning.',
				dead: true,
				ruledOut: 'The spike was mobile 7.3.0 shipping with an expired client ID; it was rolled back in 20 minutes and no accounts were touched.',
				doc: {
					type: 'log',
					source: 'Sign-in errors · mobile · Tue 4',
					head: ['Time', 'Failures', 'Error'],
					rows: [
						['09:55', '3', 'wrong password'],
						['10:02', '412', 'invalid_client'],
						['10:14', '389', 'invalid_client'],
						['10:22', '2', 'wrong password']
					],
					mark: [1, 2]
				}
			}
		},
		{
			floor: '7',
			spot: 'npc',
			npc: 'dana',
			label: 'Dana Kerr',
			lines: [
				"The board pack says identity provider risk is low. That was last spring's answer.",
				'I need it in plain terms by four: are customers exposed, what are we doing about it, and what does it cost us to keep Latchkey.'
			],
			clue: {
				id: 'board-summary',
				title: 'Board pack: top vendor risks',
				gist: 'The board still sees Latchkey as low risk, from the April review.',
				doc: {
					type: 'doc',
					title: 'Board pack · Top vendor risks (Q2)',
					lines: ['1. Payments processor · Medium', '2. Identity provider (Latchkey) · Low', '3. Cloud hosting · Medium', 'Source: risk register, April review'],
					mark: [1, 3]
				}
			}
		},
		{
			floor: '7',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'idp-rfp',
				title: 'Board agenda: identity provider RFP',
				gist: "Last year's board agenda lists a request for proposals to replace the identity provider.",
				dead: true,
				ruledOut: 'That RFP chose a new single sign-on for staff, a separate system; customer sign-in stayed on Latchkey and was never part of it.',
				doc: {
					type: 'doc',
					title: 'Board meeting · agenda, last November',
					lines: ['1. Q3 results', '2. Identity provider RFP: approve shortlist', '3. Office lease renewal', '4. Risk register: top five'],
					mark: [1]
				}
			}
		}
	],
	links: [
		{ a: 'questionnaire', b: 'changelog', why: 'The questionnaire covered SDK 3.x. Halyard now runs 4.2, which the review never saw.' },
		{ a: 'notice', b: 'questionnaire', why: 'Last spring\'s "no incidents" answer is no longer true.' },
		{ a: 'notice', b: 'clause', why: "The notice arrived inside the contract's window, which counts from Latchkey's confirmation, not detection." },
		{ a: 'changelog', b: 'notice', why: "The breached support system serves the remote config 4.2 now pulls in." },
		{ a: 'register', b: 'vendor-record', why: 'The register line and the vendor record were both last reviewed in April a year ago.' },
		{ a: 'register', b: 'board-summary', why: "The board's \"low\" comes from a register score nobody has revisited since spring." }
	],
	contain: {
		kind: 'score',
		title: 'Score the Vendor',
		prompt: "Re-score Latchkey with what's true today. Pick each factor's current answer, then decide what to do.",
		appetite: 12,
		factors: [
			{
				label: 'Security incidents, last 24 months',
				was: 'None reported',
				options: [
					{ text: 'None', points: 0 },
					{ text: 'Disclosed and closed', points: 2 },
					{ text: 'Disclosed, under investigation', points: 4 }
				],
				answer: 2,
				why: "Latchkey's notice says the investigation is ongoing."
			},
			{
				label: 'SDK version reviewed',
				was: '3.x, reviewed in April',
				options: [
					{ text: 'Same version we reviewed', points: 0 },
					{ text: 'One minor upgrade', points: 1 },
					{ text: 'Major upgrades never reviewed', points: 3 }
				],
				answer: 2,
				why: 'Halyard runs 4.2. The review covered 3.x.'
			},
			{
				label: 'What the SDK reaches',
				was: 'Sign-in only',
				options: [
					{ text: 'No change', points: 0 },
					{ text: 'Session refresh only', points: 1 },
					{ text: "Remote config from Latchkey's cloud", points: 3 }
				],
				answer: 2,
				why: '4.2 pulls configuration from Latchkey, from the system named in the notice.'
			},
			{
				label: 'Business impact (BIA)',
				was: 'High',
				options: [
					{ text: 'Low', points: 1 },
					{ text: 'Medium', points: 3 },
					{ text: 'High', points: 5 }
				],
				answer: 2,
				why: 'Every customer signs in through Latchkey. The BIA still rates it high.'
			},
			{
				label: 'Notification terms',
				was: '72 hours',
				options: [
					{ text: '24 hours from detection', points: 0 },
					{ text: '72 hours from confirmation', points: 1 },
					{ text: 'No clause', points: 3 }
				],
				answer: 1,
				why: "The contract gives 72 hours from Latchkey's confirmation."
			}
		],
		decide: [
			{
				text: 'Reduce the risk: switch off remote config until it is reviewed, rotate Latchkey keys, book a reassessment, and brief Dana in plain terms.',
				good: true,
				why: 'It brings the risk back inside appetite without cutting off sign-in.'
			},
			{
				text: 'Accept the risk as it stands.',
				good: false,
				why: 'At 16 against an appetite of 12, accepting it as-is is a call for leadership, and the score says reduce first.'
			},
			{
				text: 'Replace Latchkey this quarter.',
				good: false,
				why: 'Every customer signs in through it. A rushed migration carries more risk than added controls.'
			}
		]
	},
	debrief: {
		happened: [
			{
				text: "Latchkey's assessment was a year old. The SDK, what it reaches and the incident history had all changed, and the register still said low.",
				good: true,
				why: 'Right. Nothing was hidden; the answer simply stopped covering what Halyard runs.'
			},
			{ text: 'Latchkey lied on the questionnaire.', good: false, why: "The answers were true when signed. A questionnaire is accurate on the day it's signed and silent afterward." },
			{
				text: 'Engineering upgraded the SDK without permission.',
				good: false,
				why: 'The upgrades went through code review. Nobody connected them to the vendor review, because the two lived in different places.'
			}
		],
		inform: {
			who: ['dana', 'ada', 'sam', 'ken'],
			why: "Dana briefs leadership in plain terms, Ada updates the register, Sam's team applies the controls, and Ken tracks the notice against the contract."
		},
		changes: [
			{
				text: 'Keep one Latchkey vendor record that Engineering and Procurement both update, and reassess when the SDK or the vendor changes, not only once a year.',
				good: true,
				why: 'Review follows the change, so the record stays true without freezing upgrades.'
			},
			{ text: 'Ask Latchkey to fill in the questionnaire again.', good: false, why: 'A new questionnaire is another snapshot. It goes stale the same way.' },
			{ text: "Freeze all SDK upgrades until next spring's review.", good: false, why: 'That leaves fixes and patches waiting too. Tie review to the change, not the calendar.' }
		]
	},
	review: {
		summary:
			"Latchkey passed its questionnaire last spring against SDK 3.x. Since then Engineering moved to 4.2, which pulls remote config from Latchkey's cloud, and today Latchkey disclosed an incident in that system. Re-scored against Halyard's risk appetite, it sat outside. Remote config is off, keys are rotated, a reassessment is booked, and Dana has briefed leadership.",
		well: ["Latchkey's notice arrived inside the contract's window.", 'Sam could say which versions run where within minutes.'],
		change: [
			'Latchkey has one vendor record that Engineering and Procurement both update.',
			'A major SDK upgrade from a critical vendor triggers a reassessment.',
			"The board pack shows each critical vendor's last review date."
		],
		takeaway: "A questionnaire is accurate on the day it's signed and silent afterward. Engineering and procurement need to work from one vendor record."
	},
	unlocks: [
		{ kind: 'floor', floors: ['7'], label: 'Executive floor access' },
		{ kind: 'guide', card: 'trust-decision' }
	],
	guide: 'trust-decision',
	bonusCard: {
		id: 'renewal-window',
		title: 'Renewal is leverage',
		body: 'A renewal is the moment a vendor most wants to answer questions. Knowing the notice period and the renewal date turns a reassessment into a negotiation instead of a request.',
		lookup: 'Vendor contract renewal and security terms.'
	}
};
