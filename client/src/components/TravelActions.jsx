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
      }} onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}>Sprint</button>
      <button type="button" disabled={inRoom} className="slab slab-btn" onPointerDown={jump}>Jump</button>
    </div>
  );
}
