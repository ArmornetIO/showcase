import type { Mission } from '../types.js';

export const M01: Mission = {
	n: 1,
	id: 'reset-request',
	title: 'Reset Request',
	problem: 'Stolen credential, help desk social engineering',
	floors: ['G', '1', '4'],
	brief: {
		what: "On Thursday evening the help desk reset Sam Lin's MFA after an urgent phone call. At 2:14 the next morning, Sam's account signed in to the code repository from a device nobody had seen before.",
		objective: 'Work out how the account was taken, close the session and hand Security a timeline.',
		lines: [
			"Welcome to the Supply Chain Response Team. Your first case is a small one, which is the best kind.",
			"Sam Lin's account signed in to the code repository overnight from a new device. Sam is on vacation this week.",
			'Start on the Help Desk. Jordan has the ticket from Thursday night. Nobody here is in trouble: we want the timeline, not a name.'
		]
	},
	hotspots: [
		{
			floor: 'G',
			spot: 'screen',
			label: 'Team calendar',
			clue: {
				id: 'calendar',
				title: "Sam's calendar",
				gist: 'Sam is out of office all week, in Lisbon.',
				doc: {
					type: 'calendar',
					owner: 'Sam Lin · Engineering',
					entries: [
						{ when: 'Mon 3 – Fri 7', what: 'Out of office · Lisbon (no laptop)' },
						{ when: 'Thu 6 · 17:30', what: 'Flight home lands Sat' },
						{ when: 'Mon 10 · 09:30', what: 'Back: sprint planning' }
					],
					mark: [0]
				}
			}
		},
		{
			floor: 'G',
			spot: 'npc',
			npc: 'morgan',
			label: 'Morgan Reyes',
			lines: [
				'The Briefing Room calendar shows the whole company. Worth checking who was where.',
				'When you have enough to connect, the Evidence Board is in your Case File.'
			]
		},
		{
			floor: 'G',
			spot: 'visitors',
			label: 'Visitor log',
			clue: {
				id: 'courier-log',
				title: 'Visitor log, Thursday',
				gist: 'A courier signed in at 17:46 Thursday asking for Sam Lin, two minutes before the call.',
				dead: true,
				ruledOut: "It was a scheduled delivery of Sam's monitor arm, signed for at the front desk; the courier never asked about accounts and left at 17:47.",
				doc: {
					type: 'log',
					source: 'Front desk visitor log · Thu 6',
					head: ['In', 'Name', 'Here for', 'Out'],
					rows: [
						['15:20', 'Facilities contractor', 'HVAC check, B1', '16:05'],
						['17:46', 'Parcel courier', 'Delivery for Sam Lin', '17:47'],
						['17:58', 'Food delivery', 'Floor 3', '18:01']
					],
					mark: [1]
				}
			}
		},
		{
			floor: '1',
			spot: 'phone',
			label: 'Call recorder',
			clue: {
				id: 'call-log',
				title: 'Call log, Thursday',
				gist: '17:48 call from an outside number asking for an urgent MFA reset as Sam.',
				doc: {
					type: 'log',
					source: 'Help desk phone system · Thu 6',
					head: ['Time', 'From', 'Says they are', 'Request', 'Length'],
					rows: [
						['16:02', 'ext. 2210', 'Ana Ruiz', 'Printer on 3', '2:10'],
						['17:48', '+1 415 555 0193', 'Sam Lin', 'MFA reset, urgent', '4:36'],
						['18:05', 'ext. 2317', 'Lee Moss', 'VPN slow', '3:02']
					],
					mark: [1]
				}
			}
		},
		{
			floor: '1',
			spot: 'directory',
			label: 'Staff directory',
			clue: {
				id: 'directory',
				title: 'Directory entry: Sam Lin',
				gist: "Sam's number on file ends 0117, not 0193.",
				doc: {
					type: 'doc',
					title: 'Staff directory · Sam Lin',
					lines: ['Senior developer, Engineering (Floor 2)', 'Employee ID: E-20417', 'Mobile on file: +1 415 555 0117', 'Manager: Rosa Delgado (acting)'],
					mark: [2]
				}
			}
		},
		{
			floor: '1',
			spot: 'npc',
			npc: 'jordan',
			label: 'Jordan Okafor',
			lines: [
				"Thursday's reset was by the book. Name and employee ID, both correct. That's what our script asks for.",
				"The caller had a demo in ten minutes and sounded stressed. We don't call back unless something feels off, and it didn't.",
				"Here's the ticket. If the script has a hole in it, I'd rather know today."
			],
			clue: {
				id: 'ticket',
				title: 'Ticket HD-2291',
				gist: 'Reset approved on name and employee ID. No callback.',
				doc: {
					type: 'ticket',
					id: 'HD-2291',
					title: 'Urgent: MFA reset, lost phone',
					fields: [
						['Requester', 'Sam Lin (by phone)'],
						['Verified with', 'Name, employee ID'],
						['Callback', 'Skipped: caller in a meeting'],
						['Resolution', 'MFA reset, temporary code read out'],
						['Closed', 'Thu 6 · 17:53']
					],
					body: 'Script v3: 1. Ask name and employee ID. 2. Reset MFA. 3. Read the temporary code to the caller.'
				}
			}
		},
		{
			floor: '1',
			spot: 'sticky',
			label: 'Sticky note',
			clue: {
				id: 'recon',
				title: 'Evening shift note',
				gist: 'The caller asked which reset tool the help desk uses.',
				bonus: true,
				doc: { type: 'note', text: 'Thurs caller (Sam?) asked which reset tool we use + if we still read codes out. Odd q? — evening shift' }
			}
		},
		{
			floor: '1',
			spot: 'bin',
			label: 'Recycling bin',
			clue: {
				id: 'vpn-printout',
				title: 'VPN error printout',
				gist: 'A VPN error printed Thursday evening, minutes after the reset call.',
				dead: true,
				ruledOut: "It's Lee Moss's 18:05 ticket about a slow VPN, nothing to do with Sam's account.",
				doc: { type: 'doc', title: 'VPN client · error 809', lines: ['User: l.moss', 'Thu 6 · 18:03', 'Connection timed out. Retrying…'] }
			}
		},
		{
			floor: '4',
			spot: 'monitor',
			label: "Theo's monitor",
			clue: {
				id: 'repo-log',
				title: 'Repository sign-ins',
				gist: 'New device signs in as Sam at 02:14 and clones three repositories.',
				doc: {
					type: 'log',
					source: 'Code repository audit log · s.lin',
					head: ['Time', 'Device', 'Location', 'Action'],
					rows: [
						['Wed 5 · 09:12', 'Laptop HAL-0412', 'Office', 'Sign in'],
						['Fri 7 · 02:14', 'Unknown browser', 'Unrecognized network', 'Sign in (new MFA)'],
						['Fri 7 · 02:19', 'Unknown browser', 'Unrecognized network', 'Clone: payments-api, web, infra'],
						['Fri 7 · 02:31', 'Unknown browser', 'Unrecognized network', 'Create access token']
					],
					mark: [1, 2, 3]
				}
			}
		},
		{
			floor: '4',
			spot: 'npc',
			npc: 'theo',
			label: 'Theo Brandt',
			lines: [
				"As far as the repository is concerned, this was Sam. Right password, fresh MFA. That's what makes it hard.",
				'The new-device alert fired at 02:15. What worries me is the token it created. That outlives a password change.'
			],
			clue: {
				id: 'token',
				title: 'Access token, still active',
				gist: 'A token made at 02:31 can still read and write code.',
				doc: {
					type: 'doc',
					title: 'Access token · created Fri 7 · 02:31',
					lines: ['Owner: s.lin', 'Scopes: repo read, repo write', 'Expires: never', 'Last used: 6 minutes ago'],
					mark: [2, 3]
				}
			}
		},
		{
			floor: '4',
			spot: 'feed',
			label: 'Threat feed',
			clue: {
				id: 'spray-alert',
				title: 'Alert: password spray',
				gist: 'Overnight Thursday, someone tried passwords against forty code repository accounts.',
				dead: true,
				ruledOut: "The spray failed on every account it tried and Sam's wasn't on its list; the 02:14 sign-in came through a real MFA reset.",
				doc: {
					type: 'log',
					source: 'Threat feed · code repository · Fri 7',
					head: ['Time', 'Accounts tried', 'Succeeded', 'Source'],
					rows: [
						['00:40', '40', '0', 'Known scanning network'],
						['01:15', '40', '0', 'Known scanning network'],
						['01:50', 'Blocked', '0', 'Rate limit reached']
					],
					mark: [0]
				}
			}
		},
		{
			floor: '4',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'enroll-report',
				title: 'MFA enrollment report',
				gist: 'Three MFA resets this week, including one for an "S. Li" on Wednesday.',
				dead: true,
				ruledOut: 'That reset was Sasha Li in Finance, verified in person at the front desk on Wednesday, not Sam Lin.',
				doc: {
					type: 'log',
					source: 'Identity · MFA resets this week',
					head: ['Day', 'User', 'Verified by', 'Channel'],
					rows: [
						['Mon 3', 'a.ruiz', 'Badge, in person', 'Front desk'],
						['Wed 5', 's.li', 'Badge, in person', 'Front desk'],
						['Thu 6', 's.lin', 'Name, employee ID', 'Phone']
					],
					mark: [1]
				}
			}
		}
	],
	links: [
		{ a: 'call-log', b: 'directory', why: "The caller's number isn't the one on file for Sam." },
		{ a: 'call-log', b: 'calendar', why: 'Sam was on vacation when "Sam" called the help desk.' },
		{ a: 'ticket', b: 'call-log', why: 'The reset was approved on a name and an employee ID, with no callback.' },
		{ a: 'ticket', b: 'repo-log', why: 'Eight hours after the reset, a new device signed in as Sam.' },
		{ a: 'repo-log', b: 'token', why: 'The new session made a token that survives a password change.' }
	],
	contain: {
		kind: 'steps',
		title: 'Verify the Caller',
		prompt: 'Replay the call. Pick every step the help desk should have taken before resetting MFA.',
		transcript: [
			{ who: 'Caller', line: "Hi, it's Sam Lin in Engineering. I dropped my phone in a taxi and I'm presenting to a customer in ten minutes." },
			{ who: 'Help desk', line: 'Sorry to hear that. Can I get your employee ID?' },
			{ who: 'Caller', line: 'Sure. E-20417.' },
			{ who: 'Help desk', line: "Thanks, Sam. I'll reset your MFA and read you a temporary code." },
			{ who: 'Caller', line: "You're a lifesaver. Which tool do you use for that, by the way?" }
		],
		items: [
			{ text: 'Call back on the number in the staff directory', good: true, why: 'A callback to the number on file reaches the real Sam, wherever the caller is.' },
			{ text: "Check Sam's calendar or HR status", good: true, why: 'An out-of-office week is a reason to slow down.' },
			{ text: "Confirm with Sam's manager before resetting", good: true, why: 'A second person who knows Sam turns a story into a check.' },
			{ text: 'Send new MFA enrollment to a verified device', good: true, why: 'A code read out over the phone goes to whoever is on the phone.' },
			{ text: 'Ask for the employee ID again, slowly', good: false, why: 'Employee IDs are on badges and email footers. Knowing one proves little.' },
			{ text: 'Hurry, because a customer demo is waiting', good: false, why: 'Urgency is the pretext. A few extra minutes is the job.' },
			{ text: 'Refuse every phone reset, for everyone', good: false, why: 'People really do lose phones. A good process keeps the honest path quick.' }
		]
	},
	debrief: {
		happened: [
			{
				text: 'Someone posing as Sam talked the help desk into an MFA reset, then signed in to the code repository as Sam.',
				good: true,
				why: 'Right. A legitimate reset handed over a legitimate session.'
			},
			{ text: "Sam's password was weak and someone guessed it.", good: false, why: 'Nothing points to a guessed password. The reset was the way in.' },
			{
				text: 'The help desk agent was careless.',
				good: false,
				why: 'They followed the script as written. The script had the gap, and that is what we fix.'
			}
		],
		inform: { who: ['theo', 'jordan', 'sam'], why: 'Security owns the session and the token, the help desk owns the script, and Sam needs to know their account was used.' },
		changes: [
			{
				text: 'Phone resets need a callback to the number on file, and new MFA goes to a verified device.',
				good: true,
				why: "It closes the gap without slowing down anyone who really lost a phone."
			},
			{ text: 'Stop doing MFA resets over the phone.', good: false, why: 'People lose phones every week. A ban sends them around the process instead.' },
			{ text: 'Remind the help desk to be more careful.', good: false, why: "A reminder doesn't change what happens at six in the evening under pressure. A step in the script does." }
		]
	},
	review: {
		summary:
			"A caller posing as Sam Lin got an MFA reset on Thursday evening. Overnight a new device signed in as Sam, cloned three repositories and created an access token. The session is ended, the token revoked and Sam's access reset through the proper process.",
		well: ['The help desk kept a recording and a ticket, so the timeline took minutes to rebuild.', "Theo's new-device alert fired within a minute of the sign-in."],
		change: ['Phone resets now need a callback to the number on file.', 'New MFA enrollment goes to a verified device, never read out.', 'Tokens created right after a reset are reviewed.'],
		takeaway: 'A stolen credential grants legitimate access. The help desk is the first link in the chain.'
	},
	unlocks: [
		{ kind: 'badge', badge: 'engineering' },
		{ kind: 'guide', card: 'identity' }
	],
	guide: 'identity',
	bonusCard: {
		id: 'pretext',
		title: 'Pretexting',
		body: 'A pretext is the story that makes an odd request feel normal: a lost phone, a demo in ten minutes, a boss waiting. Questions about which tools a team uses are often groundwork for the next call.',
		lookup: 'Pretexting in social engineering.'
	}
};
