import { RARITIES, dropChances, findChances, rarityOf } from '@ascension/shared';
import { percent } from '../lib/format.js';
import { rarityColor } from './ItemCard.jsx';

/** What a find on this floor can be, in percent, each in the colour of its rarity. The server rolls the same numbers. */
export function DropChances({ floorId, difficultyId }) {
  const chances = dropChances(floorId, difficultyId);
  return (
    <div className="fd-drops">
      <div aria-hidden="true">
        {chances.map(({ id, pct }) => <i key={id} style={{ background: rarityColor(id), flexGrow: pct }} />)}
      </div>
      <ul aria-label="Rarity of a piece found here">
        {chances.map(({ id, pct }) => (
          <li key={id} style={{ color: rarityColor(id) }}>{rarityOf(id).name} <strong>{percent(pct)}</strong></li>
        ))}
      </ul>
    </div>
  );
}

/** "83% of wins bring a piece to wear, 15% the relic of the boss." The first number includes the second. */
export function findWords(difficultyId) {
  const { any, relic } = findChances(difficultyId);
  return `${percent(any)} of wins bring a piece to wear, ${percent(relic)} the relic of the boss.`;
}

const KINDS = [['find', 'Any piece'], ['relic', 'The relic'], ['first', 'First clear']];
/** The same for everything a win can bring: any piece, the relic, and the gift of a first clear. */
export function DropTable({ floorId, difficultyId }) {
  const rows = Object.fromEntries(KINDS.map(([kind]) => [kind, dropChances(floorId, difficultyId, kind)]));
  return (
    <table className="drop-table">
      <thead><tr><td />{KINDS.map(([kind, name]) => <th key={kind} scope="col">{name}</th>)}</tr></thead>
      <tbody>
        {RARITIES.filter(({ id }) => rows.find.some((r) => r.id === id)).map(({ id, name }) => (
          <tr key={id}>
            <th scope="row" style={{ color: rarityColor(id) }}>{name}</th>
            {KINDS.map(([kind]) => {
              const row = rows[kind].find((r) => r.id === id);
              return <td key={kind}>{row ? percent(row.pct) : <span className="text-dusk-300">never</span>}</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
