import type { Mission } from '../types.js';

export const M04: Mission = {
	n: 4,
	id: 'signed-sealed-delivered',
	title: 'Signed, Sealed, Delivered?',
	problem: 'Tampered build environment',
	floors: ['3', 'B1', '4'],
	brief: {
		what: "Tuesday night's payments-api release, v2.14.0, is running in production. The bundle on the server doesn't match the digest the pipeline recorded when it built it.",
		objective: 'Find where the release changed between the build and the server, and make sure what ships is what was built.',
		lines: [
			'The source is fine. Sam checked the commit twice. Somewhere between build and deploy, the bundle changed.',
			'Start on Platform with Rosa. Then Gus can show you what the server is actually running in the basement.',
			"Shortcuts usually had a good reason when someone took them. Find the reason, then find the gap."
		]
	},
	hotspots: [
		{
			floor: '3',
			spot: 'pipeline',
			label: 'Pipeline screen',
			clue: {
				id: 'pipeline-run',
				title: 'Pipeline run #4182',
				gist: 'The pipeline built v2.14.0 on runner-07 and recorded digest 7f3e…91.',
				doc: {
					type: 'log',
					source: 'CI · payments-api · run #4182',
					head: ['Step', 'Runner', 'Result'],
					rows: [
						['Checkout a1c9e2f', 'runner-07', 'ok'],
						['Install deps', 'runner-07', 'ok · cache hit'],
						['Build bundle', 'runner-07', 'ok'],
						['Record digest', 'runner-07', 'sha256:7f3e…91'],
						['Publish v2.14.0', 'runner-07', 'ok · unsigned']
					],
					mark: [3, 4]
				}
			}
		},
		{
			floor: '3',
			spot: 'runners',
			label: 'Build runners',
			clue: {
				id: 'runner-jobs',
				title: 'runner-07 job history',
				gist: 'runner-07 builds for several projects and keeps its workspace between jobs.',
				doc: {
					type: 'log',
					source: 'runner-07 · self-hosted · job history',
					head: ['Job', 'Project', 'Started', 'Workspace'],
					rows: [
						['#4176', 'web', 'Mon 22:40', 'kept'],
						['#4179', 'infra-sandbox', 'Tue 01:05', 'kept'],
						['#4181', 'web', 'Tue 01:30', 'kept'],
						['#4182', 'payments-api', 'Tue 02:10', 'kept']
					],
					mark: [1, 3]
				}
			}
		},
		{
			floor: '3',
			spot: 'npc',
			npc: 'rosa',
			label: 'Rosa Delgado',
			lines: [
				"runner-07 is one of our self-hosted runners. Every team's jobs land on it.",
				'In the Q2 speed-up we stopped wiping the workspace between jobs. Builds got four minutes faster.',
				"Here's what was sitting in it before Tuesday's build. That hook isn't ours."
			],
			clue: {
				id: 'leftovers',
				title: 'Workspace before job #4182',
				gist: "An earlier job's post-build hook was still in runner-07's shared cache.",
				doc: {
					type: 'doc',
					title: 'runner-07 · workspace listing',
					lines: [
						'_work/cache/hooks/post-build.sh   (job #4179)',
						'_work/cache/node_modules/.bin/   (job #4181)',
						'_work/payments-api/   (job #4182)',
						'post-build.sh: appends metrics.js to every bundle'
					],
					mark: [0, 3]
				}
			}
		},
		{
			floor: '3',
			spot: 'signing',
			label: 'Signing station',
			clue: {
				id: 'no-signature',
				title: 'payments-api releases',
				gist: 'v2.14.0 has no signature. Signing has been optional since Q2.',
				doc: {
					type: 'doc',
					title: 'Releases · payments-api',
					lines: ['v2.12.0 · signed', 'v2.13.0 · signed', 'v2.14.0 · no signature', 'Signing step: optional since Q2 speed-up'],
					mark: [2, 3]
				}
			}
		},
		{
			floor: '3',
			spot: 'whiteboard',
			label: 'Whiteboard',
			clue: {
				id: 'speedup',
				title: 'Q2 speed-up plan',
				gist: 'The speed-up kept workspaces, made signing optional and shared runners across teams.',
				bonus: true,
				doc: {
					type: 'note',
					text: 'Q2 BUILD SPEED-UP\n✓ keep workspaces between jobs (−4 min)\n✓ signing → optional step\n✓ one runner pool for all teams'
				}
			}
		},
		{
			floor: '3',
			spot: 'printer',
			label: 'Printer',
			clue: {
				id: 'failed-build',
				title: 'Failed build on runner-07',
				gist: 'A build on runner-07 failed at 01:50 Tuesday, twenty minutes before the release build.',
				dead: true,
				ruledOut: 'Run #4180 failed its tests and published nothing; the bundle that reached production came from run #4182.',
				doc: {
					type: 'log',
					source: 'CI · infra-sandbox · run #4180',
					head: ['Step', 'Runner', 'Result'],
					rows: [
						['Checkout 9be04d1', 'runner-07', 'ok'],
						['Install deps', 'runner-07', 'ok'],
						['Run tests', 'runner-07', 'failed · 3 of 212'],
						['Publish', 'runner-07', 'skipped']
					],
					mark: [2]
				}
			}
		},
		{
			floor: '3',
			spot: 'bin',
			label: 'Recycling bin',
			clue: {
				id: 'key-expiry',
				title: 'Signing key notice',
				gist: 'An automated email warns that the release signing key is about to expire.',
				dead: true,
				ruledOut: "The key is valid until next month; v2.14.0 went out unsigned because signing was optional, not because the key failed.",
				doc: {
					type: 'email',
					from: 'keys@halyardsystems.example',
					to: 'platform@halyardsystems.example',
					subject: 'Release signing key expires in 30 days',
					date: 'Mon 3 · 08:00',
					body: 'The key "release-2025" expires on Dec 3.\nRotate it before then to keep signed releases working.'
				}
			}
		},
		{
			floor: 'B1',
			spot: 'console',
			label: 'Server console',
			clue: {
				id: 'server-log',
				title: 'prod-app-03 service log',
				gist: 'Production is running digest c04d…be, not 7f3e…91.',
				doc: {
					type: 'log',
					source: 'prod-app-03 · service log · Tue',
					head: ['Time', 'Event'],
					rows: [
						['03:10', 'Deploy payments-api v2.14.0'],
						['03:10', 'Bundle digest sha256:c04d…be'],
						['03:11', 'Health check ok'],
						['03:13', 'Loaded metrics.js']
					],
					mark: [1, 3]
				}
			}
		},
		{
			floor: 'B1',
			spot: 'npc',
			npc: 'gus',
			label: 'Gus Moreno',
			lines: [
				"prod-app-03 is running a bundle with a digest I don't recognize. Health checks are all green, which is the strange part.",
				"Our deploy script copies the bundle straight from the runner's output folder. It's been that way since the registry migration."
			],
			clue: {
				id: 'deploy-record',
				title: 'deploy.sh · payments-api',
				gist: "Deploys copy the bundle from the runner's output folder and check no signature.",
				doc: {
					type: 'doc',
					title: 'deploy.sh · payments-api',
					lines: [
						'Source: runner-07:/_work/out/payments-api.tgz',
						'Registry pull: disabled since migration',
						'Signature check: none',
						'Go-ahead: pipeline status is green'
					],
					mark: [0, 2]
				}
			}
		},
		{
			floor: 'B1',
			spot: 'sticky',
			label: 'Sticky note',
			clue: {
				id: 'disk',
				title: 'Note on the rack',
				gist: "runner-07's cache hasn't been cleared since June.",
				bonus: true,
				doc: { type: 'note', text: 'runner-07 disk at 91%. Cache never cleared since June? Ask Rosa. — G' }
			}
		},
		{
			floor: 'B1',
			spot: 'log',
			label: 'Maintenance log',
			clue: {
				id: 'reboot',
				title: 'prod-app-03 reboot',
				gist: 'prod-app-03 was rebooted at 02:58 Tuesday, twelve minutes before the deploy.',
				dead: true,
				ruledOut: 'The reboot was the scheduled monthly patch window, and the server came back running the same bundle it had before.',
				doc: {
					type: 'log',
					source: 'Maintenance log · B1',
					head: ['Time', 'Host', 'Work'],
					rows: [
						['Tue 02:40', 'prod-app-01', 'Kernel patch · reboot'],
						['Tue 02:58', 'prod-app-03', 'Kernel patch · reboot'],
						['Tue 03:04', 'prod-app-03', 'Back in pool · checks ok']
					],
					mark: [1]
				}
			}
		},
		{
			floor: '4',
			spot: 'npc',
			npc: 'theo',
			label: 'Theo Brandt',
			lines: [
				'Three minutes after the deploy, prod-app-03 started looking up a domain nobody here owns.',
				'Put the Log Lens on this. The lookups come every five minutes, like a check-in.'
			],
			clue: {
				id: 'dns-lookups',
				title: 'DNS lookups from prod-app-03',
				gist: 'From 03:13, prod-app-03 looks up an unknown domain every five minutes.',
				tool: 'log-lens',
				doc: {
					type: 'log',
					source: 'DNS resolver · prod-app-03',
					head: ['Time', 'Query', 'Answer'],
					rows: [
						['03:12', 'db.payments.internal', '10.4.2.8'],
						['03:13', 'cdn-metrics-sync.example', '203.0.113.40'],
						['03:18', 'cdn-metrics-sync.example', '203.0.113.40'],
						['03:23', 'cdn-metrics-sync.example', '203.0.113.40']
					],
					mark: [1, 2, 3]
				}
			}
		},
		{
			floor: '4',
			spot: 'feed',
			label: 'Threat feed',
			clue: {
				id: 'runner-advisory',
				title: 'Advisory: CI runner software',
				gist: 'A new advisory says self-hosted CI runners can be taken over through a crafted job.',
				dead: true,
				ruledOut: 'The advisory covers runner version 2.3 and older, and Halyard upgraded every runner past it in August.',
				doc: {
					type: 'doc',
					title: 'Threat feed · self-hosted runner advisory',
					lines: [
						'Affected: runner agent 2.3 and older',
						'A crafted job can run commands on the host',
						'Fixed in: 2.4.0',
						'Halyard runners: 2.6.1 (upgraded Aug 12)'
					],
					mark: [0, 1]
				}
			}
		}
	],
	links: [
		{ a: 'pipeline-run', b: 'server-log', why: 'Production runs a different digest from the one the pipeline built.' },
		{ a: 'runner-jobs', b: 'leftovers', why: "runner-07 builds for several projects and kept an earlier job's files." },
		{ a: 'leftovers', b: 'pipeline-run', why: 'v2.14.0 was built on runner-07, where the leftover hook rewrote the bundle after its digest was recorded.' },
		{ a: 'no-signature', b: 'deploy-record', why: 'Nothing was signed, and the deploy never checked for a signature.' },
		{ a: 'deploy-record', b: 'runner-jobs', why: "The deploy copied the bundle straight from runner-07's output folder." },
		{ a: 'server-log', b: 'dns-lookups', why: 'Right after the deploy, production started looking up an unknown domain.' }
	],
	contain: {
		kind: 'order',
		title: 'Pipeline Patch',
		prompt: 'Put the release steps back in a safe order, from a fresh machine to production.',
		steps: [
			{ text: 'Start on a clean runner', why: 'A runner made for one job carries nothing in from the last one.' },
			{ text: 'Build from the tagged commit', why: 'The source you reviewed is the source that gets built.' },
			{ text: 'Sign the artifact', why: 'The signature records exactly what this build produced.' },
			{ text: 'Verify the signature', why: 'Anything changed after the build fails the check.' },
			{ text: 'Deploy the verified artifact', why: 'Production only runs what was proven to be the build.' }
		]
	},
	debrief: {
		happened: [
			{
				text: "The release was built on a shared runner that kept an earlier job's files. A leftover hook changed the bundle after the build, and with no signature and no check, it was deployed.",
				good: true,
				why: 'Right. The code was fine. The place it was built was not.'
			},
			{ text: 'Someone pushed malicious code to payments-api.', good: false, why: 'The commit matches what was reviewed. The source was fine; the build environment changed the output.' },
			{ text: 'The production server was broken into directly.', good: false, why: 'The server ran exactly what it was handed. The change happened before it got there.' }
		],
		inform: {
			who: ['rosa', 'gus', 'theo'],
			why: 'Platform owns the runners and signing, Infrastructure owns the deploy and the server, and Security owns the unknown domain.'
		},
		changes: [
			{
				text: 'Build on a clean runner for every job, sign every release and verify the signature before deploy.',
				good: true,
				why: 'It proves what shipped is what was built, and a per-project cache keeps builds quick.'
			},
			{ text: 'Freeze releases until every build is reviewed by hand.', good: false, why: 'It stops every team, and a person reading a bundle would not have spotted an appended file either.' },
			{ text: 'Wipe runner-07 and carry on.', good: false, why: 'That fixes one machine. The next shared runner keeps leftovers the same way.' }
		]
	},
	review: {
		summary:
			"payments-api v2.14.0 was built on runner-07, a shared self-hosted runner that kept files between jobs. A post-build hook left by an earlier job appended a script to the bundle after its digest was recorded. Signing was optional and the deploy didn't check, so the changed bundle reached production. It has been rebuilt from a clean runner, signed and verified.",
		well: ['The pipeline recorded a digest, so the mismatch could be proven.', 'Gus and Theo matched the deploy time to the first unknown lookup within the hour.'],
		change: ['Every job runs on a fresh runner; caches are per project.', 'Signing is a required step again.', 'Deploy verifies the signature and pulls from the registry, not the runner.'],
		takeaway: 'Where and how code is built is part of the supply chain, not just which packages it uses.'
	},
	unlocks: [
		{ kind: 'tool', tool: 'signature-checker' },
		{ kind: 'badge', badge: 'security' },
		{ kind: 'guide', card: 'where-built' }
	],
	guide: 'where-built',
	bonusCard: {
		id: 'ephemeral-runners',
		title: 'Single-use runners',
		body: "A runner created for one job and thrown away after it can't carry anything into the next build. Long-lived shared runners are quicker to set up, but they remember everything they have ever run.",
		lookup: 'Ephemeral self-hosted CI runners.'
	}
};
