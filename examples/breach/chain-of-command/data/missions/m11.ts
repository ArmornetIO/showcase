import type { Mission } from '../types.js';

export const M11: Mission = {
	n: 11,
	id: 'chain-of-command',
	title: 'Chain of Command',
	problem: 'A vendor breach, carried up every floor',
	floors: ['1', '2', '3', 'B1', '4', '5', '6', '7'],
	brief: {
		what: "At 8:15 this morning Tessera DB, the company that runs Halyard's customer databases, announced that attackers got into its systems.",
		objective: 'Carry the incident up the tower one floor at a time, until Elliot has what he needs to decide.',
		lines: [
			'This is the one we practice for. Tessera DB disclosed a compromise this morning.',
			"Every floor has a piece of it, and each one needs what the floor below found. Start at the Help Desk and don't skip a floor.",
			'Stay calm and keep moving. By the top, Elliot should have a choice he understands, not a pile of logs.'
		]
	},
	hotspots: [
		{
			floor: '1',
			spot: 'npc',
			npc: 'jordan',
			label: 'Jordan Okafor',
			lines: [
				'Forty tickets since 8:40, and they all rhyme: failed sign-ins on Checkout and Mobile, pages timing out.',
				'Tessera disclosed something this morning? That would explain it. Here is the queue.'
			],
			clue: {
				id: 'ticket-spike',
				title: 'Ticket queue, this morning',
				gist: 'Since 08:40: sign-in failures and slow pages on Checkout and Mobile.',
				doc: {
					type: 'log',
					source: 'Ticket queue · today',
					head: ['Time', 'From', 'Product', 'Says'],
					rows: [
						['08:41', 'Customer', 'Checkout', "Can't sign in"],
						['08:44', 'Customer', 'Mobile', 'Stuck loading'],
						['08:52', 'Sales', 'Checkout', 'Demo page slow'],
						['09:03', 'Customer', 'Checkout', 'Sign-in error'],
						['09:10', 'Support', 'Insights', "Report won't load"]
					],
					mark: [0, 1, 3]
				}
			}
		},
		{
			floor: '1',
			spot: 'whiteboard',
			label: 'Shift whiteboard',
			clue: {
				id: 'monday-blip',
				title: 'Shift whiteboard note',
				gist: 'A note about Mobile sign-in failures one morning around 8:30.',
				dead: true,
				ruledOut: "That was Latchkey's planned maintenance last Monday, cleared by 08:52; today's failures began after Tessera's notice.",
				doc: { type: 'note', text: 'MON: Mobile sign-in failing 08:30–08:50 (Latchkey planned maintenance). All clear 08:52. — J.' }
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'sam',
			label: 'Sam Lin',
			lines: [
				'Checkout and Mobile sign-ins? Both talk to Tessera through its SDK.',
				"Here's every service on the Tessera client and the version it's pinned to."
			],
			clue: {
				id: 'sdk-map',
				title: 'Services on the Tessera SDK',
				gist: 'Checkout and Mobile run tessera-client 4.2.1, Insights 3.9.0.',
				doc: {
					type: 'log',
					source: 'Dependency search · tessera-client',
					head: ['Service', 'Repo', 'Version'],
					rows: [
						['Checkout', 'payments-api', '4.2.1'],
						['Mobile sign-in', 'web', '4.2.1'],
						['Insights reports', 'web', '3.9.0'],
						['Infra scripts', 'infra', 'not used']
					],
					mark: [0, 1, 2]
				}
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'devi',
			label: 'Devi Rao',
			lines: [
				'I saw the timeouts first in my local tests and thought it was my Wi-Fi. Glad it was worth mentioning.',
				"Sam's list is right. Insights is still on the old 3.9 client. We meant to bump it."
			]
		},
		{
			floor: '2',
			spot: 'desk',
			label: 'Empty desk',
			clue: {
				id: 'load-test',
				title: 'Load test plan, Checkout',
				gist: 'A load test on Checkout was booked for this morning at 9:00.',
				dead: true,
				ruledOut: 'The load test was cancelled on Monday and nothing ran this morning, so it cannot explain the slow pages.',
				doc: {
					type: 'doc',
					title: 'Load test plan · Checkout',
					lines: ['Window: today 09:00–09:30', 'Target: 5x normal traffic', 'Owner: performance guild', 'Status: cancelled Mon, see #perf'],
					mark: [0]
				}
			}
		},
		{
			floor: '3',
			spot: 'npc',
			npc: 'rosa',
			label: 'Rosa Delgado',
			lines: [
				'Three services on the Tessera SDK. Let me match them to environments.',
				'Checkout and Insights each have their own production cluster. Staging shares one. CI runs a local container, so it never touches Tessera.'
			],
			clue: {
				id: 'env-map',
				title: 'Environments that reach Tessera',
				gist: "Two production clusters and staging connect to Tessera. CI doesn't.",
				doc: {
					type: 'log',
					source: 'Environments · Tessera connections',
					head: ['Environment', 'Tessera cluster', 'Holds'],
					rows: [
						['prod-checkout', 'tdb-prod-1', 'Customer data'],
						['prod-insights', 'tdb-prod-2', 'Usage events'],
						['staging', 'tdb-shared', 'Test data'],
						['ci', 'none (local)', '—']
					],
					mark: [0, 1, 2]
				}
			}
		},
		{
			floor: '3',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'ci-timeouts',
				title: 'CI test report, this morning',
				gist: 'Integration tests failed on database timeouts just before 9:00.',
				dead: true,
				ruledOut: "CI uses its own local database container; those timeouts came from a runner with a full disk, fixed at 9:20, not from Tessera.",
				doc: {
					type: 'log',
					source: 'CI · integration tests · today',
					head: ['Time', 'Job', 'Step', 'Result'],
					rows: [
						['08:58', 'web #902', 'integration', 'DB connect timeout'],
						['09:04', 'payments-api #451', 'integration', 'DB connect timeout'],
						['09:22', 'web #903', 'integration', 'Passed']
					],
					mark: [0, 1]
				}
			}
		},
		{
			floor: 'B1',
			spot: 'npc',
			npc: 'gus',
			label: 'Gus Moreno',
			lines: [
				"Rosa's list is what I needed: two production clusters and staging.",
				"I've moved them to new credentials and closed everything else. Pages will be slow for a bit, but they'll work."
			],
			clue: {
				id: 'isolation',
				title: 'Tessera connections, isolated',
				gist: 'Every Tessera connection rotated or closed by 10:05.',
				doc: {
					type: 'log',
					source: 'Runtime · Tessera connections · 10:05',
					head: ['Connection', 'Before', 'Now'],
					rows: [
						['prod-checkout → tdb-prod-1', 'Open', 'New credentials'],
						['prod-insights → tdb-prod-2', 'Open', 'New credentials'],
						['staging → tdb-shared', 'Open', 'Closed'],
						['Admin console → Tessera', 'Open', 'Closed']
					]
				}
			}
		},
		{
			floor: 'B1',
			spot: 'log',
			label: 'Maintenance log',
			clue: {
				id: 'ups-event',
				title: 'Power event, 08:37',
				gist: 'The servers switched to battery power three minutes before the first ticket.',
				dead: true,
				ruledOut: 'It was the scheduled monthly backup power test; the servers never lost power, and the failures were on the Tessera side.',
				doc: {
					type: 'log',
					source: 'Maintenance log · B1 · today',
					head: ['Time', 'Unit', 'Event'],
					rows: [
						['08:37', 'UPS-2', 'Switched to battery'],
						['08:39', 'UPS-2', 'Back on mains'],
						['08:40', 'UPS-2', 'Self-test passed']
					],
					mark: [0]
				}
			}
		},
		{
			floor: '4',
			spot: 'npc',
			npc: 'theo',
			label: 'Theo Brandt',
			lines: [
				"Gus says every connection was rotated or closed by 10:05. Good. That's our line in the sand.",
				"Tessera's notice names one region, and only tdb-prod-1 lives there. Here's what it holds. I've also started continuous monitoring of Tessera."
			],
			clue: {
				id: 'exposure',
				title: 'Possible exposure',
				gist: 'Customer names, emails and order history could have been exposed. No card data.',
				doc: {
					type: 'doc',
					title: 'Possible exposure · tdb-prod-1',
					lines: [
						"Region named in Tessera's notice: us-east",
						'Halyard cluster there: tdb-prod-1 (Checkout)',
						'Holds: customer names, emails, order history',
						'Not held: card numbers (tokenized elsewhere)',
						'Continuous monitoring of Tessera: on'
					],
					mark: [2, 3]
				}
			}
		},
		{
			floor: '4',
			spot: 'dns',
			label: 'DNS log console',
			clue: {
				id: 'dns-quiet',
				title: 'DNS after isolation',
				gist: 'No unusual lookups from production after 10:05.',
				bonus: true,
				tool: 'log-lens',
				doc: {
					type: 'log',
					source: 'DNS log · lookups from production',
					head: ['Time', 'Host', 'Lookup', 'Note'],
					rows: [
						['09:58', 'prod-checkout', 'db.tessera.example', 'Expected'],
						['10:06', 'prod-checkout', 'db.tessera.example', 'New credentials'],
						['10:00–11:00', 'all prod', 'No new domains', 'Quiet']
					],
					mark: [2]
				}
			}
		},
		{
			floor: '5',
			spot: 'npc',
			npc: 'ken',
			label: 'Ken Adair',
			lines: [
				"Theo says customer names, emails and order history. That's personal data, so the contract matters now.",
				"Two clauses you'll want upstairs: when Tessera had to tell us, and when we're allowed to walk away."
			],
			clue: {
				id: 'clauses',
				title: 'Tessera DB contract clauses',
				gist: 'Tessera met the 72-hour notice. Halyard may terminate for cause.',
				doc: {
					type: 'doc',
					title: 'Tessera DB master agreement',
					lines: [
						'§9.1 Notify Halyard of any incident within 72 hours',
						'Tessera notified Halyard 46 hours after it began',
						'§14.3 Halyard may terminate for cause after an incident',
						'§14.5 Tessera returns all data within 30 days of exit'
					],
					mark: [1, 2]
				}
			}
		},
		{
			floor: '5',
			spot: 'npc',
			npc: 'marisol',
			label: 'Marisol Grant',
			lines: [
				'If Elliot asks whether we have somewhere to go, the answer is yes.',
				'Quarry Data passed our assessment last year as the backup. A move would take about eight weeks.'
			],
			clue: {
				id: 'backup',
				title: 'Backup provider',
				gist: 'Quarry Data is assessed and ready as a backup, about eight weeks to move.',
				bonus: true,
				doc: {
					type: 'doc',
					title: 'Backup provider · Quarry Data',
					lines: ['Assessed last October: within appetite', 'Migration estimate: 8 weeks', 'Contract: terms agreed, not signed', 'Owner: Marisol Grant']
				}
			}
		},
		{
			floor: '5',
			spot: 'bin',
			label: 'Shredder bin',
			clue: {
				id: 'renewal-quote',
				title: 'Tessera DB renewal quote',
				gist: "Tessera's renewal quote for January, with a price rise.",
				dead: true,
				ruledOut: "The renewal price is January's procurement question and has no bearing on the incident or the risk rating.",
				doc: {
					type: 'doc',
					title: 'Tessera DB · renewal quote',
					lines: ['Term: Jan 15, 2027 – Jan 14, 2028', 'Price: up 18% on this year', 'Includes: two managed clusters', 'Valid until: Dec 1'],
					mark: [1]
				}
			}
		},
		{
			floor: '6',
			spot: 'npc',
			npc: 'ada',
			label: 'Ada Whitfield',
			lines: [
				'Start with the register, not the vendor. Our appetite for customer data risk is low.',
				"The BIA says Checkout can be down four hours at most. With Ken's clauses and Theo's exposure, Tessera sits outside our appetite as things stand."
			],
			clue: {
				id: 'register-entry',
				title: 'Risk register: R-14',
				gist: 'Tessera is now outside appetite: add controls, or exit.',
				doc: {
					type: 'log',
					source: 'Risk register · R-14',
					head: ['Field', 'Before today', 'Now'],
					rows: [
						['Risk', 'Database provider breach', 'Same'],
						['Appetite', 'Low', 'Low'],
						['BIA: Checkout', 'Down 4 hours max', 'Down 4 hours max'],
						['Rating', 'Within appetite', 'Outside appetite'],
						['Options', '—', 'Add controls, or exit']
					],
					mark: [3, 4]
				}
			}
		},
		{
			floor: '7',
			spot: 'npc',
			npc: 'dana',
			label: 'Dana Kerr',
			lines: [
				'Ada says outside appetite. Then Elliot needs a decision, not a lecture.',
				"Let's put it on one page in plain words. He'll read the top and the bottom."
			],
			clue: {
				id: 'briefing',
				title: 'One page for Elliot',
				gist: 'The whole morning on one page, ending in a choice.',
				doc: {
					type: 'doc',
					title: 'For Elliot · one page',
					lines: [
						'Tessera, who runs our customer databases, was broken into.',
						'Names, emails and order history may have been seen. No card numbers.',
						'We closed or changed every connection by 10:05.',
						'Tessera told us in 46 hours. They owed us 72.',
						'As things stand, this is more risk than we agreed to carry.',
						'Your call: stay with extra safeguards, or start moving off Tessera.'
					],
					mark: [5]
				}
			}
		},
		{
			floor: '7',
			spot: 'npc',
			npc: 'elliot',
			label: 'Elliot Shaw',
			lines: [
				'Dana tells me you carried this from the help desk up. Thank you.',
				"Before I choose, tell me what you'd do and why. Then it's my call."
			]
		}
	],
	links: [
		{ a: 'ticket-spike', b: 'sdk-map', why: "The failing sign-ins and slow pages are on the services that use Tessera's SDK." },
		{ a: 'sdk-map', b: 'env-map', why: 'The SDK versions lead to the environments that connect to Tessera.' },
		{ a: 'env-map', b: 'isolation', why: 'The environments Rosa found are the connections Gus rotated or closed.' },
		{ a: 'isolation', b: 'exposure', why: 'Only one isolated cluster held customer data, so that is what could have been exposed.' },
		{ a: 'exposure', b: 'clauses', why: "Customer data at risk puts the contract's notice and exit clauses in play." },
		{ a: 'exposure', b: 'register-entry', why: 'Possible customer data exposure moves Tessera outside the appetite set in the register.' },
		{ a: 'clauses', b: 'register-entry', why: 'Tessera kept to the contract, and the register still says the risk is too high as things stand.' },
		{ a: 'register-entry', b: 'briefing', why: "The register's rating and the choice it leaves are the bottom line of Elliot's page." }
	],
	contain: {
		kind: 'chain',
		title: 'Up the Chain',
		prompt: "Run the building. Hand each floor the finding from the floor below. A wrong item costs time, and a skipped floor leaves a gap in Elliot's brief.",
		seconds: 90,
		stops: [
			{
				floor: '1',
				who: 'jordan',
				ask: 'Forty tickets since 8:40. What came out of the briefing?',
				options: [
					{ text: 'Tessera DB disclosed a compromise at 8:15.', good: true },
					{ text: 'A phishing email went to all staff.', good: false },
					{ text: 'The office Wi-Fi was upgraded overnight.', good: false }
				],
				gives: 'Sign-in failures and slow pages on Checkout and Mobile.'
			},
			{
				floor: '2',
				who: 'sam',
				ask: 'Which tickets? Tell me where to look.',
				options: [
					{ text: 'Password reset requests from staff.', good: false },
					{ text: 'Sign-in failures and slow pages on Checkout and Mobile.', good: true },
					{ text: 'A printer jam on Floor 3.', good: false }
				],
				gives: 'Services on the Tessera SDK, with versions.'
			},
			{
				floor: '3',
				who: 'rosa',
				ask: 'Which services, on which SDK version?',
				options: [
					{ text: 'Every service in every repo.', good: false },
					{ text: 'Only the marketing site.', good: false },
					{ text: 'Checkout and Mobile on 4.2.1, Insights on 3.9.0.', good: true }
				],
				gives: 'Environments that connect to Tessera.'
			},
			{
				floor: 'B1',
				who: 'gus',
				ask: 'Which connections do I isolate?',
				options: [
					{ text: 'Both production clusters and shared staging.', good: true },
					{ text: 'Everything, CI included.', good: false },
					{ text: 'Just the admin console.', good: false }
				],
				gives: 'Every Tessera connection rotated or closed by 10:05.'
			},
			{
				floor: '4',
				who: 'theo',
				ask: "What's isolated, and since when?",
				options: [
					{ text: 'Nothing yet. We are waiting on Tessera.', good: false },
					{ text: 'Every Tessera connection rotated or closed by 10:05.', good: true },
					{ text: 'Only staging.', good: false }
				],
				gives: 'What data could have been exposed, and monitoring on.'
			},
			{
				floor: '5',
				who: 'ken',
				ask: 'What data, and whose?',
				options: [
					{ text: 'Card numbers from Checkout.', good: false },
					{ text: 'Internal test data only.', good: false },
					{ text: "Customers' names, emails and order history. No card numbers.", good: true }
				],
				gives: 'The notice and exit clauses.'
			},
			{
				floor: '6',
				who: 'ada',
				ask: 'What does the contract say, and did Tessera keep to it?',
				options: [
					{ text: 'Notice within 72 hours, met in 46. We may terminate for cause.', good: true },
					{ text: 'There is no contract on file.', good: false },
					{ text: 'Tessera keeps our data after exit.', good: false }
				],
				gives: 'Tessera against the BIA and the register: outside appetite.'
			},
			{
				floor: '7',
				who: 'dana',
				ask: 'Where does this leave us against our appetite?',
				options: [
					{ text: 'Within appetite. Nothing to decide.', good: false },
					{ text: 'Outside appetite as things stand: add controls, or exit.', good: true },
					{ text: 'Turn off Checkout until Tessera is fixed.', good: false }
				],
				gives: 'One page for Elliot, ending in a choice.'
			}
		]
	},
	debrief: {
		happened: [
			{
				text: 'Tessera DB, a vendor, was breached. Each floor added one piece, from the first tickets to the decision, and none was skipped.',
				good: true,
				why: 'Right. The breach was at the vendor; the response was everyone carrying their piece up.'
			},
			{
				text: "Halyard's own systems were broken into through the help desk.",
				good: false,
				why: "Halyard's systems held. The breach was at the vendor, and the tickets were the first sign of it."
			},
			{
				text: 'Nothing really happened, because the response was fast.',
				good: false,
				why: "The breach still happened. A fast, calm response limits what it touches; it doesn't undo it."
			}
		],
		inform: {
			who: ['elliot', 'ada', 'ken', 'theo'],
			why: 'Elliot owns the decision, Ada records it in the register, Ken handles the customer notice, and Theo keeps watching Tessera.'
		},
		changes: [
			{
				text: "Tessera's decision, owner and review date go in one vendor record that engineering, risk and legal all work from.",
				good: true,
				why: 'The next time anyone asks about Tessera, every floor reads the same story.'
			},
			{
				text: 'Move every database in-house so no vendor can be breached again.',
				good: false,
				why: 'In-house systems get breached too, and the move would stall work that was fine. The risk is managed, not wished away.'
			},
			{
				text: 'Write a new incident policy before the next one.',
				good: false,
				why: 'The response worked because every floor knew its piece. What was missing was one place to keep the vendor\'s story, not another policy.'
			}
		]
	},
	review: {
		summary:
			"Tessera DB disclosed a compromise at 8:15. By 10:05 every connection to it was rotated or closed. Each floor added one piece: the ticket pattern, the SDK versions, the environments, the isolation, the possible exposure, the contract terms and the register's rating. By noon Elliot had one page in plain words and made the call. The breach still happened. What this measures is how calmly the team carried it up.",
		well: [
			"No floor was skipped, so Elliot's page had no gaps.",
			'Every connection was rotated or closed within two hours of the notice.',
			'Ken knew Tessera had met its notice clause before anyone asked.'
		],
		change: [
			"Tessera's decision, owner and review date live in one vendor record.",
			'Insights moves to the current Tessera client.',
			'Continuous monitoring of Tessera stays on, whichever way Elliot decided.'
		],
		takeaway: 'No floor can answer a vendor incident alone. Everyone has a piece, and the response is carrying each one up the chain.'
	},
	unlocks: [
		{ kind: 'guide', card: 'everyone-piece' },
		{ kind: 'guide', card: 'one-record' }
	],
	finale: {
		decision: {
			prompt:
				"Dana has handed Elliot the page. Tessera was breached, customer names, emails and order history could have been seen, and as things stand the risk is more than Halyard agreed to carry. Elliot asks what you'd do. It's his call.",
			options: [
				{
					text: 'Stay with Tessera, with added safeguards',
					outcome:
						"Halyard stays, on conditions: Security checks Tessera's fixes, customer data is locked with Halyard's own keys, and Tessera is reviewed every month instead of every year. Ada records the risk as accepted with safeguards, with Elliot's name and a review date. The breach still happened, and customers who may be affected are told plainly this week."
				},
				{
					text: 'Begin moving off Tessera',
					outcome:
						'Halyard starts the move to Quarry Data, about eight weeks. Marisol and Ken open the exit under the contract, Rosa plans the migration, and Tessera stays isolated and watched until the last database moves. The breach still happened, and customers who may be affected are told plainly this week.'
				}
			]
		}
	},
	guide: 'everyone-piece',
	bonusCard: {
		id: 'notice-clause',
		title: 'Notification clauses',
		body: "A contract can require a vendor to tell you about an incident within a set time, often 72 hours. Knowing the clause before an incident tells you what you are owed, and when.",
		lookup: 'Vendor breach notification clauses.'
	}
};
