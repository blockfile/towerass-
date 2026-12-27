import { DIFFICULTIES, FINE_FLOOR, repeatDrops, RARITIES, dropChances, findChances, rarityOf } from '@ascension/shared';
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

/** "83% of wins bring a gear drop, 15% the relic of the boss." The first number includes the second. */
export function findWords(difficultyId) {
  const { any, relic } = findChances(difficultyId);
  return `${percent(any)} of wins bring a gear drop, ${percent(relic)} the relic of the boss.`;
}

export function FarmingOdds({ floorId, difficultyId }) {
  return (
    <details className="farming-odds">
      <summary>Compare repeat drops</summary>
      <table>
        <thead><tr><th>Difficulty</th><th>Item Lv.</th><th>Gear</th><th>Relic</th>{floorId >= FINE_FLOOR && <th>Legendary</th>}</tr></thead>
        <tbody>
          {DIFFICULTIES.map(({ id, name, itemLevel }) => {
            const odds = repeatDrops(floorId, id);
            return (
              <tr key={id} aria-current={id === difficultyId}>
                <th scope="row">{name}</th><td>{floorId + itemLevel}</td>
                <td>{percent(odds.any)}</td><td>{percent(odds.relic)}</td>
                {floorId >= FINE_FLOOR && <td>{percent(odds.legendary)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>Per eligible win, before crown bonuses. Gear includes relics.{floorId >= FINE_FLOOR && ' Legendary includes gear and relics of Legendary rarity.'}</p>
    </details>
  );
}

const KINDS = [['find', 'Regular gear'], ['relic', 'The relic'], ['first', 'First clear']];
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
