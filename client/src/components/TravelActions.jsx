import { useEffect } from 'react';

export default function TravelActions({ input, jump }) {
  useEffect(() => () => { input.held.delete('sprint'); }, [input]);
  const release = () => input.held.delete('sprint');
  return (
    <div className="travel-actions" role="group" aria-label="Travel">
      <button type="button" className="slab slab-btn" onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        input.held.add('sprint');
      }} onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}>Sprint</button>
      <button type="button" className="slab slab-btn" onPointerDown={jump}>Jump</button>
    </div>
  );
}
