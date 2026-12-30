import { Color } from 'three';
import { floorDesign } from '@ascension/shared';

// Light, horizon, ground cover, water, sunlight, and paving. Use the boss's
// actual defensive property, including undead and ghost as distinct themes.
const elements = {
  neutral:['#ffca7a','#ffedbd','#a59e63','#41a6bb','#fff2cc','courses'],
  water:  ['#53cfff','#88deef','#257684','#1075aa','#b7eaff','rings'],
  earth:  ['#e4aa60','#f8d0a3','#968045','#379988','#ffe2a7','herring'],
  poison: ['#c6ff59','#b1dc97','#4d982e','#5f993f','#d1ffbb','hex'],
  fire:   ['#ff9955','#ff995b','#822136','#ff441b','#ffb77c','triangles'],
  wind:   ['#97f6d5','#bdf5ed','#5aa88c','#41c6cc','#d2fffe','herring'],
  ice:    ['#acf5ff','#cbf5ff','#92c8ed','#328cca','#cde7ff','triangles'],
  undead: ['#87d996','#9ebba5','#4c5660','#386f67','#d3e2b4','courses'],
  ghost:  ['#c9b2ff','#bdb8ed','#7361ac','#8b81cd','#deceff','rings'],
  holy:   ['#ffeb96','#fff1bd','#d39953','#7acacc','#fff1b6','hex'],
  shadow: ['#ce85ff','#785087','#3d224d','#5b3388','#d292e7','grid'],
};

export function blend(a,b,t) {
  return '#' + new Color(a).lerp(new Color(b),t).getHexString();
}

export function floorStyle(id) {
  const design = floorDesign(id);
  const [lamp,horizon,cover,pool,light,paving] = elements[design.property];
  return { ...design, lamp,horizon,cover,pool,light,paving };
}

export function masonryFor(id, look, realm) {
  const p = floorStyle(id);
  return {
    ...look, ...realm, timber:p.road==='bridge', lamp:p.lamp, glint:blend(p.lamp,p.sky,.32),
    trim:blend(realm.trim,p.lamp,.54), water:blend(realm.water,p.pool,.64),
    cloth:blend(realm.cloth,p.sky,.48), wall:blend(look.wall,p.sky,.25),
    stone:blend(look.stone,p.cover,.18), accent:blend(look.accent,p.lamp,.56),
  };
}
