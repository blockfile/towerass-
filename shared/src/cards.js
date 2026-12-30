import { propertyName } from './properties.js';
import { ENEMIES } from './foes.js';
import { floorOf, regionOf, TOP_FLOOR } from './floors.js';
import { ITEM_TEMPLATES } from './items.js';
import { VARIANT_HUNTS, VARIANT_CARD_RATE } from './discoveries.js';

export const CARD_COPY_LIMIT = 2;
export const RARE_LEADER_CARD_RATE = .0015;
const bossRates = { normal: .001, hard: .002, nightmare: .003, abyssal: .005, legendary: .01 };

// One definition per stable monster ID. @ marks amounts that scale with copies. The first drives the primary effect.
const recipes = {
  gatekeeper: ['weapon', 'Damage', 'Deal +@5% damage to bosses.'],
  cellarRat: ['weapon', 'Damage', 'Basic attacks deal +@5% damage to non-boss enemies.'],
  coldCandle: ['helmet', 'Mana', 'Passive mana regeneration +@6%.'],
  cisternHeart: ['armor', 'Defense', 'Max HP +@5%.'],
  cisternToad: ['boots', 'Movement and dodge', 'Move @6% faster while slowed.'],
  drainSnail: ['ring', 'Mana', 'After taking a direct hit, recover @2% of max mana. Once every 12 s.'],
  sergeantVane: ['weapon', 'Critical hits', 'Critical damage +@8 percentage points.'],
  footlocker: ['gloves', 'Damage', 'Your first basic attack after switching targets deals +@12% damage. Once every 5 s.'],
  barracksCrab: ['armor', 'Defense', 'Physical damage taken from non-boss enemies −@6%.'],
  colossus: ['weapon', 'Damage', 'Physical hits ignore @4% of enemy defense.'],
  golem: ['armor', 'Defense', 'After a parry, gain +@12% defense for 4 s.'],
  graveCrow: ['gloves', 'Critical hits', 'Critical chance +@3 percentage points against enemies below 25% HP.'],
  bellcap: ['helmet', 'Ailments', 'Stuns on you last @15% less time.'],
  lampkeeper: ['weapon', 'Ailments', 'Your burning effects deal +@12% damage.'],
  lampMoth: ['helmet', 'Movement and dodge', 'Perfect Dodge window +@6 ms.'],
  oilCan: ['gloves', 'Damage', 'Fire hits deal +@4% damage.'],
  broodmother: ['weapon', 'Ailments', 'Your poison deals +@15% damage.'],
  weaver: ['armor', 'Ailments', 'Poison on you lasts @20% less time.'],
  thornling: ['gloves', 'Ailments', 'Damage against bleeding targets +@3%.'],
  howlback: ['weapon', 'Critical hits', 'After a Perfect Dodge, gain +@6 percentage points of critical chance for 3 s.'],
  rootboar: ['boots', 'Defense', 'Damage taken from charges −@8%.'],
  woodEar: ['helmet', 'Ailments', 'Fear on you lasts @15% less time.'],
  antlerPriest: ['weapon', 'Healing and support', 'Healing you give +@8%.'],
  altarHare: ['boots', 'Movement and dodge', 'Dodge recharge time −@3%.'],
  antlerOffering: ['ring', 'Healing and support', 'Healing you receive +@4%.'],
  lastLantern: ['weapon', 'Attack and cast speed', 'Cast times −@8%.'],
  emptyWaders: ['weapon', 'Attack and cast speed', 'Attack speed +@4%.'],
  lampHeron: ['weapon', 'Damage', 'Ranged physical damage +@5%.'],
  eldergrove: ['armor', 'Healing and support', 'When your HP drops below 30%, gain a shield for @6% of max HP for 5 s. Once every 30 s.'],
  borneHive: ['gloves', 'Ailments', 'Damage against poisoned enemies +@3%.'],
  ringOwl: ['helmet', 'Attributes', 'INT +@3.'],
  sunder: ['weapon', 'Break and parry', 'Melee hits fill the Break bar @10% faster.'],
  welcomeMat: ['boots', 'Defense', 'After 2 s standing still, gain +@6% defense until you move.'],
  illFittingKey: ['weapon', 'Break and parry', 'Basic attacks fill the Break bar @6% faster.'],
  pilgrimKing: ['boots', 'Movement and dodge', 'After a Perfect Dodge, move @18% faster for 3 s.'],
  wrongSignpost: ['ring', 'Movement and dodge', 'After using a movement skill, gain +@8% move speed for 2 s.'],
  lostSandal: ['boots', 'Movement and dodge', 'Move speed +@3%.'],
  ashwing: ['weapon', 'Damage', 'Fire spells deal +@7% direct damage.'],
  graveKite: ['gloves', 'Damage', 'Physical hits from at least 8 m away deal +@4% damage.'],
  groundedCoffin: ['armor', 'Defense', 'Damage taken while stunned −@10%.'],
  tribune: ['weapon', 'Break and parry', 'Deal +@10% damage to broken enemies.'],
  peekingScales: ['helmet', 'Critical hits', 'Critical chance +@2 percentage points above 80% HP.'],
  pickledJury: ['armor', 'Ailments', 'Bleeding on you lasts @15% less time.'],
  marrowwyrm: ['weapon', 'Damage', 'Deal +@7% damage to enemies below 30% HP.'],
  sandcastle: ['armor', 'Defense', 'Defense +@4%.'],
  wishbone: ['ring', 'Attributes', 'LUK +@3.'],
  glasswright: ['weapon', 'Critical hits', 'Physical critical hits ignore @6% of enemy defense.'],
  hungryTongs: ['gloves', 'Attributes', 'STR +@3.'],
  misblownSwan: ['helmet', 'Mana', 'Mana cost of spells with a cast time −@4%.'],
  parchedOne: ['weapon', 'Mana', 'A Perfect Dodge restores @4% of max mana. Once every 6 s.'],
  runawayWaterskin: ['ring', 'Mana', 'Mana draughts restore an extra @5% of max mana.'],
  wellRope: ['boots', 'Healing and support', 'When an ally revives you, recover @10% of your max mana.'],
  warlordKesh: ['gloves', 'Healing and support', 'Party stat buffs you cast last @10% longer.'],
  beatenDrum: ['gloves', 'Attack and cast speed', 'After casting a party buff, gain +@6% attack speed for 5 s.'],
  tugOfWar: ['weapon', 'Break and parry', 'Shield bash fills the Break bar @12% faster.'],
  mesaQueen: ['weapon', 'Ailments', 'Your bleeding effects deal +@14% damage.'],
  nineHundredth: ['ring', 'Healing and support', 'When you revive an ally, they return with an extra @5% of max HP.'],
  organCactus: ['armor', 'Defense', 'Take @4% less direct damage while poisoned.'],
  embermaw: ['weapon', 'Damage', 'Deal +@6% damage to burning enemies.'],
  hungryTent: ['helmet', 'Defense', 'Damage from burning ticks −@10%.'],
  turnedWindsock: ['boots', 'Skills', 'Windstep lasts @0.6 s longer.'],
  tidewarden: ['weapon', 'Damage', 'Magic damage +@5%.'],
  slippedBuoy: ['boots', 'Movement and dodge', 'After a dodge, move @7% faster for 2 s.'],
  insideOutUmbrella: ['armor', 'Defense', 'Projectile damage taken −@4%.'],
  kindLight: ['weapon', 'Healing and support', 'Direct heals on allies below 40% HP restore @12% more HP.'],
  smilingShoal: ['ring', 'Healing and support', 'Your healing over time restores @4% more HP per tick.'],
  beckoningHand: ['gloves', 'Healing and support', 'Direct heals cast from at least 6 m away are @5% stronger.'],
  cantor: ['weapon', 'Healing and support', 'Song radius +@0.6 m.'],
  drownedMetronome: ['ring', 'Cooldowns', 'After a Perfect Dodge, the next skill used within 4 s has a @6% shorter cooldown.'],
  squeezebox: ['gloves', 'Healing and support', 'Songs you cast heal for @5% more.'],
  mudlark: ['weapon', 'Mana', 'Every fifth successful basic attack restores @1% of max mana. Once every 4 s.'],
  somebodysTeeth: ['weapon', 'Critical hits', 'Basic attack critical damage +@6 percentage points.'],
  lostLookout: ['helmet', 'Attributes', 'DEX +@3.'],
  anvilhead: ['weapon', 'Break and parry', 'A successful parry adds @5 Break to the attacker.'],
  needleInTheRed: ['ring', 'Critical hits', 'Critical damage +@6 percentage points while below half HP.'],
  sorryFish: ['boots', 'Defense', 'After a missed parry, take @6% less damage for 2 s.'],
  oysterEye: ['weapon', 'Damage', 'Deal +@6% damage while shielded.'],
  choker: ['ring', 'Ailments', 'Weaken on you lasts @15% less time.'],
  safecracker: ['gloves', 'Break and parry', 'Physical hits against broken enemies ignore @4% of defense.'],
  ladyUndine: ['weapon', 'Healing and support', 'Shields you grant absorb @9% more damage.'],
  loneCello: ['gloves', 'Healing and support', 'After starting a song, your next direct heal within 5 s is @6% stronger.'],
  wallflower: ['helmet', 'Mana', 'After 3 s without moving, passive mana regeneration rises by @10% until you move.'],
  kelpFather: ['armor', 'Healing and support', 'Shields you receive absorb @8% more damage.'],
  rayOfLight: ['weapon', 'Damage', 'Light damage +@5%.'],
  bellHermit: ['helmet', 'Defense', 'Damage from area attacks −@3%.'],
  longTeeth: ['weapon', 'Damage', 'Melee damage +@5%.'],
  missingStep: ['boots', 'Movement and dodge', 'After a parry, your next dodge within 4 s travels @0.5 m farther.'],
  eelBanister: ['gloves', 'Damage', 'Lightning hits deal +@4% damage.'],
  kingBelow: ['weapon', 'Break and parry', 'During the first 2 s of a Break, deal +@14% damage.'],
  puffedCourtier: ['ring', 'Attributes', 'VIT +@3.'],
  swornSwordfish: ['weapon', 'Skills', 'Riposte deals +@7% damage.'],
  rimefang: ['weapon', 'Damage', 'Ice damage +@6%.'],
  lastWord: ['weapon', 'Skills', 'Ice lance deals +@8% direct damage.'],
  lightSleeper: ['helmet', 'Ailments', 'For 8 s after a stun, new stuns on you last @20% less time.'],
  censor: ['helmet', 'Ailments', 'Stun and fear on you last @12% less time.'],
  countedSheep: ['helmet', 'Mana', 'Every fourth paid spell refunds @12% of its mana cost.'],
  tally: ['gloves', 'Break and parry', 'Every fifth successful basic attack builds @18% more Break.'],
  admiralHoar: ['weapon', 'Damage', 'Your projectiles deal +@6% damage at distances of 7 m or more.'],
  looseCannon: ['weapon', 'Skills', 'Split volley deals +@7% damage.'],
  tipOfTheIceberg: ['armor', 'Ailments', 'Slows on you last @18% less time.'],
  lateSelf: ['weapon', 'Attack and cast speed', 'After a Perfect Dodge, your next spell within 5 s casts @15% faster.'],
  pondSkater: ['boots', 'Movement and dodge', 'Dodge distance +@0.3 m.'],
  vainDaffodil: ['ring', 'Healing and support', 'Self-healing while below 40% HP +@5%.'],
  hallfather: ['armor', 'Defense', 'Defense +@10% below half HP.'],
  cavePainting: ['helmet', 'Attributes', 'STR and VIT +@2 each.'],
  mammothFlea: ['weapon', 'Damage', 'Basic attacks against enemies above 80% HP deal +@7% damage.'],
  avalanche: ['weapon', 'Break and parry', 'Your area skills fill the Break bar @10% faster.'],
  shushingMarmot: ['helmet', 'Ailments', 'Weaken reduces your damage by @20% less than usual.'],
  riderlessSledge: ['boots', 'Movement and dodge', 'Move @9% faster while above 90% HP.'],
  loomMother: ['ring', 'Ailments', 'After a cleanse removes an ailment from you, new ailments on you last @15% less time for 5 s.'],
  foxFire: ['weapon', 'Skills', 'Fire Bolt deals +@7% direct damage.'],
  stubbornKnot: ['armor', 'Healing and support', 'Shields on you last @0.5 s longer.'],
  bellringer: ['helmet', 'Cooldowns', 'Skill cooldowns −@4%.'],
  fiveMoreMinutes: ['ring', 'Mana', 'After 5 s without spending mana, restore @2% of max mana. Once every 12 s.'],
  eavesdropper: ['ring', 'Movement and dodge', 'When an ally revives you, move @15% faster for 5 s.'],
  skyrend: ['weapon', 'Critical hits', 'Ranged physical critical damage +@10 percentage points.'],
  lastGondola: ['boots', 'Movement and dodge', 'After a movement skill, your next dodge within 5 s recharges @8% faster.'],
  crowdedNest: ['gloves', 'Healing and support', 'After shielding another hero, gain a shield for @2% of max HP for 4 s. Once every 10 s.'],
  winterQueen: ['weapon', 'Damage', 'Deal +@7% damage to slowed or frozen targets.'],
  oneOfAKind: ['gloves', 'Damage', 'Area skills hitting exactly one enemy deal +@3% damage.'],
  lateSwallow: ['weapon', 'Movement and dodge', 'Hitting from at least 8 m away grants +@5% move speed for 2 s.'],
  noonday: ['weapon', 'Damage', 'While above 90% HP, deal +@5% damage.'],
  sundialShark: ['gloves', 'Attack and cast speed', 'Basic attacks are @4% faster while Focus is active.'],
  secondLunch: ['ring', 'Healing and support', 'Health draughts restore an extra @5% of max HP.'],
  gardener: ['weapon', 'Healing and support', 'Healing over time you apply restores @9% more HP per tick.'],
  moonMole: ['boots', 'Attributes', 'AGI +@3.'],
  gardenGnome: ['armor', 'Skills', 'Each Mana ward shield absorbs @7% more damage.'],
  orionHusk: ['weapon', 'Skills', 'Twin shot deals +@7% damage per arrow.'],
  twoStarDog: ['weapon', 'Attributes', 'DEX +@4.'],
  littleDipper: ['gloves', 'Mana', 'Twin shot costs @5% less mana.'],
  abbessNil: ['weapon', 'Healing and support', 'Convert @10% of excess healing into a 5 s shield, up to 8% of the recipient’s max HP.'],
  pew: ['armor', 'Defense', 'After 2 s without attacking, incoming damage falls by @3% until your next attack.'],
  churchMouse: ['helmet', 'Mana', 'Non-damaging skills cost @4% less mana.'],
  coalheart: ['weapon', 'Attack and cast speed', 'After using a fire skill, gain +@5% attack speed for 5 s.'],
  yardCat: ['boots', 'Critical hits', 'After dodging, your next basic attack within 3 s gains +@4 percentage points of critical chance.'],
  levelCrossing: ['gloves', 'Damage', 'Damage against enemies more than 5 m away +@3%.'],
  stoker: ['weapon', 'Skills', 'Starfall deals +@8% damage.'],
  headstrongBarrow: ['weapon', 'Break and parry', 'Blunt hits fill the Break bar @7% faster.'],
  strikeAnywhere: ['gloves', 'Ailments', 'Burning you inflict lasts @0.4 s longer.'],
  rubricant: ['weapon', 'Mana', 'A paid skill hitting exactly one enemy refunds @5% of its mana cost.'],
  proofreader: ['helmet', 'Attack and cast speed', 'Cast times −@3% while above half mana.'],
  pettyRuler: ['gloves', 'Healing and support', 'Targeted heals reach @0.5 m farther.'],
  stairWyrm: ['weapon', 'Movement and dodge', 'After a Perfect Dodge, recover @0.2 s of dodge recharge. Once every 5 s.'],
  restlessSpring: ['boots', 'Movement and dodge', 'After standing still for 2 s, move @10% faster for the next 2 s.'],
  droppedPiano: ['gloves', 'Break and parry', 'Area skills hitting at least three enemies add @3 Break per target.'],
  ninefold: ['weapon', 'Healing and support', 'After a perfect parry, songs you start within 5 s are @8% stronger.'],
  earlyBird: ['ring', 'Cooldowns', 'Your first paid skill in each room has a @12% shorter cooldown.'],
  bagpipeGoose: ['helmet', 'Skills', 'Hymn of valor costs @8% less mana.'],
  regentOfNothing: ['weapon', 'Damage', 'Skills with a base cost of at least 25 mana deal +@6% damage.'],
  cloudNine: ['ring', 'Movement and dodge', 'Perfect Dodge grants +@6% move speed for the duration of Focus.'],
  dustSheet: ['helmet', 'Defense', 'After a Perfect Dodge, take @5% less damage for 3 s.'],
  chamberlain: ['boots', 'Healing and support', 'Move @20% faster toward a downed ally within 10 m.'],
  carpetSnake: ['gloves', 'Damage', 'Physical hits from behind deal +@4% damage.'],
  silverBell: ['ring', 'Mana', 'A successful parry restores @2% of max mana. Once every 6 s.'],
  stamper: ['weapon', 'Cooldowns', 'Stat buffs have @8% shorter cooldowns.'],
  inkQuill: ['weapon', 'Skills', 'Arcane bolt deals +@7% damage.'],
  deadLetter: ['helmet', 'Mana', 'When an enemy interrupts your cast, recover @2% of max mana. Once every 15 s.'],
  goodBoy: ['armor', 'Ailments', 'Bleeding and poison on you last @12% less time.'],
  chewedSlipper: ['boots', 'Defense', 'Take @4% less damage for 1.5 s after a dodge.'],
  prizeRibbon: ['ring', 'Healing and support', 'When you revive someone, recover @4% of your own max HP.'],
  taster: ['weapon', 'Ailments', 'Your direct weapon hits deal +@7% damage to poisoned targets.'],
  sourGrape: ['armor', 'Ailments', 'Poison damage taken −@15%.'],
  sugarTongs: ['gloves', 'Mana', 'Direct healing skills cost @4% less mana.'],
  mintmaster: ['ring', 'Mana', 'Every fifth skill that spends mana refunds @25% of that skill’s cost.'],
  clippedPenny: ['weapon', 'Attributes', 'LUK +@4.'],
  countingFrame: ['weapon', 'Cooldowns', 'Every third paid skill has a @9% shorter cooldown.'],
  oathkeeper: ['weapon', 'Defense', 'A successful parry grants a shield for @3% of max HP for 4 s. Once every 8 s.'],
  brokenHilt: ['weapon', 'Damage', 'Blade damage +@4%.'],
  chainGlove: ['gloves', 'Break and parry', 'Parries build @8% more Break.'],
  greenPrince: ['weapon', 'Skills', 'Thorn snare and Briar maze deal +@9% damage per tick.'],
  gardenShears: ['gloves', 'Ailments', 'Poison you inflict lasts @0.4 s longer.'],
  runawayUrn: ['boots', 'Movement and dodge', 'When your HP falls below 30%, gain +@15% move speed for 4 s. Once every 20 s.'],
  eighthChair: ['ring', 'Healing and support', 'Your party stat buffs last @8% longer on other heroes.'],
  ballotBox: ['helmet', 'Mana', 'Mana costs −@3% while at least two allies are within 6 m.'],
  gossip: ['ring', 'Attack and cast speed', 'After receiving a buff from another player, cast @4% faster for 5 s.'],
  headsman: ['weapon', 'Critical hits', 'Critical damage +@16 percentage points against enemies below 30% HP.'],
  thornWhip: ['weapon', 'Skills', 'Rend deals +@8% direct damage.'],
  choppingBlock: ['armor', 'Break and parry', 'Taking a melee hit grants +@6% Break buildup for 4 s.'],
  kingAsh: ['weapon', 'Ailments', 'A burning target takes +@7% damage from your melee hits.'],
  oathCandle: ['helmet', 'Skills', 'Iron resolve costs @8% less mana.'],
  coalHog: ['armor', 'Defense', 'Take @5% less direct damage while burning.'],
  usher: ['weapon', 'Healing and support', 'Grants Call back at rank 1. Assign it in Skills and wield this weapon to cast. When you revive an ally, recover @8% of your max mana.'],
  velvetRope: ['boots', 'Healing and support', 'Take @8% less direct damage within 4 m of a fallen ally.'],
  queueJumper: ['boots', 'Movement and dodge', 'When an ally falls, recover @0.3 s of dodge recharge. Once every 15 s.'],
  nanny: ['weapon', 'Healing and support', 'Direct heals grant the target a shield for @6% of the HP actually restored, lasting 4 s.'],
  woodenDuck: ['armor', 'Ailments', 'Burn on you lasts @18% less time.'],
  musicBox: ['helmet', 'Skills', 'Hearthsong heals for @6% more.'],
  brushmarshal: ['weapon', 'Damage', 'Deal +@6% damage while a party stat buff is active on you.'],
  paintPot: ['ring', 'Healing and support', 'Giving a stat buff to a party member restores @2% of your max HP. Once per cast, every 15 s.'],
  toyCannon: ['weapon', 'Skills', 'Arrow rain deals +@7% damage.'],
  feathered: ['gloves', 'Healing and support', 'Buffs cast on one teammate reach @1.5 m farther.'],
  lostParcel: ['helmet', 'Mana', 'Casting a targeted buff on another hero refunds @6% of its cost.'],
  homingSeal: ['gloves', 'Damage', 'Projectiles deal +@3% damage within 4 m.'],
  insomniac: ['weapon', 'Skills', 'Mend restores @10% more HP to other heroes below 50% HP.'],
  hotWaterBottle: ['ring', 'Healing and support', 'Healing over time received +@6%.'],
  bedBug: ['weapon', 'Ailments', 'Direct hits against bleeding enemies deal +@4% damage.'],
  glassQueen: ['weapon', 'Damage', 'Spells with a base cast time of at least 0.5 s deal +@7% damage.'],
  crystalSwan: ['armor', 'Critical hits', 'After absorbing a hit with a shield, gain +@3 percentage points of critical chance for 4 s.'],
  chandelier: ['weapon', 'Skills', 'Arc lightning deals +@7% damage.'],
  paymaster: ['weapon', 'Mana', 'Every 100 mana spent in combat restores @4 mana. Excess spending carries over.'],
  tinPikeman: ['gloves', 'Break and parry', 'Melee hits within 2 m build +@5% more Break.'],
  emptyPurse: ['helmet', 'Mana', 'Below 20% mana, paid skills cost @5% less.'],
  jester: ['boots', 'Critical hits', 'After a Perfect Dodge, gain +@12 percentage points of critical damage for 4 s.'],
  bananaPeel: ['boots', 'Movement and dodge', 'Slows reduce your move speed by @15% less.'],
  prankJack: ['weapon', 'Skills', 'Fan of knives deals +@6% damage per knife.'],
  eleventh: ['weapon', 'Break and parry', 'Blunt attacks deal +@10% damage during Break.'],
  marbleNose: ['helmet', 'Defense', 'After taking a hit to HP, gain +@7% defense for 3 s.'],
  malletMite: ['gloves', 'Skills', 'Earthshaker fills the Break bar @8% faster.'],
  kingRain: ['weapon', 'Healing and support', 'Healing fields restore @10% more HP to allies inside.'],
  leakyPail: ['ring', 'Mana', 'Healing another hero below 30% HP restores @2% of your max mana. Once every 10 s.'],
  weatherVane: ['gloves', 'Attack and cast speed', 'After a lightning skill hits, cast @4% faster for 3 s.'],
  huntsman: ['weapon', 'Critical hits', 'Ranged physical hits gain +@4 percentage points of critical chance beyond 7 m.'],
  rabbitFoot: ['boots', 'Attributes', 'LUK and AGI +@2 each.'],
  hungryPlaque: ['weapon', 'Damage', 'Arrows deal +@5% damage to slowed enemies.'],
  archivist: ['helmet', 'Attack and cast speed', 'After a cast is interrupted by enemy damage, the next spell within 5 s casts @20% faster. Once every 12 s.'],
  blottedPage: ['helmet', 'Mana', 'Channeled spells cost @5% less mana.'],
  paperweight: ['armor', 'Defense', 'Take @4% less direct damage while casting.'],
  duchessCinder: ['weapon', 'Damage', 'Damage from fire skills against enemies under half HP +@8%.'],
  pensionBook: ['ring', 'Mana', 'Gain @3% of max mana when a room is cleared.'],
  chimneyImp: ['gloves', 'Skills', 'Cinderfield deals +@6% damage.'],
  chamberKnight: ['weapon', 'Break and parry', 'After a perfect parry, your next damaging skill within 4 s builds @25% more Break.'],
  waitingStool: ['boots', 'Healing and support', 'Heal @1% of max HP after standing still for 4 s in combat. Once every 12 s.'],
  cobwebMoth: ['gloves', 'Ailments', 'Slows you apply last @0.3 s longer.'],
  kingOfKings: ['weapon', 'Healing and support', 'While at least three allies are within 8 m, your heals and shields are @6% stronger.'],
  tributeChest: ['armor', 'Defense', 'When an ally within 5 m is below 30% HP, take @4% less damage.'],
  royalStandard: ['ring', 'Healing and support', 'When you cast a party stat buff, allies gain a shield for @2% of their max HP for 4 s. Once every 20 s.'],
  omission: ['weapon', 'Cooldowns', 'After 5 s without spending mana, your next paid skill has a @12% shorter cooldown.'],
  stairCrab: ['boots', 'Defense', 'When you lose a shield to damage, gain +@8% defense for 4 s.'],
  lostDigit: ['gloves', 'Attributes', 'DEX and AGI +@2 each.'],
  wrongDetail: ['weapon', 'Damage', 'Shadow damage +@6%.'],
  otherSock: ['boots', 'Movement and dodge', 'Move @5% faster below half mana.'],
  underBed: ['helmet', 'Ailments', 'Fear on you lasts @22% less time while below half HP.'],
  devourHour: ['weapon', 'Cooldowns', 'Skill cooldowns −@3%.'],
  secondHand: ['gloves', 'Attack and cast speed', 'After landing a basic attack, your next spell within 2 s casts @4% faster.'],
  oldMinute: ['ring', 'Mana', 'Every 30 s in combat, recover @4% of max mana.'],
  overtow: ['weapon', 'Defense', 'After taking a hit that removes at least 15% of max HP, gain a shield for @4% of max HP for 5 s. Once every 20 s.'],
  upsideDownAnchor: ['armor', 'Defense', 'Take @5% less damage while slowed.'],
  airBubble: ['boots', 'Healing and support', 'After leaving a healing field, keep +@6% received healing for 4 s.'],
  proof: ['weapon', 'Damage', 'The final hit of a multi-hit skill deals +@14% damage.'],
  unpairedBracket: ['helmet', 'Skills', 'Spellweave costs @6% less mana.'],
  divisionSign: ['gloves', 'Break and parry', 'Hits on enemies above 75% HP build @5% more Break.'],
  grandmother: ['armor', 'Healing and support', 'When an ally revives you, gain a shield for @12% of max HP for 6 s.'],
  threadbareBear: ['armor', 'Defense', 'Direct hits against you below 25% HP deal @5% less damage.'],
  knittingNest: ['ring', 'Healing and support', 'Renewal restores @6% more HP over its duration.'],
  hush: ['weapon', 'Skills', 'Smoke veil ambushes deal +@8% direct damage.'],
  fingerToLips: ['helmet', 'Mana', 'Attacks launched from hiding cost @7% less mana.'],
  muffledDrum: ['weapon', 'Healing and support', 'Songs you cast last @0.5 s longer.'],
  maybeTree: ['ring', 'Attributes', 'Gain +@5 STR while above half HP, or +5% defense at half HP or less.'],
  seedOfDoubt: ['gloves', 'Ailments', 'Deal +@3% damage to weakened enemies.'],
  emptyBark: ['armor', 'Defense', 'While you have no shield, gain +@3% defense.'],
  packOfOne: ['weapon', 'Damage', 'Every fourth successful basic attack adds a strike for @18% of the damage dealt to its main target.'],
  repeatingArrow: ['weapon', 'Skills', 'Quick arrow deals +@6% damage.'],
  howlHollow: ['helmet', 'Skills', 'War cry lasts @1 s longer.'],
  firstAscender: ['weapon', 'Attack and cast speed', 'While Focus is active, move and attack @6% faster.'],
  trailMarker: ['gloves', 'Healing and support', 'Healing an ally at least 8 m away grants them +@8% move speed for 3 s.'],
  abandonedBoot: ['boots', 'Movement and dodge', 'After losing HP to a direct hit, move @9% faster for 2 s. Once every 6 s.'],
  fifthCorner: ['weapon', 'Damage', 'Attacks from behind deal +@7% damage.'],
  crookedAngle: ['weapon', 'Skills', 'Shadowstep deals +@8% damage.'],
  roundingError: ['ring', 'Critical hits', 'When above 75% mana, gain +@2 percentage points of critical chance.'],
  cartographer: ['gloves', 'Skills', 'Damaging fields you place have +@0.4 m radius.'],
  foldingCoast: ['boots', 'Movement and dodge', 'Dodge recharge time −@5% while below half HP.'],
  northNeedle: ['weapon', 'Critical hits', 'After switching targets, gain +@2 percentage points of critical chance for 4 s.'],
  sorrowEngine: ['weapon', 'Ailments', 'Deal +@2% direct damage per damaging ailment on the target. Count up to three.'],
  rustedTap: ['helmet', 'Mana', 'While afflicted by poison, bleeding or burn, passive mana regeneration rises by @10%.'],
  springHeel: ['boots', 'Movement and dodge', 'The first dodge in each room recharges @15% faster.'],
  farSide: ['weapon', 'Skills', 'Moonless night deals +@9% damage.'],
  smallTide: ['gloves', 'Healing and support', 'Shields you give to others below half HP absorb @6% more damage.'],
  crescentBite: ['weapon', 'Critical hits', 'Melee critical damage +@7 percentage points.'],
  finalVerdict: ['weapon', 'Damage', 'Your first damaging skill during each Break deals +@16% damage.'],
  looseEnd: ['gloves', 'Mana', 'The hit that triggers a Break restores @2% of your max mana.'],
  lastCurtain: ['boots', 'Defense', 'After Focus ends, take @4% less damage for 3 s.'],
  sunSwallower: ['weapon', 'Damage', 'The first hit of each fire spell deals +@10% damage.'],
  burntToast: ['armor', 'Ailments', 'Burn damage taken while below half HP −@18%.'],
  daylightThief: ['gloves', 'Mana', 'A light skill that hits at least two enemies refunds @8% of its mana cost.'],
  gravity: ['weapon', 'Break and parry', 'Your channeled spells build +@14% more Break.'],
  fallingStar: ['weapon', 'Skills', 'Cataclysm deals +@7% damage.'],
  ballAndChain: ['armor', 'Defense', 'Take @4% less damage from melee hits.'],
  legion: ['weapon', 'Healing and support', 'Allies in your songs receive +@4% healing.'],
  pitchPipe: ['gloves', 'Skills', 'Dissonance deals +@6% damage.'],
  chorusLine: ['helmet', 'Mana', 'Your songs cost @5% less mana.'],
  secondGatekeeper: ['weapon', 'Defense', 'Take @5% less damage from bosses.'],
  doorstop: ['boots', 'Movement and dodge', 'A successful parry makes dodge charges recover @6% faster for 4 s.'],
  peephole: ['gloves', 'Critical hits', 'Ranged physical hits gain +@2 percentage points of critical chance while shielded.'],
  victorious: ['weapon', 'Critical hits', 'After a perfect parry, your next damaging skill within 4 s gains +@20 percentage points of critical damage.'],
  shardSkater: ['boots', 'Movement and dodge', 'Move @5% faster while shielded.'],
  polishingCloth: ['helmet', 'Attributes', 'All six attributes +@1.'],
  lastFlame: ['weapon', 'Ailments', 'Your first hit from hiding inflicts a bleed for @12% of that hit’s damage over 4 s.'],
  wickWorm: ['helmet', 'Mana', 'Fire spells cost @4% less mana.'],
  oilSlick: ['gloves', 'Damage', 'Spells deal +@3% damage against burning targets.'],
  draughtsman: ['weapon', 'Skills', 'Channeling spells deal +@6% damage after their first second.'],
  inkSpill: ['gloves', 'Skills', 'Venom cloud deals +@6% damage.'],
  foldedPlan: ['helmet', 'Mana', 'Spells with a base cost of at least 30 mana cost @5% less.'],
  firstVoice: ['weapon', 'Healing and support', 'Casting a direct heal on another hero also heals you for @8% of the HP restored.'],
  echoSeed: ['ring', 'Healing and support', 'A direct heal on you grants +@4% healing received for 3 s.'],
  hollowReed: ['gloves', 'Skills', 'Struck chord deals +@7% damage.'],
  penultimate: ['weapon', 'Attack and cast speed', 'After standing still for 2 s, cast times fall by @12% until you move.'],
  bentCane: ['boots', 'Defense', 'While moving, take @3% less projectile damage.'],
  spareStep: ['boots', 'Movement and dodge', 'After a perfect parry, recover @0.3 s of dodge recharge. Once every 10 s.'],
  theAscendant: ['weapon', 'Damage', 'While Focus is active, deal +@7% damage.'],
  lastSeal: ['ring', 'Healing and support', 'After a boss enters Break, your next direct heal within 4 s is @12% stronger.'],
  firstStone: ['armor', 'Break and parry', 'The first hit you land on a boss adds @6 Break. Once per room.'],
};

