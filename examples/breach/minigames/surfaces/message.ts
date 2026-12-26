// What a message surface draws: an email or a text as the phone shows it.
// Any pack's message with these fields can be drawn, whatever else it carries.

export interface Message {
	channel: 'email' | 'text';
	fromName: string;
	fromAddr: string;
	/** Where a reply really goes, when it isn't the sender. */
	replyTo?: string;
	/** In the child's contacts, for a picture message. */
	known?: boolean;
	time: string;
	subject?: string;
	greeting?: string;
	body: { text: string; ask?: boolean }[];
	link?: { label: string; url: string };
	attachment?: string;
	/** The sign-off under the body, when the pack shows one. */
	signoff?: string;
	/** The photo in the message, for a player who can't be asked to read. */
	pic?: { emoji: string; tone: string; alt: string };
}
