// ── Quickstart scene — "install, approve, turn on npm, watch a block" ──────
// The pinned replay for the Quickstart (docs/how-to/quickstart/quickstart.md),
// played with captions off: the split layout's steps already say each beat, so
// the four beats line up with the four steps and the stage carries no text of
// its own beyond the terminals and cards being shown.
//
// The relay runs ON the machine, so the npm edge leaves the laptop for the
// registry directly — it never routes through armornet. armornet's link is the
// session and the pushed config, nothing else.
//
// Terminal frames are what the installer prints (cmd/internal/installer/setup.go,
// protect.go) and what the relay answers a block with
// (relay/internal/ecosystems/proxy.go). If either changes, change them here.

import type { Scene } from './types.js';

const INSTALL = `$ curl -fsSL https://armornet.io/install | sh
Installed ~/.local/bin/armornet

Enrolling your-laptop with https://armornet.io
Opened the console in your browser; approve code K7QF-2MXD there.`;

const RUNNING = `Approved as agent:7869bbbb:3f1c…
Wrote ~/.armornet/agent.yaml
Agent running, launchd
Add capabilities in the console   (q when done)`;

const NPM_ON = `npm now installs through the relay on 0.0.0.0:4873
(previous setting saved in clients.prior.json)`;

const BLOCKED = `$ npm install left-pad
npm error code E403
npm error 403 Forbidden - GET http://0.0.0.0:4873/left-pad
armornet: blocked by policy: quickstart test`;

