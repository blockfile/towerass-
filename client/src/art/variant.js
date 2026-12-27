import { rarityRank } from '@ascension/shared';

// Common and unspecified previews use the original template artwork.
export const variantKey = (id, rarity) => rarityRank(rarity) > 0 ? id + '.' + rarity : null;
export const variantFile = key => 'gear/' + key + '.webp';
