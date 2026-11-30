import type { Mission } from '../types.js';

export const M03: Mission = {
	n: 3,
	id: 'helpful-extension',
	title: 'The Helpful Extension',
	problem: 'Compromised editor extension',
	floors: ['2', '4', '1'],
	brief: {
		what: 'Lintwise, an editor extension on almost every developer laptop, pushed an update on Tuesday. Since then, laptops on Floor 2 have been sending data to an address nobody recognizes.',
		objective: 'Find what changed in the extension, which laptops it reached, and what to do about it across the team.',
		lines: [
			'You have Log Lens now, so the DNS logs on the Security floor will open for you.',
			'Lintwise is a linter almost everyone on Engineering uses. It updated itself on Tuesday morning.',
			'Start with Sam on Engineering. Then the help desk: Jordan says the slow-laptop tickets have piled up.'
		]
	},
	hotspots: [
		{
			floor: '2',
			spot: 'monitors',
			label: "Sam's monitors",
			clue: {
				id: 'changelog',
				title: 'Lintwise changelog',
				gist: 'Tuesday\'s update added a "workspace sync" for a cloud cache.',
				doc: {
					type: 'doc',
					title: 'Lintwise · changelog',
					lines: ['4.8.0 · 3 days ago', 'Faster linting on large files', 'New: workspace sync for the cloud cache', 'Minor telemetry changes', '4.7.2 · 5 months ago', 'Bug fixes'],
					mark: [2, 3]
				}
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'sam',
			label: 'Sam Lin',
			lines: [
				'Lintwise has been on every laptop here for years. It updates itself, like everything else in the editor.',
				"Nobody reads a linter's changelog. I didn't. But look who publishes it now."
			],
			clue: {
				id: 'publisher',
				title: 'Marketplace page: Lintwise',
				gist: 'Lintwise moved to an unverified publisher four days ago.',
				doc: {
					type: 'log',
					source: 'Extension marketplace · Lintwise',
					head: ['', 'Before', 'Now'],
					rows: [
						['Publisher', 'lintwise-labs', 'lintwise-dev'],
						['Verified publisher', 'Yes', 'No'],
						['Owner change', '', '4 days ago'],
						['Source repo link', 'Listed', 'Removed']
					],
					mark: [0, 1, 3]
				}
			}
		},
		{
			floor: '2',
			spot: 'npc',
			npc: 'devi',
			label: 'Devi Rao',
			lines: [
				"My laptop fan hasn't stopped since Tuesday. I thought it was the new build tooling.",
				'Then I saw the editor asked for new permissions after the update. Here is what it has now.'
			],
			clue: {
				id: 'permissions',
				title: 'Lintwise permissions',
				gist: 'The update can read the whole workspace, the terminal and the network.',
				doc: {
					type: 'log',
					source: 'Editor · extension details',
					head: ['Permission', '4.7.2', '4.8.0'],
					rows: [
						['Read files', 'Open file only', 'Whole workspace'],
						['Network', 'None', 'Any address'],
						['Terminal output', 'No', 'Yes'],
						['Runs on startup', 'No', 'Yes']
					],
					mark: [0, 1, 2]
				}
			}
		},
		{
			floor: '2',
			spot: 'tv',
			label: 'Team chat',
			clue: {
				id: 'reload-prompt',
				title: 'Team chat, Tuesday',
				gist: 'The update asked everyone to reload for "new features", and people clicked Allow.',
				bonus: true,
				doc: {
					type: 'chat',
					channel: '#web-team',
					msgs: [
						{ who: 'Sam', t: 'Tue 10:02', text: 'Lintwise wants a reload for "new features"' },
						{ who: 'Lee', t: 'Tue 10:03', text: "clicked allow, it's lintwise" },
						{ who: 'Sam', t: 'Tue 10:04', text: 'same, back to the bug' }
					]
				}
			}
		},
		{
			floor: '2',
			spot: 'whiteboard',
			label: 'Whiteboard',
			clue: {
				id: 'bundler-plan',
				title: 'Whiteboard: bundler switch',
				gist: 'Tuesday was also the day Engineering switched bundlers, with a warning about loud fans.',
				dead: true,
				ruledOut: 'The bundler switch made first builds slower for a day, but it calls no outside address and settled on Wednesday.',
				doc: { type: 'doc', title: 'Whiteboard · Floor 2', lines: ['TUE: new bundler goes live', 'First build will be slow, fans will spin', 'Clear your cache if it hangs', 'Ask Sam if stuck'], mark: [0, 1] }
			}
		},
		{
			floor: '2',
			spot: 'bin',
			label: 'Recycling bin',
			clue: {
				id: 'themekit-notes',
				title: 'Printout: ThemeKit update',
				gist: 'Another editor extension, ThemeKit, also updated itself this week.',
				dead: true,
				ruledOut: "ThemeKit's update only adds icons, its verified publisher hasn't changed, and it asks for no new permissions.",
				doc: { type: 'doc', title: 'ThemeKit 2.1 · release notes', lines: ['Publisher: themekit (verified)', 'New: 40 file icons', 'Fixed: contrast in light mode', 'Permissions: unchanged'], mark: [0] }
			}
		},
		{
			floor: '4',
			spot: 'dns',
			label: 'DNS log console',
			clue: {
				id: 'egress-log',
				title: 'DNS lookups since Tuesday',
				gist: 'Fourteen Floor 2 laptops call sync.lintwise-cache.example every few minutes.',
				tool: 'log-lens',
				doc: {
					type: 'log',
					source: 'DNS resolver · since Tue',
					head: ['Since', 'Machine', 'Address', 'Calls'],
					rows: [
						['Tue 10:04', 'HAL-0412 (Sam)', 'sync.lintwise-cache.example', '1,204'],
						['Tue 10:05', 'HAL-0388 (Devi)', 'sync.lintwise-cache.example', '1,187'],
						['Tue 10:09', 'HAL-0420', 'sync.lintwise-cache.example', '1,150'],
						['Tue 11:30', 'HAL-0431', 'sync.lintwise-cache.example', '980'],
						['…', '10 more laptops', 'sync.lintwise-cache.example', '…']
					],
					mark: [0, 1, 2, 3, 4]
				}
			}
		},
		{
			floor: '4',
			spot: 'npc',
			npc: 'theo',
			label: 'Theo Brandt',
			lines: [
				'Fourteen laptops, all on Floor 2, all calling the same new address since Tuesday morning.',
				'The traffic is steady and outbound. What it sends is whatever the extension can read.'
			],
			clue: {
				id: 'address-intel',
				title: 'Threat feed: lintwise-cache.example',
				gist: 'The sync address is six days old and not part of the Lintwise project.',
				doc: {
					type: 'doc',
					title: 'Threat feed lookup · lintwise-cache.example',
					lines: ['Registered: 6 days ago', 'Not linked from the Lintwise project site', 'Upload volume: about 40 MB per laptop a day', 'No history in any feed'],
					mark: [0, 1, 2]
				}
			}
		},
		{
			floor: '4',
			spot: 'feed',
			label: 'Threat feed',
			clue: {
				id: 'marketplace-spike',
				title: 'Alert: traffic spike on Floor 2',
				gist: 'At 09:58 Tuesday, Floor 2 laptops all downloaded something at once.',
				dead: true,
				ruledOut: 'That spike is the laptops fetching the 4.8.0 update itself from the extension marketplace, a known address; the calls that matter start after it.',
				doc: {
					type: 'log',
					source: 'Threat feed · Floor 2 · Tue',
					head: ['Time', 'Machines', 'Destination', 'Volume'],
					rows: [
						['09:58', '14', 'Extension marketplace', '+620%'],
						['10:01', '14', 'Extension marketplace', 'Normal']
					],
					mark: [0]
				}
			}
		},
		{
			floor: '1',
			spot: 'queue',
			label: 'Ticket queue',
			clue: {
				id: 'slow-tickets',
				title: 'Help desk queue, this week',
				gist: 'Since Tuesday, Floor 2 has logged a run of slow, hot laptop tickets.',
				doc: {
					type: 'log',
					source: 'Help desk queue · this week',
					head: ['Ticket', 'Floor', 'Summary', 'Opened'],
					rows: [
						['HD-2340', '2', 'Fan loud, editor slow', 'Tue 11:12'],
						['HD-2343', '2', 'Battery draining fast', 'Tue 14:30'],
						['HD-2347', '2', 'Editor freezes on save', 'Wed 09:05'],
						['HD-2351', '2', 'Laptop hot, network busy', 'Wed 16:40'],
						['HD-2352', '4', 'Password expiry question', 'Wed 17:01']
					],
					mark: [0, 1, 2, 3]
				}
			}
		},
		{
			floor: '1',
			spot: 'npc',
			npc: 'jordan',
			label: 'Jordan Okafor',
			lines: [
				"Eleven slow-laptop tickets in three days, all from Engineering. One at a time, they looked like normal tickets.",
				'Together they look like a pattern. I ran remote diagnostics on the worst one.'
			],
			clue: {
				id: 'process-list',
				title: 'Remote diagnostics: HAL-0388',
				gist: 'On a slow laptop, the Lintwise helper uses most of the CPU and network.',
				doc: {
					type: 'log',
					source: 'Remote diagnostics · HAL-0388',
					head: ['Process', 'CPU', 'Network'],
					rows: [
						['Editor helper: lintwise', '78%', '3.1 MB/min'],
						['Editor', '12%', '0.1 MB/min'],
						['Browser', '6%', '0.4 MB/min']
					],
					mark: [0]
				}
			}
		},
		{
			floor: '1',
			spot: 'sticky',
			label: 'Sticky note',
			clue: {
				id: 'settings-sync',
				title: 'Help desk note',
				gist: "Reinstalling the editor didn't help: settings sync brought Lintwise straight back.",
				bonus: true,
				doc: { type: 'note', text: "Reinstalled the editor on HAL-0388. Slow again in 10 min. Lintwise came back with settings sync?? — evening shift" }
			}
		},
		{
			floor: '1',
			spot: 'desk',
			label: 'Ticket on the empty desk',
			clue: {
				id: 'ticket-2338',
				title: 'Ticket HD-2338',
				gist: 'Another "laptop slow" ticket, opened just before the update.',
				dead: true,
				ruledOut: 'HD-2338 came from Procurement on Monday, a day before the update, and turned out to be a full disk.',
				doc: {
					type: 'ticket',
					id: 'HD-2338',
					title: 'Laptop very slow',
					fields: [
						['Requester', 'Floor 5, Procurement'],
						['Opened', 'Mon 3 · 16:20'],
						['Status', 'Resolved'],
						['Fix', 'Cleared 40 GB of old downloads']
					]
				}
			}
		}
	],
	links: [
		{ a: 'changelog', b: 'publisher', why: 'The update that added workspace sync shipped a day after the publisher changed hands.' },
		{ a: 'permissions', b: 'changelog', why: 'The new sync feature is why the update asks for the whole workspace and the network.' },
		{ a: 'permissions', b: 'egress-log', why: 'With network access granted, laptops started calling the sync address within minutes.' },
		{ a: 'egress-log', b: 'address-intel', why: 'The address the laptops call is six days old and not part of the Lintwise project.' },
		{ a: 'slow-tickets', b: 'egress-log', why: 'The slow-laptop tickets start the same Tuesday morning the calls do.' },
		{ a: 'process-list', b: 'slow-tickets', why: "The Lintwise helper is what's eating the CPU on the slow laptops." }
	],
	contain: {
		kind: 'sort',
		title: 'Extension Audit',
		prompt: 'Review the team\'s editor extensions. Keep the ones that check out, remove the ones that don\'t.',
		bins: ['Keep', 'Remove'],
		items: [
			{
				text: 'Lintwise 4.8.0',
				sub: 'lintwise-dev, unverified · workspace, network · changed hands 4 days ago',
				bin: 1,
				why: 'A new owner, new network access, and a sync address nobody can vouch for.'
			},
			{
				text: 'Tidy Format',
				sub: 'tidyformat, verified · open file only · bug fixes 2 weeks ago',
				bin: 0,
				why: 'Reads only the file it formats, from the same publisher it always had.'
			},
			{
				text: 'Harbor Night theme',
				sub: 'harborthemes, verified · no file access · new colors',
				bin: 0,
				why: 'A color theme that reads nothing and calls nothing.'
			},
			{
				text: 'SnippetBox Free',
				sub: 'snipbox-free, unverified · workspace, network · first published last week',
				bin: 1,
				why: 'Brand new, unverified, and asking for everything.'
			},
			{
				text: 'Git Glance',
				sub: 'gitglance, verified · workspace read · same owner for 6 years',
				bin: 0,
				why: 'It needs to read the repo to do its job, and its owner and history are steady.'
			},
			{
				text: 'Lintwise Pro Unlocker',
				sub: 'lw-unlock, unverified · terminal, network · 9 days old',
				bin: 1,
				why: 'Borrows a trusted name, has no history, and wants the terminal.'
			},
			{
				text: 'Markdown Preview Plus',
				sub: 'mdtools, verified · open file only · no updates in a year',
				bin: 0,
				why: "Quiet isn't bad. It reads only the file you preview."
			},
			{
				text: 'AI Commit Helper',
				sub: 'commitly-ai, unverified · all files, terminal, network',
				bin: 1,
				why: "Every diff leaves the laptop for a server nobody here has looked at."
			}
		]
	},
	debrief: {
		happened: [
			{
				text: 'Lintwise changed hands, and its next update quietly added a workspace sync to a new address. Every laptop that auto-updated sent files there, and slowed down doing it.',
				good: true,
				why: 'Right. A trusted extension changed under the team through an ordinary update.'
			},
			{
				text: 'Developers installed a malicious extension.',
				good: false,
				why: 'They installed a trusted one years ago. It changed under them through an automatic update.'
			},
			{
				text: 'The slow laptops were an unrelated hardware problem.',
				good: false,
				why: 'The tickets, the CPU and the outbound calls all start the same Tuesday morning.'
			}
		],
		inform: {
			who: ['sam', 'jordan', 'theo'],
			why: 'Engineering removes it from every editor, the help desk pushes the removal and closes the tickets, and Security works out what was sent.'
		},
		changes: [
			{
				text: 'Editors install from an approved extension list, and a change of publisher pauses updates until someone reviews it.',
				good: true,
				why: 'The extensions people rely on keep working. Only the ones that changed hands wait.'
			},
			{
				text: 'Turn off all editor extensions.',
				good: false,
				why: "Developers depend on them every day. They'd find a way around a ban by lunchtime."
			},
			{
				text: 'Ask developers to read every changelog.',
				good: false,
				why: "Nobody reads every changelog, and they shouldn't have to. The check belongs in the update path."
			}
		]
	},
	review: {
		summary:
			'Lintwise moved from lintwise-labs to an unverified publisher, lintwise-dev. Its next update added a workspace sync that read whole projects and sent them to a six-day-old address from fourteen laptops on Floor 2. The extension is removed across the team, the address blocked and an approved extension list set for editors.',
		well: ["Jordan's queue showed the pattern once the tickets were read together.", 'Log Lens tied every slow laptop to the same new address in minutes.'],
		change: [
			'Editors install from an approved extension list.',
			'A change of publisher pauses updates until someone reviews it.',
			'Settings sync is cleaned so the extension does not come back.'
		],
		takeaway: "The developer's editor and its extensions are part of the supply chain, just like any package."
	},
	unlocks: [
		{ kind: 'floor', floors: ['B1'], label: 'Basement B1 access' },
		{ kind: 'guide', card: 'editor' }
	],
	guide: 'editor',
	bonusCard: {
		id: 'extension-sync',
		title: 'Settings sync brings it back',
		body: 'Editors can sync extensions across every machine a developer signs in to. Removing a bad extension means removing it from the synced list and the allowed list, or it returns on the next sign-in.',
		lookup: 'Editor settings sync and extension allowlists.'
	}
};
