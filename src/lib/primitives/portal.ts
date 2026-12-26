/**
 * Parks a floating panel on <body>. A `position: fixed` panel is still clipped
 * by an `overflow` ancestor that is transformed or filtered (that ancestor
 * becomes its containing block), which is how a rail's Filter menu opened
 * half-hidden behind the rail. On <body>, viewport coordinates mean what they say.
 *
 * Inside an open modal <dialog> it parks on the dialog instead: showModal()
 * puts the dialog in the top layer and makes the rest of the page inert, so a
 * panel on <body> opens behind it and cannot be clicked. That is why every
 * Select in a Modal was dead. The dialog must stay untransformed at rest
 * (Modal's entry animation fills `backwards`) for the coordinates to hold.
 *
 * Never on a component's first or last top-level node: Svelte unmounts a
 * component by removing siblings from its first node to its last, so with the
 * last one moved away it runs on and removes the anchor the next page mounts
 * at, and that page renders into nothing. Wrap it in `<div hidden>`.
 */
export function portal(node: HTMLElement) {
  (node.parentElement?.closest('dialog[open]') ?? document.body).appendChild(node);
  return {
    destroy() {
      node.remove();
    },
  };
}
