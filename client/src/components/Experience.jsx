import { memo, useState } from 'react';
import { experience } from '../lib/experience.js';
import { cx } from '../lib/format.js';
import { Bar, Button, Dialog } from './ui.jsx';
import './experience.css';

function Gauge({ track, large = false }) {
  const { name, level, amount, next, full, text, brief } = track;
  return (
    <div className={cx('exp-gauge', name === 'Job' && 'exp-job')}>
      <div className="exp-caption">
        <strong>{name}<span> EXP</span> <b><span>· Lv </span>{level}</b></strong>
        <span className="exp-count">{text}</span>
        {!large && <span className="exp-short" aria-hidden="true">{brief}</span>}
      </div>
      <Bar className="exp-line" tone={name === 'Base' ? 'exp' : 'rise'}
        value={full ? 1 : amount} max={full ? 1 : next}
        label={name + ' EXP, level ' + level + (full ? ', ' + text : '')} />
    </div>
  );
}

/** The combat variant is read-only so the player can still steer through this corner on touchscreens. */
export default memo(function Experience({ character, combat = false }) {
  const [open, setOpen] = useState(false);
  if (!character) return null;
  const tracks = experience(character);
  return (
    <>
      <div className={cx('experience', combat && 'exp-combat')}>
        <div className="exp-pair">
          {tracks.map((track) => <Gauge key={track.name} track={track} />)}
        </div>
        {!combat && <button type="button" aria-label="Experience details" aria-haspopup="dialog"
          title={tracks.map((t) => t.name + ' EXP · ' + t.text + ' · ' + t.note).join('\n')}
          onClick={() => setOpen(true)} />}
      </div>
      {open && (
        <Dialog open title="Experience" className="w-[92vw]" onClose={() => setOpen(false)}
          actions={<Button onClick={() => setOpen(false)}>Close</Button>}>
          <div className="exp-details">
            {tracks.map((track) => (
              <div key={track.name}>
                <Gauge large track={track} />
                <p>{track.note}</p>
              </div>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
});
