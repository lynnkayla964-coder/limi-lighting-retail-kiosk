// Base UI retains at most 20 recent focus targets and prunes disconnected nodes.
// Chromium 79 lacks WeakRef, so hold those targets strongly on that browser.
export const WeakRef = globalThis.WeakRef || class FocusReference {
  constructor(element) { this.element = element; }
  deref() { return this.element; }
};
