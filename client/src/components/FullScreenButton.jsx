import { useEffect, useState } from 'react';
import { isFullScreen, toggleFullScreen } from '../lib/fullscreen.js';
import { toast } from '../lib/toast.js';

export default function FullScreenButton({ className, label = false, onSelect }) {
  const [full, setFull] = useState(() => isFullScreen(document));
  useEffect(() => {
    const sync = () => setFull(isFullScreen(document));
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('webkitfullscreenchange', sync);
    return () => {
      document.removeEventListener('fullscreenchange', sync);
      document.removeEventListener('webkitfullscreenchange', sync);
    };
  }, []);
  const title = full ? 'Exit full screen' : 'Full screen';
  const toggle = () => {
    onSelect?.();
    toggleFullScreen(document, matchMedia('(pointer: coarse)').matches, toast);
  };
  return (
    <button type="button" title={title} aria-label={title} className={className} onClick={toggle}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d={full ? 'M9 3v6H3m12-6v6h6m0 6h-6v6M3 15h6v6' : 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'} />
      </svg>
      {label && title}
    </button>
  );
}