export const QUICKSTART_SCENE: Scene = {
	id: 'quickstart',
	label: 'Quickstart: install, turn on npm, watch a block',
	runMs: 22000,
	layout: 'radial',
	hub: { x: 760, y: 220, r: 40 },

	// Captions are authoring labels here; the doc embeds this with captions off.
	beats: [
		{ id: 'b1', at: 0, caption: 'Sign in.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b2', at: 4000, caption: 'Install the agent.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b3', at: 10000, caption: 'Turn on npm.', spin: false, camera: { kind: 'fit' } },
		{ id: 'b4', at: 15000, caption: 'Watch it work.', spin: false, camera: { kind: 'fit' } },
	],

	objects: [
		{
			id: 'machine',
			name: 'your laptop',
			kind: 'mesh.node',
			place: { mode: 'pinned', x: 280, y: 220 },
			tags: ['device'],
			node: { type: 'agent', state: 'offline', label: 'your laptop', r: 34, flow: 0, opacity: 1 },
		},
		{
			id: 'registry',
			name: 'npm registry',
			kind: 'mesh.node',
			place: { mode: 'pinned', x: 280, y: -40 },
			tags: ['registry'],
			node: { type: 'external', state: 'healthy', label: 'npm registry', r: 26, flow: 0, opacity: 0 },
		},
		{
			id: 'e-session',
			name: 'laptop → armornet.io',
			kind: 'mesh.edge',
			place: { mode: 'solved' },
			tags: ['link'],
			edge: { from: 'machine', to: '__hub__', dataType: 'config', style: 'latent', sig: 0.2, active: false, label: 'session' },
		},
		{
			id: 'e-npm',
			name: 'laptop → npm registry',
			kind: 'mesh.edge',
			place: { mode: 'solved' },
			tags: ['link'],
			edge: { from: 'machine', to: 'registry', dataType: 'intercept', style: 'latent', sig: 0.2, active: false, label: 'npm relay' },
		},
		{
			id: 'signin-card',
			name: 'Browser: signed in',
			kind: 'component',
			place: { mode: 'fixed', x: 760, y: 460 },
			tags: ['stage'],
			// `type: 'hud'` or Card drops the title — see bridge-scene.ts.
			component: { componentId: 'Card', props: { type: 'hud', title: 'SIGNED IN', body: 'armornet.io · your org' }, w: 280, opacity: 1 },
		},
		{
			id: 'term-install',
			name: 'Terminal: install',
			kind: 'component',
			place: { mode: 'fixed', x: 300, y: 470 },
			tags: ['stage', 'terminal'],
			component: { componentId: 'TerminalBlock', props: { title: 'zsh', content: INSTALL }, w: 420, opacity: 0 },
		},
		{
			id: 'approve-card',
			name: 'Browser: approve',
			kind: 'component',
			place: { mode: 'fixed', x: 760, y: 460 },
			tags: ['stage'],
			component: { componentId: 'Card', props: { type: 'hud', title: 'APPROVE K7QF-2MXD', body: 'armornet.io · add your-laptop to your org' }, w: 280, opacity: 0 },
		},
		{
			id: 'term-running',
			name: 'Terminal: agent running',
			kind: 'component',
			place: { mode: 'fixed', x: 300, y: 470 },
			tags: ['stage', 'terminal'],
			component: { componentId: 'TerminalBlock', props: { title: 'zsh', content: RUNNING }, w: 420, opacity: 0 },
		},
		{
			id: 'mesh-card',
			name: 'Console: add npm relay',
			kind: 'component',
			place: { mode: 'fixed', x: 760, y: 460 },
			tags: ['stage'],
			component: { componentId: 'Card', props: { type: 'hud', title: 'MESH · YOUR-LAPTOP', body: '+ npm relay' }, w: 280, opacity: 0 },
		},
		{
			id: 'term-npm',
			name: 'Terminal: npm pointed',
			kind: 'component',
			place: { mode: 'fixed', x: 300, y: 470 },
			tags: ['stage', 'terminal'],
			component: { componentId: 'TerminalBlock', props: { title: 'zsh', content: NPM_ON }, w: 420, opacity: 0 },
		},
		{
			id: 'term-block',
			name: 'Terminal: blocked',
			kind: 'component',
			place: { mode: 'fixed', x: 520, y: 450 },
			tags: ['stage', 'terminal'],
			component: { componentId: 'TerminalBlock', props: { title: 'zsh', content: BLOCKED }, w: 520, opacity: 0 },
		},
	],

	cues: [
		// ── Beat 2 — install, then the approval lands: the session wakes and the
		// laptop comes up.
		{ id: 'c-signin-out', target: 'signin-card', channel: 'component.opacity', anchor: { beatId: 'b2', offset: 0 }, at: 0, dur: 400, from: 1, to: 0 },
		{ id: 'c-install-in', target: 'term-install', channel: 'component.opacity', anchor: { beatId: 'b2', offset: 200 }, at: 0, dur: 500, from: 0, to: 1, ease: 'out' },
		{ id: 'c-approve-in', target: 'approve-card', channel: 'component.opacity', anchor: { beatId: 'b2', offset: 1500 }, at: 0, dur: 500, from: 0, to: 1, ease: 'out' },
		{ id: 'c-session-active', target: 'e-session', channel: 'edge.active', anchor: { beatId: 'b2', offset: 3500 }, at: 0, dur: 200, to: 'true' },
		{ id: 'c-session-style', target: 'e-session', channel: 'edge.style', anchor: { beatId: 'b2', offset: 3500 }, at: 0, dur: 500, to: 'energy' },
		{ id: 'c-session-sig', target: 'e-session', channel: 'edge.sig', anchor: { beatId: 'b2', offset: 3500 }, at: 0, dur: 900, from: 0.2, to: 0.7, ease: 'out' },
		{ id: 'c-machine-up', target: 'machine', channel: 'node.state', anchor: { beatId: 'b2', offset: 3700 }, at: 0, dur: 400, to: 'healthy' },
		{ id: 'c-machine-flow', target: 'machine', channel: 'node.flow', anchor: { beatId: 'b2', offset: 3700 }, at: 0, dur: 900, from: 0, to: 0.6, ease: 'out' },
		{ id: 'c-up-burst', target: 'machine', burst: 'flourish.sparkle', anchor: { beatId: 'b2', offset: 3800 }, at: 0, dur: 900 },
		{ id: 'c-install-out', target: 'term-install', channel: 'component.opacity', anchor: { beatId: 'b2', offset: 3500 }, at: 0, dur: 400, from: 1, to: 0 },
		{ id: 'c-running-in', target: 'term-running', channel: 'component.opacity', anchor: { beatId: 'b2', offset: 3700 }, at: 0, dur: 500, from: 0, to: 1, ease: 'out' },
		{ id: 'c-approve-out', target: 'approve-card', channel: 'component.opacity', anchor: { beatId: 'b2', offset: 4000 }, at: 0, dur: 500, from: 1, to: 0 },

		// ── Beat 3 — the relay is added in the console; config rides the session
		// down and npm is pointed at the relay.
		{ id: 'c-mesh-in', target: 'mesh-card', channel: 'component.opacity', anchor: { beatId: 'b3', offset: 0 }, at: 0, dur: 500, from: 0, to: 1, ease: 'out' },
		{ id: 'c-push', target: 'e-session', channel: 'edge.style', anchor: { beatId: 'b3', offset: 1000 }, at: 0, dur: 300, to: 'pulse' },
		{ id: 'c-running-out', target: 'term-running', channel: 'component.opacity', anchor: { beatId: 'b3', offset: 1600 }, at: 0, dur: 400, from: 1, to: 0 },
		{ id: 'c-npm-in', target: 'term-npm', channel: 'component.opacity', anchor: { beatId: 'b3', offset: 1800 }, at: 0, dur: 500, from: 0, to: 1, ease: 'out' },
		{ id: 'c-registry-in', target: 'registry', channel: 'node.opacity', anchor: { beatId: 'b3', offset: 1800 }, at: 0, dur: 600, from: 0, to: 1, ease: 'out' },
		{ id: 'c-relay-active', target: 'e-npm', channel: 'edge.active', anchor: { beatId: 'b3', offset: 2000 }, at: 0, dur: 200, to: 'true' },
		{ id: 'c-relay-style', target: 'e-npm', channel: 'edge.style', anchor: { beatId: 'b3', offset: 2000 }, at: 0, dur: 500, to: 'scanning' },
		{ id: 'c-push-done', target: 'e-session', channel: 'edge.style', anchor: { beatId: 'b3', offset: 2500 }, at: 0, dur: 300, to: 'energy' },
		{ id: 'c-mesh-out', target: 'mesh-card', channel: 'component.opacity', anchor: { beatId: 'b3', offset: 3500 }, at: 0, dur: 500, from: 1, to: 0 },

		// ── Beat 4 — the blocked install: the npm edge goes dead, the terminal
		// shows the relay's own refusal.
		{ id: 'c-npm-out', target: 'term-npm', channel: 'component.opacity', anchor: { beatId: 'b4', offset: 0 }, at: 0, dur: 400, from: 1, to: 0 },
		{ id: 'c-block-in', target: 'term-block', channel: 'component.opacity', anchor: { beatId: 'b4', offset: 300 }, at: 0, dur: 500, from: 0, to: 1, ease: 'out' },
		{ id: 'c-relay-sig', target: 'e-npm', channel: 'edge.sig', anchor: { beatId: 'b4', offset: 500 }, at: 0, dur: 500, from: 0.2, to: 0.9, ease: 'out' },
		{ id: 'c-relay-blocked', target: 'e-npm', channel: 'edge.style', anchor: { beatId: 'b4', offset: 1200 }, at: 0, dur: 300, to: 'blocked' },
		{ id: 'c-relay-quiet', target: 'e-npm', channel: 'edge.sig', anchor: { beatId: 'b4', offset: 1500 }, at: 0, dur: 600, from: 0.9, to: 0.1 },
	],
};
