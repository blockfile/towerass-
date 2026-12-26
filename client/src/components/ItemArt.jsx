import { cx } from '../lib/format.js';
import { ItemIcon } from './icons.jsx';

/** On a grid of 100, across the way long things lie in their pictures. The line on which a broken piece parts is in index.css. */
const CRACK = 'M20 1L38.8 17.3L34.2 30.2L51.6 44.2L46.6 56.9L52 69L44.4 57.1L48.4 45.8L30.8 31.8L35.2 18.8L20 1zM49.4 42.8L61.7 46.8L66 60L60.3 48.2L48.6 45.2zM35.7 17.4L45.6 14.9L51 7.5L46.4 16.1L36.3 19.6zM34.1 31.9L23 38L32.9 30.1z';

/** The painted picture of a piece with what failed tries left on it: a fine crack, or two dark halves. Takes what ItemIcon takes. */
export function ItemArt({ item, className, ...rest }) {
  if (!item.flaw) return <ItemIcon item={item} art className={className} {...rest} />;
  const picture = <ItemIcon item={item} art className="size-full" {...rest} />;
  return (
    <span className={cx('flawed', `is-${item.flaw}`, className)}>
      {item.flaw === 'broken' ? <><span className="half">{picture}</span><span className="half">{picture}</span></> : (
        <>
          {picture}
          <svg viewBox="0 0 100 100" aria-hidden="true"><path d={CRACK} className="crack-edge" /><path d={CRACK} className="crack" /></svg>
        </>
      )}
    </span>
  );
}
