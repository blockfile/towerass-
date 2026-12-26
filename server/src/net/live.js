import { config } from '../config/env.js';
import { Fight as FightRecord } from '../models/index.js';
import { getFight, heroSummary, persistently, recoverFight, settleFight, settleHero, startFight, voidFight } from '../services/fights.js';
import { CLOSE, createGateway } from './gateway.js';
import { FIGHT_INPUT } from './messages.js';
import { createParties } from './parties.js';
import { createRooms } from './rooms.js';

/**
 * Everything real-time, wired together: sockets, parties and running fights.
 * `Fight` and `roll` (rollRewards) come from the engine; tests pass stand-ins and shorter timings.
 */
export function createLive({ Fight, roll, rooms: roomSettings, partyGrace, gateway: gatewaySettings, saving } = {}) {
  const gateway = createGateway({
    allowedOrigins: config.devOrigins,
    trustProxy: !!config.trustProxy,
    ...gatewaySettings,
    onOpen: (id) => parties.connected(id),
    onClose: (id) => {
      parties.disconnected(id);
      rooms.disconnected(id);
    },
    onMessage(id, message) {
      if (FIGHT_INPUT.has(message.t)) return rooms.input(id, message);
      if (message.t === 'sync') return gateway.send(id, { t: 'sync', c: message.c, s: rooms.time(id) });
      if (message.t === 'fight.join') return rooms.join(id, message);
      if (message.t === 'fight.leave') return rooms.leave(id, message);
      return parties.handle(id, message);
    },
  });

  const rooms = createRooms({
    Fight,
    gateway,
    settings: roomSettings,
    settle: (id, result) => persistently(() => settleFight(id, result, { roll }), saving),
    release: (id, characterId, outcome) => persistently(() => settleHero(id, characterId, outcome, { roll }), saving),
    abort: (id) => persistently(() => voidFight(id, 'aborted'), saving),
    async lookup(characterId, id) {
      const found = await getFight(characterId, id);
      return found.fight.result || !(await rescue(id)) ? found : getFight(characterId, id);
    },
    onOver: (id, heroes) => parties.fightOver(id, heroes),
  });

  /**
   * When the database was away for longer than the retries, a finished fight still holds its heroes. Close it now.
   * The age check keeps this away from a fight that is just being opened.
   */
  async function rescue(id) {
    if (rooms.running(id) || !(await FightRecord.exists({ _id: id, createdAt: { $lt: new Date(Date.now() - 60_000) } }))) return false;
    await recoverFight(id, { roll });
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
      return fight.id;
    } finally {
      giveBack();
    }
  }

  const parties = createParties({ gateway, load: heroSummary, inFight: rooms.has, launch, grace: partyGrace });

  return {
    attach: gateway.attach,
    startSolo: (characterId, { floorId, difficultyId }) => launch({ characterIds: [String(characterId)], leaderId: String(characterId), floorId, difficultyId }),
    /** Gear or level changed: update what the party sees. */
    heroChanged: (characterId) => void parties.refresh(String(characterId)),
    heroSwitched: (accountId) => gateway.dropAccount(accountId, [CLOSE.heroChanged, 'Another hero was selected']),
    signedOut: (accountId) => gateway.dropAccount(accountId, [CLOSE.signedOut, 'Signed out']),
    async close() {
      gateway.close();
      parties.close();
      await rooms.close();
    },
    isOnline: gateway.isOnline,
    rooms,
  };
}
