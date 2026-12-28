import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { DIFFICULTIES, FLOORS, TOP_FLOOR, floorOf, isUnlocked, levelsShort, nextUncleared, regionOf } from '@ascension/shared';
import { api } from '../../lib/api.js';
import { cx } from '../../lib/format.js';
import { useReducedMotion } from '../../lib/hooks.js';
import { REGION_LIST } from '../../lib/tower.js';
import { CELL, REGIONS_DOWN, layoutOf } from './listLayout.js';
import { Card, RegionHeading, Row, heroes } from './Rows.jsx';
import { Climbers, Flag, Ring, Tower, coloursOf, towerSize } from './TowerDrawing.jsx';
import './floors.css';

const NOBODY = {};
/** { [floorId]: heroes fighting there now }. Empty while the server does not say. */
function useClimbing() {
  const { data, isError } = useQuery({
    queryKey: ['world'],
    queryFn: () => api.get('/world'),
    refetchInterval: (query) => (query.state.data ? 20_000 : false),
    retry: false,
  });
  return (!isError && data?.counts?.climbing) || NOBODY;
}

const clampFloor = (id) => Math.max(1, Math.min(TOP_FLOOR, id));
/** Cells off a resting place that are only rounding. */
const CLOSE = 0.03;

/**
 * Every floor of the Tower. The drawing on the left is the whole climb and works as the scrollbar: click or drag along
 * it. The list is a close-up of the lighter stretch: arrows step a floor, Page Up and Page Down a region.
 *   progress, level   of the hero
 *   value, onPick(floorId)
 */
