import { config } from '../config/env.js';
import { Fight as FightRecord } from '../models/index.js';
import { getFight, heroSummary, persistently, recoverFight, settleFight, settleHero, startFight, voidFight } from '../services/fights.js';
import { CLOSE, createGateway } from './gateway.js';
import { FIGHT_INPUT } from './messages.js';
import { createParties } from './parties.js';
import { createRooms } from './rooms.js';
import { createTown } from './town.js';

/**
 * Everything real-time, wired together: sockets, the town, parties and running fights.
 * `Fight` and `roll` (rollRewards) come from the engine; tests pass stand-ins and shorter timings.
 */
export function createLive({ Fight, roll, rooms: roomSettings, town: townSettings, partyGrace, gateway: gatewaySettings, saving } = {}) {
  const gateway = createGateway({
    allowedOrigins: config.origins,
    trustProxy: !!config.trustProxy,
    ...gatewaySettings,
    onOpen: (id) => parties.connected(id),
    onClose: (id) => {
      parties.disconnected(id);
      rooms.disconnected(id);
      town.disconnected(id);
    },
    onMessage(id, message) {
      if (FIGHT_INPUT.has(message.t)) return rooms.input(id, message);
      if (message.t === 'sync') return gateway.send(id, { t: 'sync', c: message.c, s: rooms.time(id) });
      if (message.t.startsWith('town.')) return town.handle(id, message);
      if (message.t === 'fight.join') {
        town.remove(id, 'gate');
        return rooms.join(id, message);
      }
      if (message.t === 'fight.leave') return rooms.leave(id, message);
      return parties.handle(id, message);
    },
  });

  const rooms = createRooms({
    Fight,
    gateway,
    settings: roomSettings,
    settle: (id, result) => persistently(() => settleFight(id, result, { roll }), saving),
    async release(id, characterId, outcome) {
      const result = await persistently(() => settleHero(id, characterId, outcome, { roll }), saving);
      town.refresh(characterId);
      return result;
    },
    abort: (id) => persistently(() => voidFight(id, 'aborted'), saving),
    async lookup(characterId, id) {
      const found = await getFight(characterId, id);
      return found.fight.result || !(await rescue(id)) ? found : getFight(characterId, id);
    },
    onOver: over,
  });

  /** A fight has been paid: the party and the town see what its heroes have become. */
  function over(id, heroes) {
    parties.fightOver(id, heroes);
    for (const h of heroes) town.refresh(h);
  }

  /**
   * When the database was away for longer than the retries, a finished fight still holds its heroes. Close it now.
   * The age check keeps this away from a fight that is just being opened.
   */
  async function rescue(id) {
    if (rooms.running(id)) return false;
    const late = await FightRecord.findOne({ _id: id, createdAt: { $lt: new Date(Date.now() - 60_000) } }).select('members.characterId').lean();
    if (!late) return false;
    await recoverFight(id, { roll });
    over(id, late.members.map((m) => String(m.characterId)));
    return true;
  }

  async function claim(entry) {
    try {
      return await startFight(entry);
    } catch (err) {
      if (err.code !== 'in_fight' || !(await rescue(err.extra.fightId))) throw err;
      return startFight(entry);
    }
  }

  async function launch(entry) {
    const giveBack = rooms.reserve();
    try {
      const fight = await claim(entry);
      try {
        rooms.open(fight);
      } catch (err) {
        await persistently(() => voidFight(fight.id, 'aborted'), saving);
        throw err;
      }
      for (const id of entry.characterIds) town.remove(id, 'gate');
      return fight.id;
    } finally {
      giveBack();
    }
  }

  const parties = createParties({ gateway, load: heroSummary, inFight: rooms.has, launch, grace: partyGrace, onChange: (id) => town.partyChanged(id) });
  const world = () => ({ online: gateway.size(), climbing: rooms.climbing() });
  const town = createTown({ gateway, load: heroSummary, inFight: rooms.fighting, inParty: parties.has, matesOf: parties.matesOf, invite: parties.invite, world, settings: townSettings });

  return {
    attach: gateway.attach,
    startSolo: (characterId, { floorId, difficultyId, stair }) => launch({ stair, characterIds: [String(characterId)], leaderId: String(characterId), floorId, difficultyId }),
    /** Gear or level changed: update what the party and the town see. */
    heroChanged(characterId) {
      parties.refresh(String(characterId));
      town.refresh(String(characterId));
    },
    /** Something of theirs was bought on the Market. */
    sold: ({ accountId, ...news }) => gateway.sendAccount(accountId, { t: 'sold', ...news }),
    /** Nobody bought it, and it is theirs again. */
    returned: ({ accountId, ...news }) => gateway.sendAccount(accountId, { t: 'returned', ...news }),
    heroDeleted: parties.forget,
    heroSwitched: (accountId) => gateway.dropAccount(accountId, [CLOSE.heroChanged, 'Another hero was selected']),
    signedOut: (accountId) => gateway.dropAccount(accountId, [CLOSE.signedOut, 'Signed out']),
    async close() {
      gateway.close();
      town.close();
      parties.close();
      await rooms.close();
    },
    isOnline: gateway.isOnline,
    /** How many are where, for everyone to see: { online, town, climbing }. */
    world: town.counts,
    rooms,
  };
}