// Independent secondary effects for endgame weapons. Resolve the copy count
// from the same folded values as the primary effect.
const secondary = {
  gravity: [10, 'Cast times −@%.'],
  firstVoice: [10, '+@% healing.'],
  theAscendant: [8, '+@% damage to bosses.'],
};
for (const [id, [bonus, text]] of Object.entries(secondary)) recipes[id][2] += ' ' + text.replace('@', '@' + bonus);

export function secondaryBonus(values, id) {
  if (!values?.[id] || !Object.hasOwn(secondary, id)) return 0;
  return secondary[id][0] * (values[id] / CARD_DEFS[id].value);
}

// One unique card per monster. The hunt bonus is added to the existing card, including
// copies already owned. Source floor sets strength and the original socket still applies.
const hunt = {};
for (const [race, ids] of Object.entries({
  humanoid: ['rubricant', 'firstAscender'], beast: ['howlback', 'packOfOne'],
  undead: ['sergeantVane', 'legion'], demon: ['sunder', 'fifthCorner'],
  dragon: ['skyrend', 'sunSwallower'], plant: ['greenPrince', 'seedOfDoubt'],
  aquatic: ['anvilhead', 'smallTide'], construct: ['colossus', 'sorrowEngine'],
  spirit: ['lastLantern', 'hush'], celestial: ['noonday', 'finalVerdict'],
})) for (const id of ids) hunt[id] = { race };
for (const [property, ids] of Object.entries({
  neutral: ['footlocker', 'lastSeal'], water: ['kelpFather', 'foldingCoast'],
  earth: ['golem', 'emptyBark'], poison: ['weaver', 'inkSpill'],
  undead: ['groundedCoffin', 'abandonedBoot'], wind: ['insideOutUmbrella', 'pitchPipe'],
  ice: ['tipOfTheIceberg', 'grandmother'], holy: ['pew', 'polishingCloth'],
  shadow: ['goodBoy', 'fingerToLips'], fire: ['coalHog', 'burntToast'],
  ghost: ['dustSheet', 'threadbareBear'],
})) for (const id of ids) hunt[id] = { property };