export default function FloorList({ progress, level, value, onPick, className }) {
  const root = useRef(null);
  const list = useRef(null);
  const lens = useRef(null);
  const place = useRef(null); // where the list is turned to, in cells
  const rested = useRef(0); // where it last came to rest
  const pause = useRef(0);
  const spun = useRef(0);
  const still = useReducedMotion();
  const [size, setSize] = useState(null);
  const [held, setHeld] = useState(null); // the floor under the hand while it drags along the drawing
  const [over, setOver] = useState(null);
  const [away, setAway] = useState(null);
  const climbing = useClimbing();

  const done = FLOORS.filter(f => progress[f.id]).length;
  const next = nextUncleared(progress);

  // The floor asked for last. The page takes a moment to pass it back as `value`, longer than a held key waits.
  const [aim, setAim] = useState(value);
  const asked = useRef(new Set());
  useLayoutEffect(() => {
    if (asked.current.has(value) && value !== aim) return;
    asked.current.clear();
    setAim(value);
  }, [value]);
  const pick = (id) => {
    if (id === aim) return;
    asked.current.add(id);
    setAim(id);
    onPick(id);
  };
  const at = held ?? aim;

  useLayoutEffect(() => {
    const unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = root.current;
      if (w && h) setSize((s) => (s?.w === w && s.h === h ? s : { w, h, unit }));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(root.current);
    return () => watch.disconnect();
  }, []);

  const wall = size && Math.round(Math.min(66 * size.unit, size.w * 0.19));
  const left = wall + 10;
  // Where the list is very narrow, long names take a second line.
  const room = size && (size.w - left) / size.unit;
  const count = size && Math.max(4, Math.round(size.h / size.unit / (room < 180 ? CELL + 30 : room < 220 ? CELL + 10 : CELL)));
  // Browsers lay out in 64ths of a pixel. A finer number would add up to a shift over a hundred floors.
  const cell = size && Math.floor((size.h / count) * 64) / 64;
  const layout = useMemo(() => count && layoutOf(next, count), [next, count]);
  const t = useMemo(() => size && towerSize(wall, size.h), [wall, size]);

  const onKeyDown = (e) => {
    const region = REGION_LIST.indexOf(regionOf(aim));
    const [first] = REGION_LIST[region].floors;
    const to = {
      ArrowUp: aim + 1,
      ArrowDown: aim - 1,
      PageUp: REGION_LIST[Math.min(region + 1, REGION_LIST.length - 1)].floors[0],
      PageDown: aim === first ? REGION_LIST[Math.max(region - 1, 0)].floors[0] : first,
      Home: TOP_FLOOR,
      End: 1,
    }[e.key];
    if (to === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    pick(clampFloor(to));
  };

  // ---- turning the list

  /** Draws the light from the stretch in view to the list, and notes whether the next floor is out of sight. */
  const draw = () => {
    if (!t) return;
    const from = list.current.scrollTop / cell;
    place.current = from;
    list.current.toggleAttribute('data-moving', Math.abs(from - Math.round(from)) > CLOSE);
    const [a, b] = [t.y(layout.heightAt(from + 1)), t.y(layout.heightAt(from + count))];
    lens.current.setAttribute('d', `M-3 ${a + 4}L1 ${a}H${wall - 2}L${wall + 2} ${a + 4}V${b - 4}L${wall - 2} ${b}H1L-3 ${b - 4}Z`);
    setAway(layout.missing(Math.round(from)));
  };

  const turnTo = (to, calm = still) => {
    const box = list.current;
    if (Math.abs(to - box.scrollTop / cell) < CLOSE) return;
    box.scrollTo({ top: to * cell, behavior: calm ? 'instant' : 'smooth' });
  };
  const bring = (floor, middle) => {
    const from = list.current.scrollTop / cell;
    const to = layout.show(floor, layout.rest(from), middle);
    turnTo(to, still || Math.abs(to - from) > count * 2);
  };

  // On resize or rotation keep the selection in view, including when its card changes height.
  useLayoutEffect(() => {
    if (!size) return;
    const from = layout.rest(place.current ?? 0);
    const to = layout.show(at, from, place.current === null);
    const align = () => {
      turnTo(to, true);
      rested.current = list.current.scrollTop / cell;
      draw();
    };
    align();
    // During a rotation the browser can still clamp a jump to the old scroll height.
    if (Math.abs(rested.current - to) > CLOSE) {
      const watch = new ResizeObserver(() => {
        align();
        if (Math.abs(rested.current - to) <= CLOSE) watch.disconnect();
      });
      watch.observe(list.current.firstElementChild);
      return () => watch.disconnect();
    }
  }, [size, layout]);
  useEffect(() => {
    if (place.current !== null && held === null) bring(aim);
  }, [aim, held]);

  /** Where the hand leaves the list, it goes on to the next whole row. Only a tremble is taken back. */
  const settle = () => {
    if (held !== null) return;
    const from = list.current.scrollTop / cell;
    const near = layout.rest(from);
    const way = from - rested.current;
    const to = Math.abs(from - near) < CLOSE ? near : layout.rest(from, Math.abs(way) < 0.15 ? 0 : Math.sign(way));
    rested.current = to;
    turnTo(to);
  };
  const onScroll = () => {
    draw();
    if (held !== null || 'onscrollend' in window) return;
    clearTimeout(pause.current);
    pause.current = setTimeout(settle, 150);
  };

  // ---- the drawing as a scrollbar

  const heightUnder = (e) => t.heightAt(e.clientY - e.currentTarget.getBoundingClientRect().top);
  const floorUnder = (e) => clampFloor(Math.ceil(heightUnder(e)));
  const scrub = (e) => {
    const floor = floorUnder(e);
    list.current.scrollTop = (layout.cellAt(heightUnder(e)) - (count + 1) / 2) * cell;
    setHeld(floor);
    // The rest of the page follows when the hand rests, not on every floor it passes.
    clearTimeout(pause.current);
    pause.current = setTimeout(() => pick(floor), 250);
  };
  const letGo = (chosen) => {
    clearTimeout(pause.current);
    if (held === null) return;
    if (chosen) pick(held);
    setHeld(null);
    list.current.focus({ preventScroll: true });
  };
  useEffect(() => () => clearTimeout(pause.current), []);

  /** The wheel over the drawing turns the list by whole cells. */
  const turn = (e) => {
    spun.current += e.deltaMode ? e.deltaY * CELL : e.deltaY;
    const cells = Math.trunc(spun.current / cell);
    if (!cells) return;
    spun.current -= cells * cell;
    turnTo(layout.rest(Math.round(list.current.scrollTop / cell) + cells, Math.sign(cells)), true);
  };

  const wayBack = () => {
    list.current.focus({ preventScroll: true }); // the button is about to go
    pick(next);
    bring(next, true);
  };

  return (
    <div className={cx('fl', className)}>
      <div className="fl-toolbar">
        <div className="fl-progress">
          <span>Floors cleared</span>
          <strong>{done} <span>/ {TOP_FLOOR}</span></strong>
          <div aria-hidden="true"><i style={{ width: `${done / TOP_FLOOR * 100}%` }} /></div>
        </div>
        <label className="fl-jump">
          Regions
          <svg aria-hidden="true" width="12" height="8" viewBox="0 0 12 8"><path d="m1 1 5 5 5-5" stroke="currentColor" strokeWidth="1.5" fill="none" /></svg>
          <select aria-label="Jump to a region" value="" onChange={(e) => {
            const floor = Number(e.target.value);
            pick(floor);
            bring(floor, true);
            list.current.focus({ preventScroll: true });
          }}>
            <option value="" disabled>Jump to a region</option>
            {REGION_LIST.map(({ id, name, floors: [first, last] }) => (
              <option key={id} value={first}>{first}–{last} · {name}</option>
            ))}
          </select>
        </label>
      </div>
      <div ref={root} className="fl-map" style={size && { '--cell': `${cell}px`, '--left': `${left}px` }}>
        {size && (
          <>
            <svg className="fl-drawing" width={size.w} height={size.h} aria-hidden="true">
              <defs>
                <linearGradient id="fl-lens" gradientUnits="userSpaceOnUse" x1="0" x2={left} y1="0" y2="0">
                  <stop offset="0" stopColor="#f6c879" stopOpacity="0.06" />
                  <stop offset="1" stopColor="#f6c879" stopOpacity="0.23" />
                </linearGradient>
              </defs>
              <path ref={lens} className="fl-lens" fill="url(#fl-lens)" />
              <Tower t={t} progress={progress} done={done} />
              <Climbers t={t} climbing={climbing} />
              {over && over !== at && held === null && <Ring t={t} floor={over} className="fl-ring is-faint" />}
              <Flag t={t} floor={next ?? TOP_FLOOR} top={!next} />
              <Ring t={t} floor={at} className="fl-ring" />
            </svg>
            <div
              aria-hidden="true"
              className="fl-grip"
              style={{ width: wall + 8 }}
              onMouseDown={(e) => e.preventDefault()} // leaves the focus where it is
              onPointerDown={(e) => {
                if (e.button) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                setOver(null);
                scrub(e);
              }}
              onPointerMove={(e) => (held !== null ? scrub(e) : e.pointerType === 'mouse' && setOver(floorUnder(e)))}
              onPointerUp={() => letGo(true)}
              onPointerCancel={() => letGo(false)}
              onPointerLeave={() => setOver(null)}
              onWheel={turn}
            />
          </>
        )}
        <div
          ref={list}
          role="listbox"
          aria-label="Floors, highest first"
          aria-activedescendant={`floor-${at}`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onScroll={onScroll}
          onScrollEnd={settle}
          onClick={(e) => {
            const row = e.target.closest('[data-floor]');
            if (row) pick(Number(row.dataset.floor));
          }}
          className={cx('fl-list', held !== null && 'is-held')}
        >
          {size && REGIONS_DOWN.map(({ region, ids }) => {
            const { light, tint } = coloursOf(region.id);
            return (
              <div key={region.id} role="group" aria-label={region.name} style={{ '--light': light, '--tint': tint }}>
                <RegionHeading region={region} size={ids.length} cleared={ids.filter((id) => progress[id]).length} />
                {ids.map((id) => {
                  const facts = { id, done: progress[id] ?? 0, able: DIFFICULTIES.filter((d) => !levelsShort(level, id, d.id)).length, on: id === at, here: climbing[id] ?? 0, rests: layout.rests.includes(layout.top[id] - 1) };
                  return id === (next ?? TOP_FLOOR) ? <Card key={id} {...facts} small={layout.tall < 3} allOpen={progress.allFloorsUnlocked} /> : <Row key={id} {...facts} open={isUnlocked(progress, id, 'normal')} />;
                })}
              </div>
            );
          })}
          {size && <div style={{ height: layout.tail * cell }} />}
        </div>
        {away && next && held === null && (
          <div className="fl-back">
            <button type="button" className="slab slab-btn" onClick={wayBack}>
              <span className="font-display">{next}</span>
              <span>
                <span className="fl-note">Back to </span>
                <span className="fl-name">{floorOf(next).name}</span>
              </span>
            </button>
          </div>
        )}
        {over && held === null && <Tag key={over} t={t} floor={over} here={climbing[over]} left={wall + 6} />}
      </div>
    </div>
  );
}

/** What the mouse points at in the drawing. Appears once it rests, so that it does not cover the list on the way past. */
function Tag({ t, floor, here, left }) {
  const { name, id } = regionOf(floor);
  return (
    <div className="fl-tag slab" style={{ left, top: Math.max(4, Math.min(t.h - 56, t.y(floor - 0.5) - 26)), '--tint': coloursOf(id).tint }} aria-hidden="true">
      <p className="font-bold">{floor}. {floorOf(floor).name}</p>
      <p className="fl-note">{here ? `${heroes(here)} fighting here now` : name}</p>
    </div>
  );
}
