import { useState } from 'react';
import HeroView from '../three/HeroView.jsx';
import { lookOf } from '../three/actor.js';
import { useLocation } from 'react-router';
import {
  ANSWER, ANSWER_GAP, ANSWER_LEVEL, ANSWER_TIME, ATTRS, ATTR_MAX, CHAIN_TIME, CLASSES, CLASS_ANSWER, CRIT_CAP, CRIT_DAMAGE, DODGE, dodgeRecharge, SPELL_SCALING, spellBonus,
  FIRST_JOB, HEALING, healingPower, JOB_BASE, JOB_MAX, MAX_LEVEL, PATH_STATS, PER_POINT, SKILLS, SUPERIOR, jobSkills, placeOfSkill, attackRate, canPromote, MAX_CAST_DEX, MAX_CAST_GEAR, cooldownReduction, totalCastReduction,
  MAX_ATTACK_AGI, MAX_ATTACK_RATE, SURE_HIT_DEX, TOP_FLOOR, enemyEvasion, missChance,
  evasion, heroStats, jobBonus, jobMilestones, jobChangeCost, jobsOf, moveSpeed, perfectBonus, powerOf, resetCost, skillWords,
  promotionProgress, spendStats, startingAttrs, statCost, statPointsLeft, stepPrice,
} from '@ascension/shared';
import { cx, number } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';
import { useChange } from '../lib/me.js';
import { Glyph } from './icons.jsx';
import { SkillTile } from './SkillTree.jsx';
import { Bar, Button, Dialog, Money, toast } from './ui.jsx';

const traits = { str: 'Strength', agi: 'Agility', vit: 'Vitality', int: 'Intelligence', dex: 'Dexterity', luk: 'Luck' };
const pct = (n) => `${Math.round(n * 10000) / 100}%`;
const ms = (n) => `${Math.round(n * 10000) / 10} ms`;

/** Use the draft with job bonuses, even when those put an attribute above 100. */
function effectsOf(stats, perfect, classId) {
  const { attrs: a } = stats;
  return {
    str: [['Melee damage', '+' + pct(a.str * PER_POINT.one)], ['HP', '+' + pct(a.str * PER_POINT.hp)], ['Break damage', '+' + pct(a.str * PER_POINT.poise)]],
    agi: [['Attack speed', attackRate(classId, stats).toFixed(3) + ' attacks/s'], ['Move speed', moveSpeed(stats).toFixed(2) + ' m/s'], ['Dodge recharge', dodgeRecharge(stats).toFixed(3) + ' s'], ['Passive evasion', pct(evasion(a))]],
    vit: [['Max HP', '+' + pct(a.vit * PER_POINT.vitHp)], ['Defense', '+' + a.vit * PER_POINT.vitDef]],
    int: [
      ['Magic damage', '+' + pct(a.int * PER_POINT.one)], ['Healing power', healingPower(a)], ['Mana', '+' + pct(a.int * PER_POINT.mana)],
      ['M.ATK bonus', '+' + pct(spellBonus(stats.matk))],
    ],
    dex: [
      ['Ranged damage', '+' + pct(a.dex * PER_POINT.one)], ['Cooldowns', '−' + pct(cooldownReduction(stats))],
      ['Cast time', '−' + pct(totalCastReduction(stats))], ['Min. physical hit', pct(1 - missChance(a, enemyEvasion(TOP_FLOOR, true)))],
    ],
    luk: [['Crit chance', stats.crit + '%'], ['Crit damage', stats.critDmg + '%'], ['Perfect Dodge', '+' + ms(perfect)]],
  };
}

export function JobBar({ c }) {
  const bank = !c.job && c.jobLevel === FIRST_JOB;
  const capped = c.jobLevel >= JOB_MAX;
  return (
    <div>
      <Bar tone="rise" value={bank || capped ? 1 : c.jobExp} max={bank || capped ? 1 : c.jobExpToNext} label="Job EXP" className="h-2.5" />
      <p className="mt-1.5 text-sm text-bone-dim">
        {capped ? 'Highest job level reached' : bank ? <>{number(c.jobExp)} job EXP saved for promotion</> : <>{number(c.jobExp)} of {number(c.jobExpToNext)} EXP to job level {c.jobLevel + 1}</>}
      </p>
    </div>
  );
}