export const huntStrength = floor => floor >= 91 ? 10 : floor >= 81 ? 8 : floor >= 41 ? 5 : 3;
export const HUNT_CAP = 20;
for (const [id, perk] of Object.entries(hunt)) {
  const bonus = huntStrength(ENEMIES[id].floorId);
  recipes[id][2] += perk.race
    ? ` +@${bonus}% damage vs. ${propertyName(perk.race)}.`
    : ` Take @${bonus}% less direct damage from ${propertyName(perk.property)} enemies.`;
}

const visitors = Object.fromEntries(Object.values(VARIANT_HUNTS).map(hunt => [hunt.id, hunt]));
for (const { id, slot, stats, value } of Object.values(visitors)) {
  recipes[id] = [slot, 'Attributes', `${stats.map(s => s.toUpperCase()).join(' and ')} +@${value}.`];
}

export const CARD_DEFS = Object.freeze(Object.fromEntries(Object.entries(recipes).map(([id, [slot, family, pattern]]) => {
  const visitor = visitors[id];
  const { floorId: floor, name, rank } = ENEMIES[visitor?.base ?? id];
  const value = Number(pattern.match(/@(\d+(?:\.\d+)?)/)[1]);
  const card = { id, name, floor, room: floorOf(floor).name, region: regionOf(floor).name, rank: rank === 'boss' ? 'Boss' : 'Monster', hunt: hunt[id], slot, family, value, effect: pattern.replaceAll('@', '') };
  if (visitor) Object.assign(card, { name: visitor.name, rank: 'Variant', base: visitor.base });
  return [id, card];
})));

