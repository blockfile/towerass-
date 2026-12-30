export const isFullScreen = doc => !!(doc.fullscreenElement || doc.webkitFullscreenElement);

// The document stays fullscreen across route changes. Release the lock even
// when the user exits with the system back gesture instead of our button.
export async function toggleFullScreen(doc, phone, notify) {
  if (isFullScreen(doc)) {
    try {
      await (doc.exitFullscreen ?? doc.webkitExitFullscreen).call(doc);
    } catch {
      notify('Use your browser controls to exit full screen.');
    }
    return;
  }
  const root = doc.documentElement;
  const view = doc.defaultView;
  try {
    const enter = root.requestFullscreen ?? root.webkitRequestFullscreen;
    await enter.call(root, { navigationUI: 'hide' });
  } catch {
    notify(phone ? 'Full screen unavailable. Turn your phone sideways for landscape.' : 'Full screen is unavailable in this browser.');
    return;
  }
  if (!phone) return;
  const orientation = view.screen.orientation;
  const release = () => {
    if (isFullScreen(doc)) return;
    doc.removeEventListener('fullscreenchange', release);
    doc.removeEventListener('webkitfullscreenchange', release);
    try { orientation.unlock(); } catch { /* Some browsers unlock on exit. */ }
  };
  try {
    await orientation.lock('landscape');
    doc.addEventListener('fullscreenchange', release);
    doc.addEventListener('webkitfullscreenchange', release);
    release();
  } catch {
    if (view.innerHeight > view.innerWidth) notify('Turn your phone sideways for landscape. Enable auto-rotate if needed.');
  }
}
