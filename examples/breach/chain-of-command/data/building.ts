// Halyard Systems' tower: nine stops and the café across the street. The
// developer side of supply chain risk sits low, the risk side high, Security in
// between, and the badge ladder opens them in that order.
import type { Badge, CastId, FloorId, ToolId } from './types.js';

export type Side = 'dev' | 'security' | 'risk' | 'hub' | 'outside';

export interface Floor {
	id: FloorId;
	/** What the elevator button says. */
	button: string;
	name: string;
	/** What the floor does, in one line. */
	blurb: string;
	side: Side;
	/** The badge that opens it. */
	clearance: Badge;
	/** Opened by a mission's access unlock rather than a badge alone. */
	pass?: boolean;
	cast: CastId[];
	/** The clickable places on the floor. A mission puts its clues on these. */
	spots: { key: string; label: string }[];
}

/** Bottom to top, the order the elevator panel stacks them. `out` is last. */
export const FLOORS: Floor[] = [
	{
		id: 'B1',
		button: 'B1',
		name: 'Infrastructure',
		blurb: 'Servers, runtime and the network, under the lobby.',
		side: 'dev',
		clearance: 'engineering',
		pass: true,
		cast: ['gus'],
		spots: [
			{ key: 'racks', label: 'Server racks' },
			{ key: 'console', label: 'Server console' },
			{ key: 'network', label: 'Network cabinet' },
			{ key: 'desk', label: "Gus's desk" },
			{ key: 'whiteboard', label: 'Whiteboard' },
			{ key: 'sticky', label: 'Sticky notes' },
			{ key: 'ups', label: 'Backup power unit' },
			{ key: 'shelf', label: 'Spare parts shelf' },
			{ key: 'log', label: 'Maintenance log' }
		]
	},
	{
		id: 'G',
		button: 'G',
		name: 'Lobby',
		blurb: 'The front desk, and the Briefing Room where every case starts and ends.',
		side: 'hub',
		clearance: 'staff',
		cast: ['morgan'],
		spots: [
			{ key: 'reception', label: 'Front desk' },
			{ key: 'visitors', label: 'Visitor log' },
			{ key: 'mail', label: 'Mail shelf' },
			{ key: 'screen', label: 'Briefing Room screen' },
			{ key: 'table', label: 'Briefing table' },
			{ key: 'whiteboard', label: 'Whiteboard' },
			{ key: 'coffee', label: 'Coffee cart' },
			{ key: 'lost', label: 'Lost and found' },
			{ key: 'sofa', label: 'Waiting area' }
		]
	},
	{
		id: '1',
		button: '1',
		name: 'Help Desk',
		blurb: 'Tickets, calls and access resets. The first link in the chain.',
		side: 'dev',
		clearance: 'staff',
		cast: ['jordan'],
		spots: [
			{ key: 'queue', label: 'Ticket queue' },
			{ key: 'phone', label: 'Call recorder' },
			{ key: 'monitor', label: "Jordan's monitor" },
			{ key: 'directory', label: 'Staff directory' },
			{ key: 'sticky', label: 'Sticky notes' },
			{ key: 'printer', label: 'Printer' },
			{ key: 'whiteboard', label: 'Shift whiteboard' },
			{ key: 'bin', label: 'Recycling bin' },
			{ key: 'desk', label: 'Empty desk' }
		]
	},
	{
		id: '2',
		button: '2',
		name: 'Engineering',
		blurb: 'Code, dependencies and editors. Where most packages come in.',
		side: 'dev',
		clearance: 'engineering',
		cast: ['sam', 'devi'],
		spots: [
			{ key: 'laptop', label: "Devi's laptop" },
			{ key: 'monitors', label: "Sam's monitors" },
			{ key: 'tv', label: 'Team chat' },
			{ key: 'whiteboard', label: 'Whiteboard' },
			{ key: 'sticky', label: 'Sticky notes' },
			{ key: 'printer', label: 'Printer' },
			{ key: 'kitchen', label: 'Kitchenette' },
			{ key: 'bin', label: 'Recycling bin' },
			{ key: 'desk', label: 'Empty desk' }
		]
	},
	{
		id: '3',
		button: '3',
		name: 'Platform',
		blurb: 'CI pipelines, build runners and release signing.',
		side: 'dev',
		clearance: 'engineering',
		cast: ['rosa'],
		spots: [
			{ key: 'pipeline', label: 'Pipeline screen' },
			{ key: 'runners', label: 'Build runners' },
			{ key: 'signing', label: 'Signing station' },
			{ key: 'monitor', label: "Rosa's monitor" },
			{ key: 'whiteboard', label: 'Whiteboard' },
			{ key: 'sticky', label: 'Sticky notes' },
			{ key: 'printer', label: 'Printer' },
			{ key: 'bin', label: 'Recycling bin' },
			{ key: 'desk', label: 'Empty desk' }
		]
	},
	{
		id: '4',
		button: '4',
		name: 'Security',
		blurb: 'Threat feeds, alerts and DNS logs. Between the two sides.',
		side: 'security',
		clearance: 'security',
		cast: ['theo'],
		spots: [
			{ key: 'wall', label: 'Alert wall' },
			{ key: 'feed', label: 'Threat feed' },
			{ key: 'dns', label: 'DNS log console' },
			{ key: 'monitor', label: "Theo's monitor" },
			{ key: 'whiteboard', label: 'Whiteboard' },
			{ key: 'printer', label: 'Printer' },
			{ key: 'coffee', label: 'Coffee machine' },
			{ key: 'bin', label: 'Shredder bin' },
			{ key: 'desk', label: 'Empty desk' }
		]
	},
	{
		id: '5',
		button: '5',
		name: 'Procurement & Legal',
		blurb: 'Vendor onboarding, renewals, contracts and offboarding.',
		side: 'risk',
		clearance: 'risk',
		cast: ['marisol', 'ken'],
		spots: [
			{ key: 'vendors', label: 'Vendor list' },
			{ key: 'inbox', label: 'Procurement inbox' },
			{ key: 'cabinet', label: 'Contract cabinet' },
			{ key: 'legal', label: "Ken's desk" },
			{ key: 'invoices', label: 'Invoice tray' },
			{ key: 'whiteboard', label: 'Whiteboard' },
			{ key: 'printer', label: 'Printer' },
			{ key: 'bin', label: 'Shredder bin' },
			{ key: 'desk', label: 'Empty desk' }
		]
	},
	{
		id: '6',
		button: '6',
		name: 'Risk',
		blurb: 'The risk register, business impact analysis and vendor assessments.',
		side: 'risk',
		clearance: 'risk',
		cast: ['ada'],
		spots: [
			{ key: 'register', label: 'Risk register' },
			{ key: 'bia', label: 'Business impact analysis' },
			{ key: 'heatmap', label: 'Heat map' },
			{ key: 'monitor', label: "Ada's monitor" },
			{ key: 'files', label: 'Assessment files' },
			{ key: 'sticky', label: 'Sticky notes' },
			{ key: 'table', label: 'Meeting table' },
			{ key: 'printer', label: 'Printer' },
			{ key: 'bin', label: 'Shredder bin' }
		]
	},
	{
		id: '7',
		button: '7',
		name: 'Executive',
		blurb: 'The CISO, the CEO and the boardroom. Where risk is decided.',
		side: 'risk',
		clearance: 'executive',
		cast: ['dana', 'elliot'],
		spots: [
			{ key: 'boardroom', label: 'Boardroom screen' },
			{ key: 'dana', label: "Dana's desk" },
			{ key: 'elliot', label: "Elliot's desk" },
			{ key: 'pack', label: 'Board pack' },
			{ key: 'whiteboard', label: 'Whiteboard' },
			{ key: 'printer', label: 'Printer' },
			{ key: 'shelf', label: 'Bookshelf' },
			{ key: 'coffee', label: 'Coffee bar' }
		]
	},
	{
		id: 'out',
		button: 'Out',
		name: 'Corner Café',
		blurb: 'Across the street. Outside the company, outside the badge ladder.',
		side: 'outside',
		clearance: 'staff',
		cast: ['lena'],
		spots: [
			{ key: 'laptop', label: "Lena's laptop" },
			{ key: 'phone', label: 'Your phone' },
			{ key: 'board', label: 'Noticeboard' },
			{ key: 'counter', label: 'Café counter' },
			{ key: 'table', label: 'Corner table' }
		]
	}
];