export function cardText(id, copies = 1) {
  if (!Object.hasOwn(CARD_DEFS, id)) return '';
  const card = CARD_DEFS[id];
  const n = card.slot === 'weapon' && copies >= CARD_COPY_LIMIT ? CARD_COPY_LIMIT : 1;
  return recipes[id][2].replace(/@(\d+(?:\.\d+)?)/g, (_, amount) => String(Number(amount) * n));
}

/** Fold socket counts once on entry, including a weapon's second copy. */
export function huntBonuses(values) {
  const attacks = {}, wards = {};
  for (const [id, value] of Object.entries(values)) {
    const perk = hunt[id];
    if (!perk) continue;
    const { floor, value: perCopy } = CARD_DEFS[id];
    const n = huntStrength(floor) * (value / perCopy);
    const group = perk.race ? attacks : wards;
    const key = perk.race ?? perk.property;
    group[key] = Math.min(HUNT_CAP, (group[key] ?? 0) + n);
  }
  return { attacks, wards };
}

export function cardChance(id, difficultyId, rareLeader = false) {
  if (!Object.hasOwn(CARD_DEFS, id) || !Object.hasOwn(bossRates, difficultyId)) return 0;
  const card = CARD_DEFS[id];
  if (card.rank === 'Variant') return VARIANT_CARD_RATE;
  if (card.rank === 'Boss') return bossRates[difficultyId];
  return rareLeader && card.floor < TOP_FLOOR ? RARE_LEADER_CARD_RATE : .0003;
}

