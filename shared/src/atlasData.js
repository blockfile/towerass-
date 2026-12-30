// Trails and landmarks from the dungeon atlas. Each two-digit point is an
// east/north grid coordinate. The first path is the spine and every following
// path connects back to it. Entries are indexed by floor number minus one.
export const ATLAS = [
  // 1 · The Threshold
  { site: "The split portcullis", roads: "0151537393 5133366653", foe: "The Tollman" },
  // 2 · The Drowned Cistern
  { site: "The reservoir rim", roads: "1040809396461603 40725446", foe: "Sluice Eel" },
  // 3 · The Sunken Barracks
  { site: "The flooded parade square", roads: "0603014153639694 03558663", foe: "The Roll Caller" },
  // 4 · Colossus Court
  { site: "The leaning cairn", roads: "2040446474849690 44240406166664", foe: "Pallbearer" },
  // 5 · Stair of Cold Lamps
  { site: "The wick stair", roads: "10606323266696 10315163", foe: "Wick Thief" },
  // 6 · Weaver’s Hollow
  { site: "The great spindle", roads: "031143657693 11417393 436373", foe: "Brood Widow" },
  // 7 · The Whispering Mile
  { site: "The echo ravine", roads: "15344361728595 3401114161", foe: "Hollow Hound" },
  // 8 · Shrine of Antlers
  { site: "The missing moon", roads: "4043231646768380 236483", foe: "Pale Hart" },
  // 9 · Where Lanterns Drown
  { site: "The last ferry", roads: "0104346164849692 34668684", foe: "The Ferryman" },
  // 10 · Heart of the Eldergrove
  { site: "Heartwood spiral", roads: "3040608096161474714143 6071", foe: "Root Eater" },
  // 11 · The Red Door
  { site: "The rust cleft", roads: "0525434060828595 25467282", foe: "Rust Herald" },
  // 12 · Pilgrim’s Mistake
  { site: "The bone road", roads: "0252728696 522516465686 52107172", foe: "False Guide" },
  // 13 · Kite Graves
  { site: "The kite anchorage", roads: "022445647293 022141718193", foe: "Sky Mourner" },
  // 14 · The Salt Tribunal
  { site: "The dry scales", roads: "004043739396 432325457573", foe: "Salt Bailiff" },
  // 15 · Marrow Dunes
  { site: "The giant rib cage", roads: "051343838595 13406183 4325466583", foe: "Marrow Jackal" },
  // 16 · The Glass Furnace
  { site: "The burning lens", roads: "01505222668696 52828486", foe: "Prism Beetle" },
  // 17 · Thirst
  { site: "The winding queue", roads: "001014747242414090 14769690", foe: "Water Broker" },
  // 18 · Banner Field
  { site: "The contested standard", roads: "0113437395 1316467673 1310407073", foe: "Standard Bearer" },
  // 19 · The Hollow Mesa
  { site: "The singing chimney", roads: "20406093966646362404 60634224", foe: "Stone Piper" },
  // 20 · Throat of the Wastes
  { site: "The breathing gorge", roads: "002144677493 21407193", foe: "Cinder Maw" },
  // 21 · The Tide Gate
  { site: "The double lock", roads: "011151557595 1133164655", foe: "Flood Warden" },
  // 22 · Lantern Trench
  { site: "The angler trench", roads: "04142250708595 1426568685", foe: "Lure Mother" },
  // 23 · The Choir Below
  { site: "The pipe organ", roads: "404224264666646282 2464", foe: "Pipe Keeper" },
  // 24 · Mudlark Market
  { site: "The floating exchange", roads: "0121538396 2104467683 53618183", foe: "The Dredger" },
  // 25 · The Pressure Halls
  { site: "The piston nave", roads: "06264240808494 26668684", foe: "Ram Keeper" },
  // 26 · Pearl Vault
  { site: "The nacre shell", roads: "052543638595 253141718363", foe: "Pearl Diver" },
  // 27 · The Drowned Court
  { site: "The sunken ballroom", roads: "022242447494 22254574 427294", foe: "Waltz Master" },
  // 28 · Kelp Cathedral
  { site: "The kelp cloister", roads: "4043111546769383 437383", foe: "Reef Cantor" },
  // 29 · The Eel Stair
  { site: "The electric cascade", roads: "0106262363669690 23618190", foe: "Coil Ray" },
  // 30 · Throne of the Deep
  { site: "The whale arch", roads: "03437396948030 43714130", foe: "Barnacle Knight" },
  // 31 · First Frost
  { site: "The frost line", roads: "102242658595 22064665", foe: "Rime Stalker" },
  // 32 · The White Census
  { site: "The counting gates", roads: "060141458596 41607185", foe: "White Auditor" },
  // 33 · Icebound Fleet
  { site: "The stranded flagship", roads: "01313464748191 310516467674 646081", foe: "Keelbreaker" },
  // 34 · The Mirror Lake
  { site: "The late reflection", roads: "0212448696 12408186 4481", foe: "Echo Skater" },
  // 35 · Mammoth Halls
  { site: "The tusk colonnade", roads: "203343638690 3305064663", foe: "Tusk Carver" },
  // 36 · The Quiet Avalanche
  { site: "The halted slide", roads: "05154161648496 15466664", foe: "Avalanche Ram" },
  // 37 · Aurora Loom
  { site: "The sky loom", roads: "0024647495 2431618374 24466664", foe: "Thread Cutter" },
  // 38 · The Frozen Bell
  { site: "The hanging note", roads: "40422666828496 42446482", foe: "Silent Sexton" },
  // 39 · Shiverglass Peak
  { site: "The split summit", roads: "00124253758596 125685 42709085", foe: "Shard Drake" },
  // 40 · The Winter Seat
  { site: "The season dial", roads: "01214464768696 2160818364", foe: "Summer Stag" },
  // 41 · The Broken Meridian
  { site: "The double sundial", roads: "0345537193 0316265653 53307071", foe: "Noon Keeper" },
  // 42 · Garden of Small Moons
  { site: "The orbit garden", roads: "0230457684 3040709284 4570", foe: "Moon Shepherd" },
  // 43 · Hall of Constellations
  { site: "The hunter’s belt", roads: "021233637593 33165675 33518093", foe: "Star Hound" },
  // 44 · The Weightless Chapel
  { site: "The floating pews", roads: "030656537393 031141714353", foe: "Anchor Monk" },
  // 45 · Comet Yard
  { site: "The comet cranes", roads: "203163738696 3114467663 73809096", foe: "Ash Pilot" },
  // 46 · The Unfinished Star
  { site: "The open crucible", roads: "061443718396 14104043 43668683", foe: "Bellows Giant" },
  // 47 · Scriptorium of Light
  { site: "The illuminated page", roads: "0121244464768696 24460601 64407196", foe: "Ink Saint" },
  // 48 · The Falling Stair
  { site: "The descending chain", roads: "0626666343418191 26020141 668681", foe: "Chain Serpent" },
  // 49 · Choir of Wings
  { site: "The nine perches", roads: "0343739096 0316467673 0310407073", foe: "Flightless Herald" },
  // 50 · The Vacant Heaven
  { site: "The empty dais", roads: "4053638596 531303264685", foe: "Regent’s Shadow" },
  // 51 · The Long Carpet
  { site: "The rolling carpet", roads: "015153739395 0114466473 51606173", foe: "Carpet Winder" },
  // 52 · Hall of Petitions
  { site: "The filing spiral", roads: "012141616646262343 4143 61818666", foe: "Red Clerk" },
  // 53 · The Dog Gallery
  { site: "The kennel wall", roads: "06032646438191 03407181", foe: "Bone Trainer" },
  // 54 · The Poisoned Table
  { site: "The banquet hall", roads: "011343638595 13466685 13406063", foe: "Copper Chef" },
  // 55 · The Mint
  { site: "The great stamping press", roads: "0313437393 13164643 43407073 43768673", foe: "Assay Warden" },
  // 56 · The Armory of Vows
  { site: "The sword racks", roads: "153545428296 3512116142", foe: "Broken Squire" },
  // 57 · Hedge of Heirs
  { site: "The living hedge", roads: "010626232161648494 26466664 23434464", foe: "Shear Knight" },
  // 58 · The Whisper Council
  { site: "The absent chair", roads: "03143666748393 14316183 36637374", foe: "Wax Councillor" },
  // 59 · The Executioner’s Garden
  { site: "The gallows garden", roads: "101344646695 1320608464 4466", foe: "Rose Widow" },
  // 60 · Throne of Ash
  { site: "The cinder court", roads: "0141818696 413443467686", foe: "Coal Marshal" },
  // 61 · The Queue of Ghosts
  { site: "The numbered quay", roads: "00063633538191 00306081 33668681", foe: "Ticket Collector" },
  // 62 · The Clockwork Nursery
  { site: "The nursery train", roads: "031143768695 43164676 43709095", foe: "Tin General" },
  // 63 · The Painted Battle
  { site: "The moving mural", roads: "011424448496 24668684 44417184", foe: "Pigment Captain" },
  // 64 · The Dovecote
  { site: "The carrier lofts", roads: "012325656393 236163 25668665", foe: "Black Courier" },
  // 65 · The Sleepless Ward
  { site: "The night rounds", roads: "06034341718196 0316467681 436371", foe: "Glass Orderly" },
  // 66 · The Glass Queen’s Hall
  { site: "The crystal fan", roads: "4051648695 5113264664 518095", foe: "Crystal Duellist" },
  // 67 · The Unpaid Army
  { site: "The arrears camp", roads: "0023438386 0006266643 43809083", foe: "Quartermaster" },
  // 68 · The Laughing Gate
  { site: "The grinning arch", roads: "0314416193 14366693 41608161", foe: "Laughing Fool" },
  // 69 · The Broken Dynasty
  { site: "The eleven busts", roads: "016164242696 011526 648496", foe: "False Heir" },
  // 70 · Throne of Rain
  { site: "The roofless palace", roads: "0603436396 0320507063 43466663", foe: "Rain Mason" },
  // 71 · The Trophy Hall
  { site: "The empty plaque", roads: "0343646696 431121618164 649396", foe: "Mounted Beast" },
  // 72 · The Sealed Archive
  { site: "The erased archive", roads: "002042468696 2004143442 428186", foe: "Errata Wraith" },
  // 73 · The Dragon’s Pension
  { site: "The pension vault", roads: "013363868191 01166686 33116181", foe: "Hoard Knight" },
  // 74 · The Antechamber
  { site: "The waiting line", roads: "102442608195 2436567681", foe: "Impatient Page" },
  // 75 · Throne of Thrones
  { site: "The crown stair", roads: "4043668696 431303164666 438386", foe: "Crown Porter" },
  // 76 · The Missing Floor
  { site: "The absent span", roads: "01336395 3316467663 33406063", foe: "Missing Mason" },
  // 77 · A Room, Remembered
  { site: "The two parlours", roads: "001343738696 1316467673 43116173", foe: "The Tenant" },
  // 78 · The Teeth of the Hour
  { site: "The broken escapement", roads: "02244060638396 24466663 608083", foe: "Minute Hand" },
  // 79 · The Inverted Sea
  { site: "The ceiling tide", roads: "0313457593 132160808393", foe: "Sky Ray" },
  // 80 · The Theorem
  { site: "The broken triangle", roads: "001346737090 136073 46768673", foe: "The Counterexample" },
  // 81 · Grandmother Dark
  { site: "The twin hearths", roads: "0141838696 0116364383 436686", foe: "Ash Nurse" },
  // 82 · The Red Silence
  { site: "The silent belfry", roads: "040161639395 0416366663", foe: "Hush Collector" },
  // 83 · The Unborn Forest
  { site: "The seed canopy", roads: "2042436386 4214264643 63808186", foe: "Seed Devourer" },
  // 84 · The Hunter’s Echo
  { site: "The reversed hunt", roads: "000343739196 03466673 43707191", foe: "Backtracker" },
  // 85 · The Fallen Ascender
  { site: "The abandoned climb", roads: "012436668696 24408086", foe: "Shackled Standard" },
  // 86 · The Hungry Geometry
  { site: "The fifth corner", roads: "011466867341 144373", foe: "Angle Keeper" },
  // 87 · Where Maps End
  { site: "The torn atlas", roads: "042442628396 2416366662 42608183", foe: "Compass Thief" },
  // 88 · The Weeping Machine
  { site: "The tear mill", roads: "05112161648496 054621 21446664", foe: "Cistern Giant" },
  // 89 · The Second Moon
  { site: "The lunar terminator", roads: "023546768290 02306082 356282", foe: "Tide Twin" },
  // 90 · The Court of Ends
  { site: "The waiting verdict", roads: "0106438396 01408083 43667683", foe: "Last Advocate" },
  // 91 · The Swallowed Sun
  { site: "The eclipse engine", roads: "01042656768491 01207091 2643536376", foe: "The Lens Eater" },
  // 92 · The Long Fall
  { site: "The broken lift", roads: "061623438196 1646668696 234081", foe: "Plummet Knight" },
  // 93 · The Choir Unnumbered
  { site: "The three choir lofts", roads: "04436396 0416266643 4320608096", foe: "False Soloist" },
  // 94 · The Door Behind the Door
  { site: "The door within", roads: "0401909676363373 0433 7673", foe: "Hinge Knight" },
  // 95 · The Mirror That Won
  { site: "The mirror prison", roads: "00244464628191 24166664 446081", foe: "The Escapee" },
  // 96 · The Last Lamp
  { site: "The lighthouse wick", roads: "0323668696 031141717386 234373", foe: "Wickless Guard" },
  // 97 · The Architect’s Desk
  { site: "The blank drawing", roads: "000646436393 00407063 46668693", foe: "The Apprentice" },
  // 98 · The First Voice
  { site: "The first root", roads: "204335668696 43617186 35160620", foe: "Echo Larva" },
  // 99 · The Step Before
  { site: "The last foothold", roads: "012345758693 2321416193 4561", foe: "Step Reaper" },
  // 100 · The Summit
  { site: "The eight memorials", roads: "00122436465664728090 1204 2422 3616 4644 5654 6486 7294 8060", foe: "No miniboss" },
];
