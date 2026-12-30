import { useEffect, useState } from 'react';

export const CHAT_PREVIEW_MS = 5000;

// Expire previews by receipt time. Changing panels, portals or orientation
// must never replay old messages or extend their stay over the scene.
export function useChatPreviews(lines) {
  const [tick, refresh] = useState(0);
  const now = performance.now();
  const recent = lines.filter(line => line.previewUntil > now);
  const next = recent[0]?.previewUntil;
  useEffect(() => {
    if (next == null) return;
    const timer = setTimeout(() => refresh(n => n + 1), Math.ceil(next - performance.now()));
    return () => clearTimeout(timer);
  }, [next, tick]);
  return recent;
}
