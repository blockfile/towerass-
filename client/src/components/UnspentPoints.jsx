import { cx } from '../lib/format.js';
import { Button } from './ui.jsx';

/** Shown where a fight begins. A hero from before skills had levels has every point unspent, and only two skills until then. */
export default function UnspentPoints({ c, className, compact = false }) {
  if (!c.points) return null;
  const bare = c.points > 1 && Object.keys(c.skills).length <= 2;
  return (
    <div className={cx('flex items-center justify-between gap-3', className)}>
      <p className={cx('leading-tight', bare && 'font-bold text-gold')}>
        {compact ? (
          <>{c.points} skill {c.points === 1 ? 'point' : 'points'} available{bare && <span className="max-sm:hidden"> · Only 2 skills learned</span>}</>
        ) : (
          <>You have {c.points === 1 ? 'a skill point' : `${c.points} skill points`} to spend.{bare && ' Only two skills come with you until you do.'}</>
        )}
      </p>
      <Button size="sm" to="/hero?tab=skills" className="shrink-0">Spend {c.points === 1 ? 'it' : 'them'}</Button>
    </div>
  );
}
