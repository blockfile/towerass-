/** What the townsfolk wear. Only the warden is armed. */
const gear = (rarity, region) => ({ rarity, region, enhance: 0 });
export const DRESS = {
  warden: { armor: gear('rare', 'kings'), helmet: gear('rare', 'kings'), gloves: gear('rare', 'kings'), boots: gear('rare', 'kings'), weapon: gear('rare', 'kings') },
  smith: { gloves: gear('common', 'wastes'), boots: gear('common', 'wastes') },
  trader: { armor: gear('uncommon', 'forest'), boots: gear('uncommon', 'forest') },
  brewer: { armor: gear('uncommon', 'wastes'), gloves: gear('uncommon', 'wastes') },
  herald: { armor: gear('legendary', 'celestial'), gloves: gear('legendary', 'celestial') },
  keeper: { armor: gear('rare', 'abyss'), helmet: gear('rare', 'abyss'), gloves: gear('rare', 'abyss') },
};
