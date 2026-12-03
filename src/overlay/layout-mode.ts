/**
 * Whether the overlay uses its phone layout: marks only, and a mark opens the sheet. Phones and touch screens get it
 * from the media query; any page whose text leaves no room in the margin for labels gets it too, since labels placed
 * there would land past the window's edge. It reads like a MediaQueryList, so everything that follows the media
 * query follows the margin as well.
 */
export function layoutMode(win: {
  matchMedia(query: string): Pick<MediaQueryList, 'matches' | 'addEventListener' | 'removeEventListener'>;
}) {
  const media = win.matchMedia('(pointer: coarse), (max-width: 700px)');
  const events = new EventTarget();
  let noMargin = false,
    phone = media.matches;
  // Listeners hear a change only when the layout itself changes, whichever side caused it.
  const update = () => {
    if ((media.matches || noMargin) === phone) return;
    phone = !phone;
    events.dispatchEvent(new Event('change'));
  };
  media.addEventListener('change', update);
  return {
    get matches() {
      return media.matches || noMargin;
    },
    /** A desktop window that gets the phone layout only because the page leaves no margin. */
    get marginOnly() {
      return noMargin && !media.matches;
    },
    /** Called on each layout with whether the margin has room for labels. */
    setNoMargin(value: boolean) {
      noMargin = value;
      update();
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    dispose: () => media.removeEventListener('change', update),
  };
}

export type LayoutMode = Pick<ReturnType<typeof layoutMode>, 'matches' | 'addEventListener' | 'removeEventListener'>;
