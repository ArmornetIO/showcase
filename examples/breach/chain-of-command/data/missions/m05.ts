import type { Mission } from '../types.js';

export const M05: Mission = {
	n: 5,
	id: 'the-worm',
	title: 'The Worm',
	problem: 'Self-spreading package compromise',
	floors: ['2', '3', '4', '6'],
	brief: {
		what: "Security's threat feed reports malware called Tumbleweed spreading through a package registry. It steals publishing tokens from developer machines and republishes itself into every package that token can reach.",
		objective: 'Find out whether Halyard pulled an affected version, where it went, and whether Halyard republished it.',
		lines: [
			'Theo flagged this an hour ago. It moves fast, so we move steadily.',
			'Start on Engineering. Sam has the lockfiles, and Devi installed dependencies on web this week.',
			"When you know which products were touched, Ada on Risk needs to hear it in her terms, not ours."
		]
	},
	hotspots: [
		{
			floor: '2',
			spot: 'npc',
			npc: 'sam',
			label: 'Sam Lin',
			lines: [
				'I pulled the lockfiles from all three repos. payments-api pins tiny-retry to 1.8.3, so that one should be fine.',
				'web and infra float to the latest patch. That bit us this time.'
			],
			clue: {
				id: 'lockfiles',
				title: 'Lockfile versions',
				gist: 'web locks tiny-retry 1.8.4 and infra locks quickhash 2.4.1. payments-api pinned 1.8.3.',
				doc: {
					type: 'log',
					source: 'Lockfiles · main branch',
					head: ['Repo', 'Package', 'Locked', 'Range'],
					rows: [
						['payments-api', 'tiny-retry', '1.8.3', '1.8.3'],
						['web', 'tiny-retry', '1.8.4', '^1.8.0'],
						['infra', 'quickhash', '2.4.1', '^2.4.0'],
						['web', '@halyard/config', '2.3.0', '^2.3.0']
					],
					mark: [1, 2]
				}
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'devi',
			label: 'Devi Rao',
			lines: [
				'I ran an install on web on Tuesday afternoon. The fan spun up for a minute, and I figured it was the build.',
				'I keep a publish token on my laptop for ui-kit releases. Is that the problem?'
			],
			clue: {
				id: 'npmrc',
				title: "Devi's registry config",
				gist: "A token that can publish @halyard packages is saved on Devi's laptop.",
				doc: {
					type: 'doc',
					title: '~/.npmrc · Devi\'s laptop',
					lines: ['//registry.example/:_authToken=••••3f2a', 'Scope: @halyard', 'Can publish: @halyard/ui-kit, @halyard/config', 'Created: 14 months ago · Expires: never'],
					mark: [0, 2, 3]
				}
			}
		},
		{
			floor: '2',
			spot: 'tv',
			label: 'Team chat',
			clue: {
				id: 'fan-chat',
				title: '#eng chat, Tuesday',
				gist: "Sam's laptop fan was running hot on Tuesday afternoon, around the time of Devi's install.",
				dead: true,
				ruledOut: "Sam's fan was the video call app re-indexing after an update; Sam's laptop didn't install web this week.",
				doc: {
					type: 'chat',
					channel: 'eng',
					msgs: [
						{ who: 'Sam Lin', t: 'Tue 14:55', text: "Anyone else's laptop fan going wild since lunch?" },
						{ who: 'Rosa Delgado', t: 'Tue 14:57', text: 'The video call app updated today. It re-indexes everything on first launch.' },
						{ who: 'Sam Lin', t: 'Tue 15:20', text: 'Yep, quiet again. Thanks.' }
					]
				}
			}
		},
		{
			floor: '2',
			spot: 'bin',
			label: 'Recycling bin',
			clue: {
				id: 'audit-printout',
				title: 'Dependency audit printout',
				gist: 'An audit of payments-api lists three high-severity findings.',
				dead: true,
				ruledOut: "The findings are a slow regular expression in a test-only package. It isn't Tumbleweed, and it never ships.",
				doc: {
					type: 'log',
					source: 'Dependency audit · payments-api · Mon',
					head: ['Package', 'Severity', 'Used in'],
					rows: [
						['glob-parse 3.1.0', 'high', 'tests only'],
						['glob-parse 3.1.0', 'high', 'tests only'],
						['glob-parse 3.1.0', 'high', 'tests only']
					],
					mark: [0, 1, 2]
				}
			}
		},
		{
			floor: '3',
			spot: 'runners',
			label: 'Build runners',
			clue: {
				id: 'ci-cache',
				title: 'CI dependency caches',
				gist: 'The web-deps cache still holds tiny-retry 1.8.4, so every rebuild pulls it again.',
				doc: {
					type: 'log',
					source: 'CI caches · dependency layers',
					head: ['Cache', 'Holds', 'Last used'],
					rows: [
						['web-deps-v12', 'tiny-retry 1.8.4', 'Wed 09:41'],
						['pay-deps-v30', 'tiny-retry 1.8.3', 'Wed 11:02'],
						['infra-deps-v7', 'quickhash 2.4.1', 'Tue 16:20']
					],
					mark: [0, 2]
				}
			}
		},
		{
			floor: '3',
			spot: 'npc',
			npc: 'rosa',
			label: 'Rosa Delgado',
			lines: [
				'Two builds came out of affected dependencies this week, and both shipped.',
				"Infra's nightly is paused for the migration, so nothing was built from quickhash yet."
			],
			clue: {
				id: 'deploys',
				title: 'Builds that shipped',
				gist: 'web #918 shipped to Halyard Checkout; insights-worker #77 shipped to Halyard Insights.',
				doc: {
					type: 'log',
					source: 'Deploy history · this week',
					head: ['Build', 'Pulled', 'Shipped to'],
					rows: [
						['web #918', 'tiny-retry 1.8.4', 'Halyard Checkout'],
						['insights-worker #77', '@halyard/config 2.3.1', 'Halyard Insights'],
						['payments-api #4190', 'tiny-retry 1.8.3', 'Halyard Mobile API'],
						['infra nightly', 'paused', 'nothing']
					],
					mark: [0, 1]
				}
			}
		},
		{
			floor: '3',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'token-rotation',
				title: 'Token rotation report',
				gist: 'A publishing token was rotated at 22:00 Wednesday, under two hours before the bad release.',
				dead: true,
				ruledOut: "That was the scheduled monthly rotation of CI's own token; @halyard/config 2.3.1 came from the token on Devi's laptop.",
				doc: {
					type: 'doc',
					title: 'Credential rotation · Wed',
					lines: ['Token: ci-publish (CI only)', 'Rotated: Wed 22:00 · scheduled', 'Old token revoked: yes', 'Next rotation: in 30 days'],
					mark: [1]
				}
			}
		},
		{
			floor: '4',
			spot: 'feed',
			label: 'Threat feed',
			clue: {
				id: 'advisory',
				title: 'Advisory: Tumbleweed',
				gist: 'Tumbleweed affects tiny-retry 1.8.4 and quickhash 2.4.1, and steals publishing tokens.',
				doc: {
					type: 'doc',
					title: 'Threat feed · Tumbleweed',
					lines: [
						'Affected: tiny-retry 1.8.4, quickhash 2.4.1',
						'Runs on install, reads saved registry tokens',
						'Republishes itself into packages the token can publish',
						'Safe: tiny-retry 1.8.3, quickhash 2.4.0'
					],
					mark: [0, 1, 2]
				}
			}
		},
		{
			floor: '4',
			spot: 'npc',
			npc: 'theo',
			label: 'Theo Brandt',
			lines: [
				'Our own packages are the part I worry about. If Halyard published a copy, our customers pulled it too.',
				'Run the Signature Checker over the @halyard releases. CI signs; laptops don\'t.'
			],
			clue: {
				id: 'halyard-publishes',
				title: '@halyard releases',
				gist: '@halyard/config 2.3.1 was published from Devi\'s laptop token, unsigned, not from CI.',
				tool: 'signature-checker',
				doc: {
					type: 'log',
					source: 'Registry · @halyard scope',
					head: ['Version', 'Published', 'By', 'Signed'],
					rows: [
						['ui-kit 4.1.0', 'Mon 10:12', 'CI', 'yes'],
						['config 2.3.0', 'Mon 10:15', 'CI', 'yes'],
						['config 2.3.1', 'Wed 23:47', 'token ••••3f2a', 'no']
					],
					mark: [2]
				}
			}
		},
		{
			floor: '4',
			spot: 'dns',
			label: 'DNS log console',
			clue: {
				id: 'laptop-dns',
				title: "DNS from Devi's laptop",
				gist: 'During Tuesday\'s install, Devi\'s laptop looked up an unknown domain.',
				bonus: true,
				tool: 'log-lens',
				doc: {
					type: 'log',
					source: 'DNS resolver · HAL-0388 (Devi)',
					head: ['Time', 'Query'],
					rows: [
						['Tue 15:01', 'registry.example'],
						['Tue 15:02', 'pkg-telemetry.example'],
						['Tue 15:02', 'pkg-telemetry.example']
					],
					mark: [1, 2]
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
				gist: 'Halyard Checkout is rated critical; Halyard Insights is moderate.',
				doc: {
					type: 'doc',
					title: 'BIA · customer-facing products',
					lines: [
						'Halyard Checkout · critical · customer payments, card data',
						'Halyard Insights · moderate · usage reports',
						'Halyard Mobile · high · account access',
						'Max tolerable outage, Checkout: 2 hours'
					],
					mark: [0, 1]
				}
			}
		},
		{
			floor: '6',
			spot: 'npc',
			npc: 'ada',
			label: 'Ada Whitfield',
			lines: [
				'Tell me which products, how critical, and whether customers were exposed. I can work with that.',
				"Open source dependency compromise is already in the register. This tells me the likelihood needs another look."
			],
			clue: {
				id: 'register',
				title: 'Risk register entry',
				gist: 'Dependency compromise is in the register, rated "possible," last reviewed in spring.',
				bonus: true,
				doc: {
					type: 'doc',
					title: 'Risk register · R-014',
					lines: ['Open source dependency compromise', 'Likelihood: possible · Impact: high', 'Owner: Dana Kerr', 'Last reviewed: April'],
					mark: [1, 3]
				}
			}
		},
		{
			floor: '6',
			spot: 'table',
			label: 'Meeting table',
			clue: {
				id: 'committee-agenda',
				title: 'Risk committee agenda',
				gist: 'This week\'s risk committee agenda lists a package registry incident.',
				dead: true,
				ruledOut: "The agenda item is last quarter's registry outage, an availability issue that is already closed, not this compromise.",
				doc: {
					type: 'doc',
					title: 'Risk committee · Thursday',
					lines: ['1. Risk register: quarterly review', '2. Package registry incident (Q3): close-out', '3. Vendor renewals due in December', '4. Appetite statement: no change'],
					mark: [1]
				}
			}
		}
	],
	links: [
		{ a: 'advisory', b: 'lockfiles', why: 'web and infra lock versions the advisory lists. payments-api pinned a safe one.' },
		{ a: 'lockfiles', b: 'ci-cache', why: 'The CI cache still holds tiny-retry 1.8.4, so rebuilds keep pulling it.' },
		{ a: 'ci-cache', b: 'deploys', why: 'Builds from that cache shipped to Halyard Checkout and Halyard Insights.' },
		{ a: 'advisory', b: 'npmrc', why: "Tumbleweed reads saved registry tokens, and Devi's laptop had one." },
		{ a: 'npmrc', b: 'halyard-publishes', why: "@halyard/config 2.3.1 was published with Devi's token, not from CI." },
		{ a: 'deploys', b: 'bia', why: 'Halyard Checkout, one of the touched products, is rated critical.' }
	],
	contain: {
		kind: 'trace',
		title: 'Blast Radius',
		prompt: 'Start from the affected versions. Click every repo, cache, build and service that pulled one.',
		nodes: [
			{ id: 'tr', label: 'tiny-retry 1.8.4', type: 'package', hit: true, why: 'Listed in the Tumbleweed advisory.' },
			{ id: 'qh', label: 'quickhash 2.4.1', type: 'package', hit: true, why: 'Listed in the Tumbleweed advisory.' },
			{ id: 'cfg', label: '@halyard/config 2.3.1', type: 'package', parent: 'tr', hit: true, why: "Republished by the worm with Devi's stolen token." },
			{ id: 'web', label: 'web', type: 'repo', parent: 'tr', hit: true, why: 'Its lockfile floated up to 1.8.4.' },
			{ id: 'pay', label: 'payments-api', type: 'repo', parent: 'tr', hit: false, why: 'Pinned to 1.8.3, the last safe version.' },
			{ id: 'infra', label: 'infra', type: 'repo', parent: 'qh', hit: true, why: 'Its lockfile holds quickhash 2.4.1.' },
			{ id: 'cache', label: 'web-deps-v12', type: 'cache', parent: 'web', hit: true, why: 'The CI cache stored 1.8.4 for every later build.' },
			{ id: 'b918', label: 'web #918', type: 'build', parent: 'cache', hit: true, why: 'Built from the poisoned cache.' },
			{ id: 'checkout', label: 'Halyard Checkout', type: 'service', parent: 'b918', hit: true, why: 'Running build #918.' },
			{ id: 'b4190', label: 'payments-api #4190', type: 'build', parent: 'pay', hit: false, why: 'Built from the pinned, safe version.' },
			{ id: 'mobile', label: 'Halyard Mobile API', type: 'service', parent: 'b4190', hit: false, why: 'Runs payments-api #4190, which is clean.' },
			{ id: 'b77', label: 'insights-worker #77', type: 'build', parent: 'cfg', hit: true, why: 'Its range picked up @halyard/config 2.3.1.' },
			{ id: 'insights', label: 'Halyard Insights', type: 'service', parent: 'b77', hit: true, why: 'Running insights-worker #77.' },
			{ id: 'nightly', label: 'infra nightly', type: 'build', parent: 'infra', hit: false, why: 'Paused this week, so nothing was built from quickhash.' }
		]
	},
	debrief: {
		happened: [
			{
				text: "Tumbleweed reached Halyard through two affected packages, stole the publishing token on Devi's laptop and republished itself into @halyard/config. Builds from those versions shipped to Halyard Checkout and Halyard Insights.",
				good: true,
				why: 'Right. Two ways in, one way out, and two products touched.'
			},
			{
				text: 'Devi installed a package without checking it.',
				good: false,
				why: "Devi ran a normal install from web's lockfile. The version was compromised upstream; any of us would have pulled it."
			},
			{ text: "Halyard isn't exposed, because payments-api pinned a safe version.", good: false, why: 'payments-api did. web, infra and @halyard/config did not.' }
		],
		inform: {
			who: ['theo', 'rosa', 'sam', 'ada'],
			why: 'Security owns the response, Platform clears caches and rebuilds, Engineering pins versions and rotates tokens, and Risk needs to know Checkout and Insights were touched.'
		},
		changes: [
			{
				text: 'Pin safe versions, clear the caches, rotate every publishing token, and publish @halyard packages only from CI with a signature.',
				good: true,
				why: 'It stops the spread and takes tokens off laptops without blocking installs that were fine.'
			},
			{ text: 'Freeze every dependency update for a quarter.', good: false, why: "A freeze keeps today's versions, bad ones included, and blocks security fixes too." },
			{ text: 'Scan every repo once a week from now on.', good: false, why: 'Tumbleweed moved in hours. A weekly scan would have found it after it shipped.' }
		]
	},
	review: {
		summary:
			"Tumbleweed reached Halyard through tiny-retry 1.8.4 and quickhash 2.4.1. Installing web on Devi's laptop let it read a saved publishing token, and it republished itself as @halyard/config 2.3.1. Builds from affected versions shipped to Halyard Checkout and Halyard Insights. Versions are pinned, caches cleared, tokens rotated, 2.3.1 is deprecated and Risk has been briefed.",
		well: ['payments-api pinned its dependencies, which kept Halyard Mobile clean.', 'CI signs every release it publishes, so the odd one out stood out at once.'],
		change: ['@halyard packages publish only from CI, with short-lived credentials.', 'Lockfiles pin exact versions; updates arrive as reviewed pull requests.', 'Caches are rebuilt whenever an advisory names a cached version.'],
		takeaway: 'The window between a compromised maintainer and a compromised customer is now shorter than manual review or scheduled scanning can cover.'
	},
	unlocks: [
		{ kind: 'floor', floors: ['5', '6'], label: 'Risk floor access' },
		{ kind: 'guide', card: 'speed' }
	],
	guide: 'speed',
	bonusCard: {
		id: 'publishing-tokens',
		title: 'Publishing tokens',
		body: "A token that can publish a package is worth as much as that package's whole user base. Publishing from CI with short-lived credentials keeps those tokens off laptops entirely.",
		lookup: 'Trusted publishing for package registries.'
	}
};
