/**
 * Conditionally loads native UI polyfills only when the current browser lacks built-in support.
 * Uses strict prototype feature detection per modern-web-guidance so modern browsers pay 0 bytes.
 */
export function loadConditionalPolyfills(): void {
  if (typeof window === 'undefined') return;

  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    void import('@oddbird/popover-polyfill');
  }

  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    void import('invokers-polyfill');
  }
}
