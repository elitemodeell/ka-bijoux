type SearchInputHandle = { focus(): void; blur(): void };
type FocusScheduler = {
  afterInteractions(callback: () => void): { cancel(): void };
  requestFrame(callback: () => void): number;
  cancelFrame(frame: number): void;
};

/** One focus request per screen entry, after navigation/layout, with blur cleanup.
 * Explicit blur also releases focus retained after Android's hardware Back/IME dismissal.
 */
export function scheduleSearchInputFocus(
  getInput: () => SearchInputHandle | null,
  onFocused: () => void,
  scheduler: FocusScheduler,
) {
  let active = true;
  let frame: number | null = null;
  const interaction = scheduler.afterInteractions(() => {
    if (!active) return;
    frame = scheduler.requestFrame(() => {
      frame = null;
      if (!active) return;
      const input = getInput();
      if (!input) return;
      input.blur();
      input.focus();
      onFocused();
    });
  });
  return () => {
    active = false;
    interaction.cancel();
    if (frame !== null) scheduler.cancelFrame(frame);
    getInput()?.blur();
  };
}