// Rank costs and the limits on time bonuses stay close to the live preview.
function TrainingGuide({ perfect, dex }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="hero-help" onClick={() => setOpen(true)}>How stats work</button>
      <Dialog open={open} title="How stats work" onClose={() => setOpen(false)} actions={<Button onClick={() => setOpen(false)}>Close</Button>}>
        <div className="grid gap-2 pb-3 text-base text-bone-dim">
          <p>Gain 3 points per level through base 45, then 6 per level. Every tenth level from 40 adds 4 more. At level 100 you have 490 points, enough for two stats at 99. The price rises by one point every 25 ranks.</p>
          <p><strong>Trained</strong> includes your starting rank. <strong>Job</strong> shows automatic bonuses from class and job milestones. These cost no points and can take your total above 100. See Job rewards for all levels.</p>
          <p><strong>Buff</strong> shows temporary gains. During combat, hover over or hold your name above your HP bar to check your live stats.</p>
          <p><strong>ATK</strong> powers physical hits. <strong>M.ATK</strong> powers spells. Both can crit on direct hits. Damage over time cannot crit.</p>
          <p>Above {SPELL_SCALING.start} M.ATK, each {SPELL_SCALING.perPercent} extra M.ATK adds 1% spell damage, up to +{SPELL_SCALING.maxPercent}%. Spell and critical bonuses add together. This also boosts damage over time from spells.</p>
          <p>Base critical chance caps at {CRIT_CAP}%. Excess chance adds to critical damage. Above {CRIT_DAMAGE.soft}% critical damage, every {CRIT_DAMAGE.perPercent} extra points add 1 point, up to {CRIT_DAMAGE.hard}%.</p>
          <p>Healing spells use your <strong>INT</strong>. Healing power starts at {HEALING.base} and gains {HEALING.perInt} per INT. Attack-based shields use M.ATK for Mages and ATK for other jobs.</p>
          <p>Single-stat attacks gain {pct(PER_POINT.one)} damage per rank. Hybrid attacks gain {pct(PER_POINT.two)} per rank in either stat.</p>
          <p><strong>AGI</strong> speeds up movement and basic attacks. At {MAX_ATTACK_AGI} AGI, basic attacks reach {MAX_ATTACK_RATE.toFixed(2)} per second. Each rank adds 0.1 percentage points of passive evasion against ordinary enemies only, up to 10%.</p>
          <p><strong>VIT</strong> adds {pct(PER_POINT.vitHp)} max HP and {PER_POINT.vitDef} defense per rank. Defense reduces damage from enemy hits and their harmful effects.</p>
          <p><strong>DEX</strong> cuts cooldowns by {pct(PER_POINT.cooldown)} per point and cast time by 10% per 15 points, up to {pct(MAX_CAST_DEX)}. Gear and cards can cut remaining cooldowns by 20% and cast times by {pct(MAX_CAST_GEAR)}. A cast always takes at least one sixth of its base time. Your chain window is {(CHAIN_TIME + dex * PER_POINT.chain).toFixed(3)} s.</p>
          <p>The minimum hit chance is against the floor {TOP_FLOOR} boss. At {SURE_HIT_DEX} DEX, enemies can’t evade your physical attacks. Spells always bypass evasion. You still need to aim and stay in range.</p>
          <p><strong>LUK</strong> extends the Perfect Dodge window by 0.3 ms per rank for manual dodges only, up to 30 ms.</p>
          <p className="flex flex-wrap gap-x-4">
            <span>After a flash {ms(ANSWER.perfect)} → <strong>{ms(ANSWER.perfect + perfect)}</strong></span>
            <span>Projectiles {ms(DODGE.near)} → <strong>{ms(DODGE.near + perfect)}</strong></span>
          </p>
        </div>
      </Dialog>
    </>
  );
}

