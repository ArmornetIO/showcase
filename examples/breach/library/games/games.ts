// Every playable game, by the id the catalog knows it by. One list, so the
// Library and the Program board mount the same components.
import type { Component } from 'svelte';
import type { DemoId } from '../titles.js';
import type { Band } from '../rules.js';
import type { Attempt } from './ladder.svelte.js';
import PhishOrLegit from '../packs/phish/PhishOrLegit.svelte';
import RedFlagDms from '../packs/dms/RedFlagDms.svelte';
import WhoGetsTheKeys from '../packs/keys/WhoGetsTheKeys.svelte';
import FeelsOff from '../packs/feelsoff/FeelsOff.svelte';
import PassphraseLab from './PassphraseLab.svelte';
import CipherRoom from './CipherRoom.svelte';
import PatchPriority from '../packs/patch/PatchPriority.svelte';
import NorthfieldCtf from './NorthfieldCtf.svelte';
import DefendNorthfield from './DefendNorthfield.svelte';
import AskBeforeYouTap from '../packs/tap/AskBeforeYouTap.svelte';
import ModOrMalware from '../packs/mods/ModOrMalware.svelte';
import QrCheck from '../packs/qr/QrCheck.svelte';
import WhatNotToTellAChatbot from '../packs/chatbot/WhatNotToTellAChatbot.svelte';
import TooGoodToBeTrue from '../packs/toogood/TooGoodToBeTrue.svelte';
import LockedOut from '../packs/lockedout/LockedOut.svelte';
import BackupRescue from '../packs/backup/BackupRescue.svelte';
import PlaysGame from '../session/PlaysGame.svelte';
import ExtensionInspector from '../packs/extension/ExtensionInspector.svelte';
import CafeWifi from '../packs/wifi/CafeWifi.svelte';

// Every game takes the Library's grade band (one with no younger level yet
// ignores it) and a starting level, which the shared Ladder clamps to the
// levels that game has.
export type Game = Component<{
	band?: Band;
	level?: number;
	/** Every answer, with the level it leaves the student at. */
	onanswer?: (a: Attempt) => void;
	/** Which part of the game a unit teaches; a game with no parts ignores it. */
	topic?: string;
	/** The game's own id, for a pack mounted by PlaysGame. */
	game?: DemoId;
}>;
export const GAMES = {
	phish: PhishOrLegit,
	dms: RedFlagDms,
	keys: WhoGetsTheKeys,
	mystery: FeelsOff,
	phone: PlaysGame,
	passphrase: PassphraseLab,
	cipher: CipherRoom,
	stranger: PlaysGame,
	frontdesk: PlaysGame,
	homenet: PlaysGame,
	harden: PlaysGame,
	deepfake: PlaysGame,
	loghunt: PlaysGame,
	patch: PatchPriority,
	threatmodel: PlaysGame,
	injection: PlaysGame,
	ctf: NorthfieldCtf,
	supplychain: PlaysGame,
	dayjob: PlaysGame,
	defend: DefendNorthfield,
	tap: AskBeforeYouTap,
	webpage: PlaysGame,
	mods: ModOrMalware,
	qr: QrCheck,
	chatbot: WhatNotToTellAChatbot,
	toogood: TooGoodToBeTrue,
	lockedout: LockedOut,
	backup: BackupRescue,
	evidence: PlaysGame,
	extension: ExtensionInspector,
	wifi: CafeWifi,
	upstander: PlaysGame
} as Record<DemoId, Game>;
