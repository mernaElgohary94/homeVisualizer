const DISPLAY_DURATION_MS = 5000;

export function attachArPlacementGuide(viewer) {
  const guide = viewer.querySelector('.ar-placement-guide');
  if (!guide) return;

  let dismissTimer;
  const hideGuide = () => {
    window.clearTimeout(dismissTimer);
    guide.classList.remove('is-visible');
  };

  // Native Scene Viewer and Quick Look control their own UI. This guide is
  // shown only in browser-based WebXR while AR starts.
  viewer.addEventListener('ar-status', ({ detail }) => {
    if (detail.status !== 'session-started') {
      hideGuide();
      return;
    }

    hideGuide();
    guide.classList.add('is-visible');
    dismissTimer = window.setTimeout(hideGuide, DISPLAY_DURATION_MS);
  });
}
