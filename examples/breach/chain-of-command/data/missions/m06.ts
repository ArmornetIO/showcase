import type { Mission } from '../types.js';

export const M06: Mission = {
	n: 6,
	id: 'shadow-vendor',
	title: 'Shadow Vendor',
	problem: 'Vendor in use but never approved',
	floors: ['2', '5', '6'],
	brief: {
		what: "Finance found a $1,840 invoice from Sendwell, an email and SMS API. Sendwell isn't on Procurement's vendor list, and nobody in Finance knows who signed up.",
		objective: 'Find where Sendwell is used and what it handles, then bring it onto the vendor list properly.',
		lines: [
			'Finance sent over an invoice this morning. The company is called Sendwell, and Procurement has never heard of it.',
			"If we're paying for it, someone is using it. Start on Engineering and find out who, and what it touches.",
			"You have the Log Lens now. DNS will tell you more than the invoice will."
		]
	},
	hotspots: [
		{
			floor: '2',
			spot: 'monitors',
			label: "Sam's monitors",
			clue: {
				id: 'sdk',
				title: 'Sendwell SDK in the web app',
				gist: "Sendwell's SDK sends customer emails and texts from the web app.",
				doc: {
					type: 'diff',
					file: 'web/src/notify.ts',
					lines: [
						{ t: "import { Sendwell } from '@sendwell/node';", op: '+' },
						{ t: 'const sw = new Sendwell(process.env.SENDWELL_KEY);', op: '+' },
						{ t: 'export async function sendReceipt(order) {' },
						{ t: '  await sw.email.send({ to: order.customer.email,', op: '+' },
						{ t: "    template: 'receipt', data: order });", op: '+' },
						{ t: '  await sw.sms.send({ to: order.customer.phone,', op: '+' },
						{ t: '    text: `Order ${order.id} confirmed` });', op: '+' },
						{ t: '}' }
					]
				}
			}
		},
		{
			floor: '2',
			spot: 'tv',
			label: 'Team dashboard',
			clue: {
				id: 'dns',
				title: 'DNS lookups, production',
				gist: 'Production calls api.sendwell.example about 18,600 times a day, since March 14.',
				tool: 'log-lens',
				doc: {
					type: 'log',
					source: 'DNS lookups · production · last 30 days',
					head: ['Domain', 'First seen', 'Per day', 'From'],
					rows: [
						['api.latchkey.example', '2023', '41,200', 'web, mobile'],
						['api.sendwell.example', 'Mar 14', '18,600', 'web, payments-api'],
						['api.coinrail.example', '2022', '9,950', 'payments-api'],
						['cdn.pixelcourt.example', 'Aug 2', '310', 'web']
					],
					mark: [1]
				}
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'sam',
			label: 'Sam Lin',
			lines: [
				'We needed SMS for password reset codes on Mobile. Sendwell had a free tier and a clean SDK, so I signed up.',
				'When the free tier ran out I put it on the team card. Honestly, I thought procurement was for big contracts.',
				"Here's the welcome email. Ask me anything about how we call it."
			],
			clue: {
				id: 'signup',
				title: 'Sendwell welcome email',
				gist: 'Sam signed up on March 14 and billed it to the team card.',
				doc: {
					type: 'email',
					from: 'Sendwell <hello@sendwell.example>',
					to: 'sam.lin@halyardsystems.example',
					subject: 'Welcome to Sendwell, Sam',
					date: 'Mar 14',
					body: 'Your Growth plan is live. API key created: sw_••••3f. Billing: team card ending 4412. Next step: verify a sender domain.'
				}
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'devi',
			label: 'Devi Rao',
			lines: [
				"I reused Sam's notify helper in web last sprint for order receipts. It just worked.",
				"Is something wrong with it? It's been solid all month."
			]
		},
		{
			floor: '2',
			spot: 'bin',
			label: 'Recycling bin',
			clue: {
				id: 'postline-notice',
				title: 'API key rotation notice',
				gist: 'A printed notice about rotating the key that sends customer email.',
				dead: true,
				ruledOut: 'Postline Mail is an approved vendor with a contract and a register line; this is its routine yearly key rotation.',
				doc: {
					type: 'email',
					from: 'Postline Mail <notices@postlinemail.example>',
					to: 'platform@halyardsystems.example',
					subject: 'Action needed: rotate your sending key by Nov 30',
					date: 'Nov 1',
					body: 'Your production sending key expires on Nov 30. Create a new key in the dashboard and update your services. Mail sent with the old key after that date will be rejected.'
				}
			}
		},
		{
			floor: '2',
			spot: 'whiteboard',
			label: 'Whiteboard',
			clue: {
				id: 'sms-spike',
				title: 'SMS provider shortlist',
				gist: 'Three SMS providers on the board, one of them Textwire, with "signed up?" next to it.',
				dead: true,
				ruledOut: 'Textwire was only tried in a one-day spike with a trial key that expired in March; nothing in the code or DNS calls it.',
				doc: {
					type: 'doc',
					title: 'Whiteboard · SMS for reset codes (spike, Mar)',
					lines: ['Sendwell: free tier, clean SDK ✓', 'Textwire: trial key, signed up? (Devi)', 'Postline: email only, no SMS', 'Decision: Sendwell'],
					mark: [1]
				}
			}
		},
		{
			floor: '5',
			spot: 'vendors',
			label: 'Vendor list',
			clue: {
				id: 'vendor-list',
				title: 'Approved vendor list',
				gist: "Sendwell isn't on the approved vendor list.",
				doc: {
					type: 'doc',
					title: 'Approved vendors · S–T',
					lines: ['Salesforge · CRM · assessed Jan', 'Shipnorth · logistics · assessed Apr', 'Tessera DB · database · assessed Jun', '(no entry for Sendwell)'],
					mark: [3]
				}
			}
		},
		{
			floor: '5',
			spot: 'npc',
			npc: 'marisol',
			label: 'Marisol Grant',
			lines: [
				'Every vendor on our list has a line in the risk register and was assessed against our risk appetite before we signed. Sendwell has neither.',
				'Finance forwarded this invoice. No purchase order, no vendor record. That is how it reached me.',
				"Nobody was dodging the process. It tells me the process was hard to find."
			],
			clue: {
				id: 'invoice',
				title: 'Invoice SW-10388',
				gist: 'Sendwell billed $1,840 for 212,400 messages in October, with no purchase order.',
				doc: {
					type: 'doc',
					title: 'Invoice SW-10388 · Sendwell Inc.',
					lines: ['Bill to: Halyard Systems, Finance', 'Period: October', 'Messages sent: 212,400 (SMS + email)', 'Amount due: $1,840.00', 'Purchase order: none'],
					mark: [2, 4]
				}
			}
		},
		{
			floor: '5',
			spot: 'npc',
			npc: 'ken',
			label: 'Ken Adair',
			lines: [
				"Sam accepted Sendwell's online terms in March. They're binding, they just aren't ours.",
				"Without our contract there are no data terms and no notification clause. If Sendwell has an incident, they don't owe us a call."
			],
			clue: {
				id: 'no-contract',
				title: 'Contract index: Sendwell',
				gist: 'No contract, no data terms and no notification clause on file.',
				doc: {
					type: 'doc',
					title: 'Contract index · Sendwell',
					lines: ['Master agreement: none on file', 'Data processing terms: none', 'Incident notification clause: none', 'Accepted online: click-through terms, Mar 14'],
					mark: [0, 1, 2]
				}
			}
		},
		{
			floor: '5',
			spot: 'invoices',
			label: 'Invoice tray',
			clue: {
				id: 'card-spend',
				title: 'Team card statement',
				gist: 'Sendwell charged the team card every month from March to September.',
				bonus: true,
				doc: {
					type: 'log',
					source: 'Team card ending 4412',
					head: ['Month', 'Merchant', 'Amount'],
					rows: [
						['Mar', 'Sendwell', '$0.00'],
						['Apr', 'Sendwell', '$212.40'],
						['Jun', 'Sendwell', '$880.10'],
						['Sep', 'Sendwell', '$1,604.55'],
						['Oct', 'Sendwell (now invoiced)', '—']
					],
					mark: [3, 4]
				}
			}
		},
		{
			floor: '5',
			spot: 'inbox',
			label: 'Procurement inbox',
			clue: {
				id: 'salesforge-renewal',
				title: 'Renewal notice: Salesforge',
				gist: 'A vendor contract auto-renews in 14 days, and nobody has replied.',
				dead: true,
				ruledOut: 'Salesforge is on the vendor list, has a risk register line and was assessed in January; this is a normal renewal already on Marisol\'s calendar.',
				doc: {
					type: 'email',
					from: 'Salesforge Billing <billing@salesforge.example>',
					to: 'procurement@halyardsystems.example',
					subject: 'Your plan renews on Nov 20',
					date: 'Nov 6',
					body: 'Your annual CRM plan auto-renews on Nov 20 at the same seat count. No action is needed to continue. Reply to this email to change seats before then.'
				}
			}
		},
		{
			floor: '6',
			spot: 'npc',
			npc: 'ada',
			label: 'Ada Whitfield',
			lines: [
				'Start with the register. Customer contact data is rated high impact in the business impact analysis, and our appetite for sharing it with an unassessed vendor is low.',
				"Sendwell isn't in the register at all, so nothing has been measured against that appetite yet.",
				'Here is the BIA entry. Once Sendwell has a record, its assessment has something to score against.'
			],
			clue: {
				id: 'data',
				title: 'BIA: customer contact data',
				gist: 'Customer emails and phone numbers are high impact; Sendwell is not a listed vendor for them.',
				doc: {
					type: 'doc',
					title: 'Business impact analysis · Customer contact data',
					lines: ['Data: customer emails, phone numbers', 'Impact if exposed: high', 'Appetite: low; assessed vendors only', 'Vendors on record: Latchkey, Postline Mail', 'Sendwell: not listed'],
					mark: [2, 4]
				}
			}
		},
		{
			floor: '6',
			spot: 'sticky',
			label: 'Sticky note',
			clue: {
				id: 'ada-note',
				title: "Ada's note",
				gist: "Ada wants Finance's card spend checked against the vendor list.",
				bonus: true,
				doc: { type: 'note', text: 'Ask Finance: card spend with vendors NOT on the list. Every quarter? Cheapest discovery we have. — A.' }
			}
		},
		{
			floor: '6',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'sms-risk',
				title: 'Risk register: R-087',
				gist: 'A register entry about SMS delivery, rated medium and owned by the Mobile team.',
				dead: true,
				ruledOut: 'R-087 is an availability risk for the old Postline SMS add-on, closed last year when Mobile stopped using it.',
				doc: {
					type: 'log',
					source: 'Risk register · export, page 3',
					head: ['ID', 'Risk', 'Score', 'Owner', 'Status'],
					rows: [
						['R-086', 'Office network outage', '6', 'IT', 'Open'],
						['R-087', 'SMS reset codes delayed', '7', 'Mobile', 'Closed'],
						['R-088', 'Payroll vendor exit', '5', 'Finance', 'Open']
					],
					mark: [1]
				}
			}
		}
	],
	links: [
		{ a: 'sdk', b: 'dns', why: "The SDK in the web app is what's calling api.sendwell.example from production." },
		{ a: 'signup', b: 'dns', why: 'Traffic to Sendwell starts on March 14, the day Sam signed up.' },
		{ a: 'signup', b: 'invoice', why: "Sam's March sign-up is the account Finance is now being invoiced for." },
		{ a: 'invoice', b: 'vendor-list', why: "Halyard pays Sendwell, but it isn't on the approved vendor list." },
		{ a: 'no-contract', b: 'data', why: 'Sendwell handles high-impact customer data with no data terms in place.' },
		{ a: 'sdk', b: 'data', why: 'The SDK sends customer emails and phone numbers, data the BIA rates high impact.' }
	],
	contain: {
		kind: 'match',
		title: 'Vendor Match',
		prompt: 'Match each package and domain to the company behind it. If nothing shows a clear owner, flag it as unattributed instead of guessing.',
		left: [
			{ id: 'sw-pkg', text: '@sendwell/node', sub: 'npm package · web' },
			{ id: 'sw-dns', text: 'api.sendwell.example', sub: 'DNS · production' },
			{ id: 'lk-pkg', text: 'latchkey-sdk', sub: 'npm package · web, mobile' },
			{ id: 'ts-pkg', text: 'tessera-client', sub: 'npm package · payments-api' },
			{ id: 'cr-dns', text: 'api.coinrail.example', sub: 'DNS · payments-api' },
			{ id: 'px-dns', text: 'cdn.pixelcourt.example', sub: 'DNS · web' },
			{ id: 'sms-pkg', text: 'sms-helper', sub: 'npm package · mobile, publisher "dk-dev"' }
		],
		right: [
			{ id: 'sendwell', text: 'Sendwell' },
			{ id: 'latchkey', text: 'Latchkey' },
			{ id: 'tessera', text: 'Tessera DB' },
			{ id: 'coinrail', text: 'Coinrail Payments' },
			{ id: 'postline', text: 'Postline Mail' }
		],
		answer: {
			'sw-pkg': 'sendwell',
			'sw-dns': 'sendwell',
			'lk-pkg': 'latchkey',
			'ts-pkg': 'tessera',
			'cr-dns': 'coinrail',
			'px-dns': 'unattributed',
			'sms-pkg': 'unattributed'
		},
		why: {
			'sw-pkg': "Sendwell publishes its own SDK, and it's the one in notify.ts.",
			'sw-dns': 'The SDK calls this domain, and it matches the invoice.',
			'lk-pkg': "Latchkey's SDK handles sign-in in web and mobile.",
			'ts-pkg': "Tessera DB's client library talks to the payments database.",
			'cr-dns': 'Coinrail is the payment processor payments-api calls.',
			'px-dns': 'No package, contract or invoice names this domain. Flag it so someone owns the question.',
			'sms-pkg': 'A personal publisher with no company behind it. Flag it rather than pin it on Sendwell or Postline.'
		}
	},
	debrief: {
		happened: [
			{
				text: "An engineering team adopted Sendwell's API on a team card to send customer texts and emails. It reached production without procurement, a contract or an assessment.",
				good: true,
				why: 'Right. A useful tool, adopted in good faith, that never met the vendor process.'
			},
			{ text: 'Sendwell is billing Halyard for services it never used.', good: false, why: 'The SDK and the DNS logs show Halyard uses Sendwell every day.' },
			{
				text: 'Sam broke policy and hid the vendor.',
				good: false,
				why: 'Sam signed up openly, with a work email, to solve a real problem. The path to procurement was hard to find, and that is what changes.'
			}
		],
		inform: {
			who: ['marisol', 'ken', 'ada', 'sam'],
			why: "Procurement onboards Sendwell, Legal puts data terms in a contract, Risk adds it to the register, and Sam's team keeps it running meanwhile."
		},
		changes: [
			{
				text: 'Onboard Sendwell properly with an assessment, a contract and a vendor record, and keep it running meanwhile.',
				good: true,
				why: 'It closes the gap without cutting off reset codes and receipts customers rely on.'
			},
			{ text: 'Remove the Sendwell SDK today.', good: false, why: "Customers would stop getting reset codes and receipts. The service works; it needs a record, not an outage." },
			{ text: 'Block all card spend on software.', good: false, why: 'Teams would route around it. A quick, clear way to request a vendor works better than a wall.' }
		]
	},
	review: {
		summary:
			"Sam's team signed up for Sendwell in March to send password reset codes, and the web app later reused it for receipts. It handles customer emails and phone numbers with no contract, no assessment and no line in the risk register. It is now being onboarded with all three, and it stayed running throughout.",
		well: ['Finance flagged the invoice instead of just paying it.', 'Sam answered every question openly, so the timeline took minutes.'],
		change: [
			'Card spend is matched against the vendor list every quarter.',
			'Engineering has a short, clear way to request a new vendor.',
			'Sendwell gets a vendor record, a contract with data terms and an assessment.'
		],
		takeaway: 'The real vendor list is the one discovered from what the company actually uses, not the one it declared.'
	},
	unlocks: [
		{ kind: 'tool', tool: 'vendor-file' },
		{ kind: 'badge', badge: 'risk' },
		{ kind: 'guide', card: 'discovered' }
	],
	guide: 'discovered',
	bonusCard: {
		id: 'spend-trail',
		title: 'Follow the spend',
		body: "Card statements and expense reports often show a vendor before any contract does. Matching spend against the vendor list is one of the cheapest ways to find what's really in use.",
		lookup: 'SaaS spend discovery.'
	}
};
