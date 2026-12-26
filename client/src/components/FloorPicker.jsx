import { useEffect, useRef } from 'react';
import { DIFFICULTIES, FLOORS, TOP_FLOOR, bossOf, highestCleared, regionOf } from '@ascension/shared';
import { cx } from '../lib/format.js';
import { REGION_LIST, floorRange, floorsIn } from '../lib/tower.js';
import { Glyph } from './icons.jsx';

const cleared = (progress, id) => progress[id] ?? 0;
const REGIONS_DOWN = [...REGION_LIST].reverse();

/** One diamond per difficulty, lit when cleared. */
export function Pips({ count }) {
  return (
    <span className="flex gap-[3px]" aria-hidden="true">
      {DIFFICULTIES.map((d, i) => <span key={d.id} className={cx('size-[7px] rotate-45', i < count ? 'bg-ember' : 'bg-dusk-700')} />)}
    </span>
  );
}

/** The whole tower in outline, narrowing upward. Each stretch is one region, fills as it is cleared, and jumps to its first floor. */
function Rail({ progress, value, onPick }) {
  return (
    <nav aria-label="Jump to a region" className="flex w-13 shrink-0 flex-col items-center gap-1">
      {REGIONS_DOWN.map((r, i) => {
        const floors = floorsIn(r);
        const share = floors.filter((f) => cleared(progress, f.id)).length / floors.length;
        const here = regionOf(value) === r;
        return (
          <button
            key={r.id}
            type="button"
            title={`${r.name}, floors ${r.floors[0]} to ${r.floors[1]}`}
            aria-label={`${r.name}, floors ${r.floors[0]} to ${r.floors[1]}`}
            aria-pressed={here}
            onClick={() => onPick(r.floors[0])}
            style={{ flexGrow: floors.length, width: `${68 + (32 * i) / (REGIONS_DOWN.length - 1)}%` }}
            className="slab slab-btn relative min-h-9 [--cut:7px]"
          >
            <span className="absolute inset-x-[3px] bottom-[3px] bg-ember-deep/55" style={{ height: `calc(${share * 100}% - 6px)` }} />
            <span className="absolute inset-x-0 bottom-1.5 text-center text-sm leading-none font-bold">{r.floors[0]}</span>
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Every floor, highest first, in one keyboard-friendly list: arrows step a floor, Page Up and Page Down a region.
 *   value, onPick(floorId)
 */
export default function FloorPicker({ progress, value, onPick, className }) {
  const list = useRef(null);
  const drawn = useRef(false);
  const next = Math.min(highestCleared(progress) + 1, TOP_FLOOR);

  useEffect(() => {
    const box = list.current;
    const row = box.querySelector(`[data-floor="${value}"]`);
    const top = row.offsetTop;
    const seen = top - 44 >= box.scrollTop && top + row.offsetHeight <= box.scrollTop + box.clientHeight;
    if (!drawn.current || !seen) box.scrollTop = top - (box.clientHeight - row.offsetHeight) / 2;
    drawn.current = true;
  }, [value]);

  const onKeyDown = (e) => {
    const at = REGION_LIST.indexOf(regionOf(value));
    const to = {
      ArrowUp: value + 1,
      ArrowDown: value - 1,
      PageUp: REGION_LIST[Math.min(at + 1, REGION_LIST.length - 1)].floors[0],
      PageDown: value === REGION_LIST[at].floors[0] ? REGION_LIST[Math.max(at - 1, 0)].floors[0] : REGION_LIST[at].floors[0],
      Home: TOP_FLOOR,
      End: 1,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    onPick(Math.max(1, Math.min(TOP_FLOOR, to)));
  };

  return (
    <div className={cx('flex min-h-0 gap-3', className)}>
      <Rail progress={progress} value={value} onPick={onPick} />
      <div
        ref={list}
        role="listbox"
        aria-label="Floors, highest first"
        aria-activedescendant={`floor-${value}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="scroll-thin relative min-h-0 flex-1 overflow-y-auto focus-visible:outline-offset-[-3px]"
      >
        {REGIONS_DOWN.map((r) => (
          <div key={r.id} role="group" aria-label={r.name} className="pb-4">
            <div className="sticky top-0 z-10 bg-dusk-900 pt-1 pb-2 pl-3" aria-hidden="true">
              <p className="leading-tight font-bold">{r.name}</p>
              <p className="text-sm leading-tight text-dusk-300">{floorRange(r)}</p>
            </div>
            {[...floorsIn(r)].reverse().map((f) => {
              const done = cleared(progress, f.id);
              const locked = f.id > next;
              const on = f.id === value;
              const state = locked ? 'locked' : done ? `${done} of ${DIFFICULTIES.length} difficulties cleared` : 'next to clear';
              return (
                <div
                  key={f.id}
                  id={`floor-${f.id}`}
                  data-floor={f.id}
                  role="option"
                  aria-selected={on}
                  aria-label={`Floor ${f.id}, ${f.name}, ${bossOf(f.id).name}, ${state}`}
                  onClick={() => onPick(f.id)}
                  className={cx(
                    'grid min-h-13 cursor-pointer grid-cols-[2.5rem_1fr_auto] items-center gap-1.5 px-3 py-1.5 [clip-path:polygon(7px_0,calc(100%-7px)_0,100%_7px,100%_calc(100%-7px),calc(100%-7px)_100%,7px_100%,0_calc(100%-7px),0_7px)]',
                    on ? 'bg-dusk-700' : 'hover:bg-dusk-800',
                    locked && !on && 'text-dusk-300',
                  )}
                >
                  <span className={cx('font-display text-[1.75rem] leading-none', f.id === next && 'text-ember')}>{f.id}</span>
                  <span className="min-w-0">
                    <span className="block truncate leading-tight">{f.name}</span>
                    <span className="block truncate text-sm leading-tight text-dusk-300">{bossOf(f.id).name}</span>
                  </span>
                  {locked ? <Glyph id="lock" className="size-4 text-dusk-500" /> : <Pips count={done} />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The same choice as a plain dropdown, for tight places. `lockAbove` disables floors past it. */
export function floorOptions(lockAbove = FLOORS.length) {
  return REGION_LIST.map((r) => (
    <optgroup key={r.id} label={r.name}>
      {floorsIn(r).map((f) => <option key={f.id} value={f.id} disabled={f.id > lockAbove}>{f.id}. {f.name}</option>)}
    </optgroup>
  ));
}
