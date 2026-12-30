import type { MouseEvent } from 'react';

/**
 * Fallback light-dismiss click handler for browsers without `closedby="any"` support (e.g. Safari).
 * Checks whether the click landed directly on the dialog backdrop outside its bounding box.
 */
export function handleDialogBackdropClick(event: MouseEvent<HTMLDialogElement>): void {
  const dialog = event.currentTarget;
  if ('closedBy' in HTMLDialogElement.prototype) {
    return;
  }
  if (event.target !== dialog) {
    return;
  }
  const rect = dialog.getBoundingClientRect();
  const isInside =
    rect.top <= event.clientY &&
    event.clientY <= rect.top + rect.height &&
    rect.left <= event.clientX &&
    event.clientX <= rect.left + rect.width;
  if (!isInside) {
    dialog.close();
  }
}