/** Preview an exact pair without spending points or resetting an existing build. */
function StatPair({ c, onPreview, onReset }) {
  const [pair, setPair] = useState(null);
  const target = startingAttrs();
  for (const k of pair ?? []) target[k] = 99;
  const ready = pair?.length === 2;
  const needsReset = ready && ATTRS.some(k => target[k] < c.attrs[k]);
  const close = () => setPair(null);
  const toggle = k => setPair(current => current.includes(k) ? current.filter(s => s !== k) : [...current, k]);
  return (
    <>
      <Button size="sm" onClick={() => setPair([])} aria-haspopup="dialog">99 / 99</Button>
      <Dialog open={!!pair} title="Choose two stats" onClose={close} actions={<>
        <Button onClick={close}>Cancel</Button>
        <Button variant="primary" disabled={!ready} onClick={() => {
          close();
          if (needsReset) onReset();
          else onPreview(target);
        }}>{needsReset ? 'Review reset' : 'Preview stats'}</Button>
      </>}>
        <p>Raise two stats to 99 before job bonuses. Each costs 245 points.</p>
        <div className="my-4 grid grid-cols-3 gap-2">
          {ATTRS.map(k => {
            const chosen = !!pair?.includes(k);
            return <Button key={k} size="sm" aria-pressed={chosen} variant={chosen ? 'primary' : 'quiet'}
              disabled={ready && !chosen} onClick={() => toggle(k)}>{k.toUpperCase()}</Button>;
          })}
        </div>
        {needsReset && <p className="text-gold">This pair would lower a trained stat. Reset your stats first, then choose the pair again.</p>}
      </Dialog>
    </>
  );
}