export const FLOOR: Record<FloorId, Floor> = Object.fromEntries(FLOORS.map((f) => [f.id, f])) as Record<FloorId, Floor>;

/** The elevator panel's order: top floor first, the café beside the lobby. */
export const PANEL: FloorId[] = ['7', '6', '5', '4', '3', '2', '1', 'G', 'B1'];

/** How a floor is written in copy: "Floor 2", "the lobby", "B1". */
export const floorName = (id: FloorId) =>
	id === 'G' ? 'Lobby' : id === 'B1' ? 'Basement B1' : id === 'out' ? 'Corner Café' : `Floor ${id}`;

export const SIDE_COLOR: Record<Side, string> = {
	dev: '#22D3EE',
	hub: '#E2E8F0',
	security: '#A78BFA',
	risk: '#F5C451',
	outside: '#4ADE80'
};

export const BADGES: { id: Badge; name: string; color: string; opens: string }[] = [
	{ id: 'staff', name: 'Staff', color: '#94A3B8', opens: 'Lobby and Help Desk' },
	{ id: 'engineering', name: 'Engineering', color: '#22D3EE', opens: 'Engineering and Platform' },
	{ id: 'security', name: 'Security', color: '#A78BFA', opens: 'Security' },
	{ id: 'risk', name: 'Risk', color: '#F5C451', opens: 'Procurement, Legal and Risk' },
	{ id: 'executive', name: 'Executive', color: '#FB923C', opens: 'Executive' }
];

export const badgeRank = (b: Badge) => BADGES.findIndex((x) => x.id === b);

export const TOOLS: Record<ToolId, { name: string; does: string; icon: string }> = {
	'log-lens': { name: 'Log Lens', does: 'Reads DNS and package fetch logs.', icon: 'search' },
	'policy-card': { name: 'Policy Card', does: 'Sets a source to log, warn or block.', icon: 'shield' },
	'signature-checker': { name: 'Signature Checker', does: 'Verifies a build artifact.', icon: 'fingerprint' },
	'vendor-file': { name: 'Vendor File', does: "Shows a vendor's record.", icon: 'file-text' }
};
