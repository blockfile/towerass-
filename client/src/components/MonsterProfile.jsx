import { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CLASSES, ELEMENTS, ENEMIES, FAVORED_SIZE, ITEM_TEMPLATES, SIZE_BONUS, SKILLS, floorOf,
  huntBonuses, monsterRank, propertyLabel, propertyName, propertyRate,
} from '@ascension/shared';
import { useMe } from '../lib/me.js';
import useFace from '../lib/useFace.js';
import { ElementIcon } from './icons.jsx';
import { Button, Dialog } from './ui.jsx';
import './monster-profile.css';

const rates = foe => Object.keys(ELEMENTS).map(id => [id, propertyRate(foe, id)]).sort((a, b) => b[1] - a[1]);
const names = list => list.map(([id, rate]) => ELEMENTS[id].name + ' ' + rate + '%').join(' · ');

export function PropertyTip({ foe }) {
  const list = rates(foe);
  return (
    <div className="grid gap-1">
      <strong className="text-gold">{propertyName(foe.race)} · {propertyLabel(foe)} · {propertyName(foe.size)}</strong>
      <span className="text-verdigris">{names(list.filter(([, n]) => n > 100)) || 'No elemental weaknesses'}</span>
      <span className="text-blood">{names(list.filter(([, n]) => n < 100))}</span>
    </div>
  );
}

function Entry({ foe }) {
  const image = useFace(foe.id);
  const { data: me } = useMe();
  const hero = me?.character;
  const { attacks, wards } = huntBonuses(hero?.stats?.cards ?? {});
  const race = attacks[foe.race];
  const ward = wards[foe.property];
  const weapon = hero?.items.find(i => i.equipped && i.slot === 'weapon');
  const element = hero && (weapon?.imprint || SKILLS[CLASSES[hero.classId].basic].element);
  const sizeBonus = weapon && FAVORED_SIZE[ITEM_TEMPLATES[weapon.templateId].weapon] === foe.size;
  return (
    <>
      <div className="monster-facts">
        {image && <img src={image} alt="" />}
        <div>
          <small>{monsterRank(foe)} · {propertyName(foe.race)} · {propertyName(foe.size)}</small>
          <h3>{foe.name}</h3>
          <strong>{propertyLabel(foe)}</strong>
          {foe.title && <span> · {foe.title}</span>}
        </div>
      </div>
      <div className="monster-rates" aria-label="Damage taken by element">
        {rates(foe).map(([id, n]) => (
          <div key={id} className={n > 100 ? 'weak' : n < 100 ? 'resists' : ''}>
            <ElementIcon id={id} className="size-4 shrink-0" />{ELEMENTS[id].name}
            <b>{n}%</b>
          </div>
        ))}
      </div>
      {element && <div className="monster-own">
        <ElementIcon id={element} />
        <span>Your basic attack · {ELEMENTS[element].name} <b>{propertyRate(foe, element)}%</b>
          {sizeBonus && <> · Size bonus <b>+{SIZE_BONUS}%</b></>}
        </span>
      </div>}
      {(race || ward) && <div className="mt-1 flex flex-wrap gap-x-3 text-sm font-semibold text-verdigris">
        {race && <span>Cards · +{race}% damage vs. {propertyName(foe.race)}</span>}
        {ward && <span>Cards · −{ward}% direct damage from {propertyName(foe.property)}</span>}
      </div>}
      <p className="mt-2 text-sm text-bone-dim">100% is normal damage before armor, cards and status effects. Change your weapon element at the Forge.</p>
    </>
  );
}

export default function MonsterProfile({ boss }) {
  const [selected, setSelected] = useState(null);
  const [best, rate] = rates(boss)[0];
  const ids = [boss.id, ...floorOf(boss.floorId).minions];
  const open = ids.includes(selected);
  const close = () => setSelected(null);
  return (
    <>
      <button type="button" className="monster-link" aria-haspopup="dialog" aria-label={'View weaknesses for ' + boss.name} onClick={() => setSelected(boss.id)}>
        <span>{propertyLabel(boss)}</span>
        {rate > 100 && <><ElementIcon id={best} className="size-4" />{ELEMENTS[best].name} {rate}%</>}
        {rate === 100 && 'View elements'}
        <b aria-hidden="true">›</b>
      </button>
      {open && createPortal(
        <Dialog open title="Enemy weaknesses" onClose={close} actions={<Button size="sm" onClick={close}>Close</Button>}>
          <div className="monster-tabs" role="group" aria-label="Choose enemy">
            {ids.map(id => <button key={id} type="button" onClick={() => setSelected(id)} aria-pressed={selected === id}>{ENEMIES[id].name}</button>)}
          </div>
          <Entry key={selected} foe={ENEMIES[selected]} />
        </Dialog>, document.body)}
    </>
  );
}
