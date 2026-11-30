// The hand-built README figures, by id: what `scripts/record-scenes.mjs
// --figure <id>` films. A figure is a pure function of one clock, like the
// marketing pipeline, for a picture the scene system's mesh cannot draw.
import type { Component } from 'svelte';
import AxaBroker, { AXA_BROKER_MS } from './AxaBroker.svelte';
import AxaRequest, { AXA_REQUEST_MS } from './AxaRequest.svelte';
import OtaFleet, { OTA_ATTACK_MS, OTA_UPDATE_MS } from './OtaFleet.svelte';

type Figure = { component: Component<any>; props?: Record<string, unknown>; runMs: number; label: string };

export const FIGURES: Record<string, Figure> = {
	'axa-broker': { component: AxaBroker, runMs: AXA_BROKER_MS, label: 'AxA brokers identity' },
	'axa-request': { component: AxaRequest, runMs: AXA_REQUEST_MS, label: 'One request through AxA' },
	'ota-update': { component: OtaFleet, props: { mode: 'update' }, runMs: OTA_UPDATE_MS, label: 'An ota rollout' },
	'ota-forged-offer': { component: OtaFleet, props: { mode: 'attack' }, runMs: OTA_ATTACK_MS, label: 'A compromised ota server' }
};
