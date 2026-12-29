import { Router } from 'express';
import { z } from 'zod';
import { CARD_DEFS, CLASSES, MARKET, MARKET_KINDS, MARKET_SORTS, MATERIAL_IDS, POTION_IDS, RARITY_IDS, SLOT_IDS } from '@ascension/shared';
import { body, marketLimit, marketSearchLimit, objectId, query } from '../middleware/index.js';
import { browse, buy, cancel, list, markSeen, mine, reprice, worth } from '../services/market.js';

// No piece has level 0, so that is the same as no limit.
const level = z.string().regex(/^\d{1,3}$/, 'Levels are whole numbers.').transform((v) => Number(v) || undefined).optional();
const yes = z.enum(['1', '0']).optional().transform((v) => v === '1');
const search = z.object({
  kind: z.enum(MARKET_KINDS).optional(),
  slot: z.enum(SLOT_IDS).optional(),
  rank: z.enum(['Boss', 'Monster', 'Variant']).optional(),
  weapon: z.enum(Object.values(CLASSES).map((c) => c.weapon)).optional(),
  rarity: z.enum(RARITY_IDS).optional(),
  min: level,
  max: level,
  q: z.string().trim().max(40, 'Use at most 40 characters.').optional(),
  seller: z.string().trim().min(1).max(40).optional(),
  fits: yes,
  pay: yes,
  sort: z.enum(MARKET_SORTS).default('new'),
  after: z.string().regex(/^-?\d{1,15}(\.\d{1,20})?_[0-9a-f]{24}$/, 'That place in the list is unknown.').optional(),
});

const thing = z.enum([...MATERIAL_IDS, ...POTION_IDS, ...Object.keys(CARD_DEFS)], 'Choose what to sell.');
const priceRule = `Ask for a whole number from 1 to ${MARKET.maxPrice.toLocaleString('en-US')}.`;
const price = z.number(priceRule).int(priceRule).min(1, priceRule).max(MARKET.maxPrice, priceRule);
const countRule = 'Choose how many to sell.';
const offer = z.union([
  z.strictObject({ itemId: objectId, price }),
  z.strictObject({ thing, count: z.number(countRule).int(countRule).min(1, countRule).max(1e9, countRule), price }),
]);
const listingId = objectId;

/** `change` runs a change and answers with the hero as it is afterwards: see index.js. */
export function marketRoutes({ live, change }) {
  const r = Router();
  r.get('/{*all}', marketSearchLimit);
  r.get('/', query(search), async (req, res) => res.json(await browse(req.characterId, req.input)));
  r.get('/mine', async (req, res) => res.json(await mine(req.characterId)));
  r.get('/worth', query(z.union([z.strictObject({ item: objectId }), z.strictObject({ thing })])), async (req, res) => res.json(await worth(req.characterId, req.input)));

  const post = (path, schema, run) => r.post(path, marketLimit, body(schema), change(run));
  post('/list', offer, list);
  post('/reprice', z.object({ listingId, price }), reprice);
  post('/cancel', z.object({ listingId }), cancel);
  post('/buy', z.object({ listingId, price: z.number().int().min(1) }), async (characterId, input) => {
    const { listing, sold } = await buy(characterId, input);
    if (sold) live.sold(sold);
    return { listing };
  });
  post('/seen', z.object({ newest: objectId }), markSeen);
  return r;
}
