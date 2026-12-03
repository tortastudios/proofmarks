import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutMode } from './layout-mode';

/** A media query whose result the test sets, telling its listeners like the browser does. */
function fakeMedia(initial: boolean) {
  const events = new EventTarget();
  const media = {
    matches: initial,
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
    set(value: boolean) {
      media.matches = value;
      events.dispatchEvent(new Event('change'));
    },
  };
  return media;
}

test('a desktop page with no margin gets the phone layout, and listeners hear only real changes', () => {
  const media = fakeMedia(false);
  const mode = layoutMode({ matchMedia: () => media });
  let changes = 0;
  mode.addEventListener('change', () => changes++);
  assert.equal(mode.matches, false);
  mode.setNoMargin(true);
  assert.deepEqual([mode.matches, mode.marginOnly, changes], [true, true, 1]);
  // The same answer on the next layout changes nothing.
  mode.setNoMargin(true);
  assert.equal(changes, 1);
  mode.setNoMargin(false);
  assert.deepEqual([mode.matches, mode.marginOnly, changes], [false, false, 2]);
});

test('a phone keeps the phone layout whatever the margin, and its sheet stays full width', () => {
  const media = fakeMedia(true);
  const mode = layoutMode({ matchMedia: () => media });
  let changes = 0;
  mode.addEventListener('change', () => changes++);
  mode.setNoMargin(true);
  assert.deepEqual([mode.matches, mode.marginOnly, changes], [true, false, 0]);
  // Turning into a desktop window with no margin keeps the layout; only the sheet's placement follows.
  media.set(false);
  assert.deepEqual([mode.matches, mode.marginOnly, changes], [true, true, 0]);
  // Gaining a margin there leaves the phone layout.
  mode.setNoMargin(false);
  assert.deepEqual([mode.matches, changes], [false, 1]);
  mode.dispose();
  media.set(true);
  assert.equal(changes, 1, 'dispose stops following the media query');
});
