import { useEffect } from 'react';

export default function TravelActions({ input, jump, inRoom = false }) {
  useEffect(() => () => { input.held.delete('sprint'); }, [input, inRoom]);
  const release = () => input.held.delete('sprint');
  return (
    <div className="travel-actions" role="group" aria-label="Travel">
      {inRoom && <span className="travel-limit">Room combat</span>}
      <button type="button" disabled={inRoom} className="slab slab-btn" onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.held.add('sprint');
      }} onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="16" cy="4" r="2.2" fill="currentColor" stroke="none" />
          <path d="m5 11 4-4 5 1 3 5 4-1M14 8l-4 7 5 2-1 5M11 13l-5 6H2M2 5h4M1 14h4" />
        </svg>Sprint</button>
      <button type="button" disabled={inRoom} className="slab slab-btn" onPointerDown={jump}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 10 6-6 6 6m-6-5v12M3 20h5m8 0h5" /></svg>Jump</button>
    </div>
  );
}