function Training({ c }) {
  const [draft, setDraft] = useState(c.attrs);
  const compact = useMedia('(width < 40rem)');
  const [expanded, setExpanded] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const apply = useChange('/stats/train', { queue: 'skills', onDone: () => toast('Stats raised', 'good') });
  const reset = useChange('/stats/reset', { queue: 'skills', onDone: () => { setConfirm(false); toast('Stat points returned', 'good'); } });
  const bonus = jobBonus(c.classId, c.jobLevel, c.job);
  const left = statPointsLeft({ level: c.level, attrs: draft });
  const spent = c.statPoints - left;
  const price = c.freeStats ? 0 : resetCost(c.level);
  const stats = heroStats({ ...c, attrs: draft, items: c.items.filter((i) => i.equipped) });
  const perfect = perfectBonus(stats.attrs, stats.cards);
  const effects = effectsOf(stats, perfect, c.classId);
  const preview = [['Power', powerOf(stats), c.power], ['HP', stats.hp, c.stats.hp], ['DEF', stats.def, c.stats.def], ['Mana', stats.mana, c.stats.mana], ['Speed', stats.speed, c.stats.speed]];
  const suggest = (p) => {
    const [a, b] = PATH_STATS[p.id];
    setDraft(spendStats(c.statPoints, [[a, 2], [b, 1]], c.attrs));
  };
  return (
    <section aria-labelledby="train-title" className="hero-panel training">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4"><h2 id="train-title" className="text-3xl">Stats</h2><TrainingGuide perfect={perfect} dex={stats.attrs.dex} />
          {c.level === MAX_LEVEL && <StatPair c={c} onPreview={setDraft} onReset={() => setConfirm(true)} />}
        </div>
        <div className="flex items-center gap-3">
          {spent > 0 && <a href="#training-result" className="text-sm text-verdigris underline underline-offset-4 md:hidden">Review</a>}
          <strong role="status" className="training-points">{left} {left === 1 ? 'point' : 'points'} left</strong>
        </div>
      </header>
      {c.statPoints > 0 && (
        <div className="path-preview">
          <span className="text-bone-dim">Preview a path</span>
          {CLASSES[c.classId].paths.map((p) => (
            <Button key={p.id} size="sm" onClick={() => suggest(p)}>
              {p.name} <span className="text-dusk-300">{PATH_STATS[p.id].join(' / ').toUpperCase()}</span>
            </Button>
          ))}
        </div>
      )}
      <div className="training-rows scroll-thin">
        {ATTRS.map((k) => {
          const value = draft[k], cost = stepPrice(value + 1);
          const raise = (delta) => setDraft({ ...draft, [k]: value + delta });
          const changed = value > c.attrs[k];
          const Label = compact ? 'button' : 'div';
          return (
            <div key={k} data-stat={k} className={cx('training-row', changed && 'is-drafted')}>
              <Label className="training-label" {...(compact && { type: 'button', 'aria-expanded': expanded === k, onClick: () => setExpanded(expanded === k ? null : k) })}>
                <strong><Glyph id={k} className="trait-icon" />{k.toUpperCase()}</strong>
                <span>{traits[k]}</span>
                <small>{value === ATTR_MAX ? 'Maximum' : cost === 1 ? '1 point' : cost + ' points'}</small>
              </Label>
              <div className="training-controls">
                <Button size="sm" disabled={!changed} onClick={() => raise(-1)} aria-label={'Undo ' + traits[k]}>−</Button>
                <div className="stat-rank"><small>Trained</small><strong>{value}</strong></div>
                <Button size="sm" disabled={value === ATTR_MAX || cost > left} onClick={() => raise(1)} aria-label={'Raise ' + traits[k]}>+</Button>
                <div className="stat-rank stat-job"><small>Job</small><strong>{bonus[k] ? '+' + bonus[k] : '0'}</strong></div>
                <div className="stat-rank stat-buff"><small>Buff</small><strong>{stats.attrs[k] - value - bonus[k]}</strong></div>
                <div className="stat-rank stat-total"><small>Total</small><strong>{stats.attrs[k]}</strong></div>
              </div>
              <dl className="training-effects" hidden={compact && expanded !== k}>
                {effects[k].map(([label, n]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{n}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
      </div>
      <div id="training-result" className={cx('training-result', spent > 0 && 'is-drafted')}>
        <dl aria-label="Stat preview">
          {preview.map(([k, v, initial]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}{v !== initial && <small>+{Math.round((v - initial) * 10) / 10}</small>}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" busy={apply.isPending} disabled={!spent} onClick={() => apply.mutate({ attrs: draft, from: c.attrs })}>{spent ? 'Spend ' + spent + (spent === 1 ? ' point' : ' points') : 'Apply stats'}</Button>
          {spent > 0 && <Button onClick={() => setDraft(c.attrs)}>Undo changes</Button>}
          {!spent && statCost(c.attrs) > 0 && <Button onClick={() => setConfirm(true)}>Reset stats{price ? '' : ' for free'}</Button>}
        </div>
      </div>
      <Dialog open={confirm} title="Reset your stats?" onClose={() => setConfirm(false)} actions={<><Button onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" busy={reset.isPending} disabled={c.gold < price} onClick={() => reset.mutate({ price, from: c.attrs })}>Reset stats</Button></>}>
        <p>Recover {statCost(c.attrs)} points and keep all job bonuses. {price ? <>This costs <Money amount={price} short={c.gold < price} />.</> : c.freeStats ? 'This uses your free reset from promotion.' : 'Free until base level 15.'}</p>
      </Dialog>
    </section>
  );
}

export function Answer({ c }) {
  const answer = SUPERIOR[c.job]?.answer ?? CLASS_ANSWER[c.classId];
  return (
    <div className="job-answer">
      <SkillTile id={answer.skill} className="w-12" />
      <div>
        <h3 className="text-2xl">Perfect answer {c.jobLevel < ANSWER_LEVEL && '· Job ' + ANSWER_LEVEL}</h3>
        <p className="mt-1 text-bone-dim">After a perfect dodge or parry, use <strong className="text-bone">{SKILLS[answer.skill].name}</strong> within {ANSWER_TIME} s to ignore its cost{SKILLS[answer.skill].cd > 0 && ' and cooldown'}. This opens every {ANSWER_GAP} s.</p>
        <p className="mt-1">{answer.text}</p>
        {!c.slots.includes(answer.skill) && CLASSES[c.classId].basic !== answer.skill && <p className="mt-1 text-sm text-ember">Put {SKILLS[answer.skill].name} on a key to use this answer.</p>}
      </div>
    </div>
  );
}

function JobGrowth({ c, milestones }) {
  const earned = milestones.filter(m => m.level <= c.jobLevel).length;
  return (
    <section className="growth-rewards">
      <h3>Job stats <span>+{earned} / {milestones.length}</span></h3>
      <p>Each listed job level grants +1 to that stat. Earned levels are highlighted.</p>
      <dl>
        {ATTRS.map(k => {
          const gains = milestones.filter(m => m.stat === k);
          if (!gains.length) return null;
          return (
            <div key={k}>
              <dt>{k.toUpperCase()} <strong>+{gains.filter(m => m.level <= c.jobLevel).length}</strong></dt>
              <dd>{gains.map(({ level }) => (
                <span key={level} className={level <= c.jobLevel ? 'earned' : undefined}>
                  <span className="sr-only">{level <= c.jobLevel ? 'Earned at job ' : 'At job '}</span>{level}
                </span>
              ))}</dd>
            </div>
          );
        })}
      </dl>
      <p>Keep your first {FIRST_JOB} levels of bonuses through promotion. Switching jobs replaces only the bonuses earned after Job {FIRST_JOB}.</p>
    </section>
  );
}

function GrowthPreview({ c, job, level }) {
  const bonus = jobBonus(c.classId, level, job);
  const current = jobBonus(c.classId, c.jobLevel, c.job);
  return (
    <div className="growth-preview">
      <strong>Bonus stats at Job {level}</strong>
      <dl>{ATTRS.map(k => {
        const diff = bonus[k] - current[k];
        return (
          <div key={k}>
            <dt>{k.toUpperCase()}</dt>
            <dd>{bonus[k] ? '+' + bonus[k] : '0'}
              {diff !== 0 && <small className={diff > 0 ? 'text-verdigris' : 'text-blood'}>{diff > 0 && '+'}{diff}</small>}
            </dd>
          </div>
        );
      })}</dl>
      {ATTRS.some(k => bonus[k] !== current[k]) && <p>The second row shows the change from your current bonuses.</p>}
    </div>
  );
}

export default function JobTab({ c }) {
  const milestones = jobMilestones(c.classId, c.job);
  const next = milestones.find(m => m.level > c.jobLevel);
  const [choice, setChoice] = useState(null);
  const { hash } = useLocation();
  const [profile, setProfile] = useState(hash === '#superior-jobs');
  const [preview, setPreview] = useState(null);
  const [rewards, setRewards] = useState(false);
  const price = jobChangeCost(c);
  const eligible = !!c.job || canPromote(c);
  const change = useChange('/jobs/change', { queue: 'skills', onDone: ({ job }) => {
    setChoice(null);
    toast('You are now a ' + SUPERIOR[job].name, 'good');
  } });
  const title = SUPERIOR[c.job]?.name ?? CLASSES[c.classId].name;
  return (
    <div className={cx('job-layout', profile && 'is-profile')}>
      <div className="job-picker skill-pages" role="group" aria-label="Job and training">
        <button type="button" aria-pressed={!profile} onClick={() => setProfile(false)}>Stats</button>
        <button type="button" aria-pressed={profile} onClick={() => setProfile(true)}>Job &amp; promotion</button>
      </div>
      <div className="job-summary scroll-thin">
        <section className="hero-panel job-profile">
          <header>
            <SkillTile id={SUPERIOR[c.job]?.craft ?? CLASSES[c.classId].basic} eager className="w-16" />
            <div>
              <h1 className="text-4xl">{title}</h1>
              <p className="text-bone-dim">Base {c.level} · {c.role}</p>
            </div>
            <strong className="text-verdigris">Job {c.jobLevel}</strong>
          </header>
          <JobBar c={c} />
          <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm">
            <button type="button" className="hero-help" onClick={() => setRewards(true)}>Job rewards</button>
            <span className="text-verdigris">{next ? 'Job ' + next.level + ' · +1 ' + next.stat.toUpperCase() : '+' + milestones.length + ' job stats'}</span>
            <Dialog open={rewards} title="Job rewards" onClose={() => setRewards(false)} actions={<Button onClick={() => setRewards(false)}>Close</Button>}>
              <JobGrowth c={c} milestones={milestones} />
              <p className="mb-2 text-bone-dim">Earn one skill point per job level from 2 to {JOB_MAX - 1} and two at level {JOB_MAX}, for {JOB_MAX} total. Each first guardian clear adds two bonus points.</p>
              <p className="text-bone-dim">After promotion, spend these points in either job. Win floors ending in 3 or 8 for triple job EXP.</p>
            </Dialog>
            <Button size="sm" to="/hero?tab=skills">{c.points} skill {c.points === 1 ? 'point' : 'points'} left</Button>
          </div>
        </section>

        <Answer c={c} />
        <section id="superior-jobs" className="hero-panel job-choices scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl">Superior jobs</h2>
            <span className={cx('text-sm font-bold', eligible ? 'text-verdigris' : 'text-bone-dim')}>
              {c.job ? 'Switch jobs' : canPromote(c) ? 'Ready to promote' : 'Base ' + JOB_BASE + ' · Job ' + FIRST_JOB}
            </span>
          </div>
          <div className="job-options">
            {jobsOf(c.classId).map((j) => (
              <button key={j.id} type="button" aria-haspopup="dialog" className={cx('job-choice', j.id === c.job && 'is-current')} onClick={() => setPreview(j)}>
                <SkillTile id={j.craft} className="w-11 shrink-0" />
                <span><strong>{j.name}</strong><small>{j.role} · {j.stats.join(' / ').toUpperCase()}</small></span>
                {j.id === c.job ? <Glyph id="crown" className="size-4 text-gold" /> : <span aria-hidden="true">›</span>}
              </button>
            ))}
          </div>
          <p className="text-sm text-bone-dim">Select a job to see its skills and promotion details.</p>
        </section>
      </div>
      <Training key={JSON.stringify(c.attrs)} c={c} />
      <Dialog open={!!preview} title={preview?.name} onClose={() => setPreview(null)} actions={<>
        <Button onClick={() => setPreview(null)}>Close</Button>
        {preview && (preview.id === c.job ? <Button to="/hero?tab=skills#second-job">Manage skills</Button> :
          <Button variant="primary" disabled={!eligible} onClick={() => { setChoice(preview); setPreview(null); }}>
            {price ? 'Switch to ' : 'Become a '}{preview.name}{price > 0 && <Money amount={price} />}
          </Button>)}
      </>}>
        {preview && <div className="grid gap-3">
          <div className="flex items-center gap-3">
            <div className="relative h-36 w-32 shrink-0 overflow-hidden rounded bg-radial from-slate-600 to-transparent">
              <HeroView classId={c.classId} look={{ ...lookOf(c.items), job: preview.id, gender: c.gender }} distance={6.6} aim={1.15} />
            </div>
            <div className="grid gap-2">
              <strong className="text-verdigris">{preview.role} · Suggested training {preview.stats.join(' / ').toUpperCase()}</strong>
              <p className="text-bone-dim">{c.job ? 'You can switch jobs and keep your job level. Skills exclusive to your old job are refunded.' : <>Choose at base {JOB_BASE} and job {FIRST_JOB}. Extra job EXP waits for you, then counts toward your next levels up to {JOB_MAX}.</>}</p>
            </div>
          </div>
          <GrowthPreview c={c} job={preview.id} level={JOB_MAX} />
          <p className="text-sm text-bone-dim">Skills at level 1 before stat bonuses</p>
          {jobSkills(preview.id).map((id) => (
            <div key={id} className="flex items-start gap-3 border-t border-dusk-700 pt-3">
              <SkillTile id={id} className="w-10 shrink-0" />
              <p className="text-sm text-bone-dim"><strong className="block text-base text-bone">{SKILLS[id].name} · {id === preview.craft ? 'Free on promotion' : 'Job ' + placeOfSkill(id).opens}</strong>{skillWords(id)}</p>
            </div>
          ))}
          <p className="text-verdigris">Perfect answer · {preview.answer.text}</p>
        </div>}
      </Dialog>
      <Dialog open={!!choice} title={'Become a ' + (choice?.name ?? '') + '?'} onClose={() => setChoice(null)} actions={<><Button onClick={() => setChoice(null)}>Cancel</Button><Button variant="primary" busy={change.isPending} disabled={price > c.gold} onClick={() => change.mutate({ job: choice.id, from: c.job, price })}>Confirm job</Button></>}>
        {choice && <>{!c.job && <p className="mb-3 text-gold">Your saved EXP will bring you to Job {promotionProgress(c, choice.id).jobLevel}.</p>}
          <GrowthPreview c={c} job={choice.id} level={c.job ? c.jobLevel : promotionProgress(c, choice.id).jobLevel} />
          <p>You gain {SKILLS[choice.craft].name}, one free stat reset and one free skill reset. Assign your new skill on the Skills tab.</p>
          {price > 0 && <p className="mt-3">This costs <Money amount={price} short={price > c.gold} />. Your old job skills and way are refunded. Your other skills and keys stay in place.</p>}</>}
      </Dialog>
    </div>
  );
}