export const MAX_WEAPON_SOCKETS = 3;

// A weapon starts with one to three sockets. Enhancing and changing rarity
// preserve its capacity. The smith can open the remaining sockets separately.
export function cardCapacity(item) {
  const template = ITEM_TEMPLATES[item?.templateId];
  if (!template) return 0;
  if (template.slot === 'weapon') {
    const base = { atk: 1, speed: 2, crit: 3 }[template.lean];
    const extra = Number.isInteger(item.extraSockets) ? Math.max(0, item.extraSockets) : 0;
    return Math.min(MAX_WEAPON_SOCKETS, base + extra);
  }
  return ['helmet', 'armor', 'boots', 'gloves', 'ring'].includes(template.slot) ? 1 : 0;
}

/** One permanent socket per purchase. The first upgrade uses early-floor materials. */
export function socketCost(item) {
  if (ITEM_TEMPLATES[item?.templateId]?.slot !== 'weapon') return null;
  switch (cardCapacity(item)) {
    case 1: return { gold: 250 + 10 * item.level, materials: { ember: 12 } };
    case 2: return { gold: 750 + 25 * item.level, materials: { resin: 8, core: 2 } };
    default: return null;
  }
}

export const cardRemovalCost = item => ({ gold: 50 + 5 * item.level, core: 1 });

// Fold once per loadout. Only the amount scales, never trigger frequency.
export function cardValues(items = []) {
  const values = {};
  for (const item of items) {
    if (!item.cards?.length) continue;
    const slot = ITEM_TEMPLATES[item.templateId]?.slot;
    const counts = new Map();
    for (const id of item.cards.slice(0, cardCapacity(item))) {
      if (!Object.hasOwn(CARD_DEFS, id) || CARD_DEFS[id].slot !== slot) continue;
      const count = Math.min(CARD_COPY_LIMIT, (counts.get(id) ?? 0) + 1);
      counts.set(id, count);
      values[id] = count * CARD_DEFS[id].value;
    }
  }
  return values;
}
