import test from 'node:test';
import assert from 'node:assert/strict';
import { labyrinth, openCells } from '@ascension/shared';
import { mapFrame } from '../src/fight/mapFrame.js';

test('the round dungeon map keeps the hero, forks and final stair inside its rim', () => {
  for (let floor = 1; floor <= 100; floor++) {
    const lab = labyrinth(floor, 20431);
    const picks = [];
    for (let leg = 0; leg <= lab.need; leg++) {
      const goals = lab.stops[leg]?.map(room => room.cell) ?? [lab.stair];
      for (const { ax, az, bx, bz } of openCells(lab, picks)) {
        for (const [x, z] of [[ax, az], [bx, bz]]) {
          const { cx, cz, scale, span } = mapFrame(x, z, goals);
          const fits = (px, pz, r) => Math.hypot(px - cx, pz - cz) + r * scale < span / 2;
          assert.ok(fits(x, z, 4.25), 'Hero on floor ' + floor);
          for (const g of goals) {
            assert.ok(fits((g.ax + g.bx) / 2, (g.az + g.bz) / 2, 6), 'Goal on floor ' + floor);
          }
        }
      }
      picks.push(0);
    }
  }
});
