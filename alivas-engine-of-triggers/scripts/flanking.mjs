/**
 * Alivas's Engine of Triggers — flanking (2014 DMG p. 251, optional rule; squares only).
 *
 * The rule: a creature that makes a MELEE attack roll against an enemy it can see has Advantage (or a bonus, see the
 * settings) when it is "flanking" that enemy: an ally of the attacker is also adjacent to the target, on the opposite
 * side or the opposite corner of the target's space. The ally must be able to see the target and must not be
 * Incapacitated; the attacker must not be Incapacitated either.
 *
 * Settings (settings.mjs, read with opt()):
 *   flanking         "off" | "advantage" | "plus2" | "custom" | "surround"
 *   flankingFormula  the modifier for "custom" (a number or a roll formula, e.g. "1d4")
 *   flankingRanged   with "surround": ranged attacks get the bonus and ranged attackers add to it (see below)
 *
 * Variant "surround" (after Aardvark's Flanking; any grid, also gridless): a creature is flanked while two or more of
 * its opponents (creatures their faction regards as hostile to it) threaten it — each can see it, isn't Incapacitated,
 * wields a melee weapon (an equipped melee weapon; natural weapons always count; every creature has an Unarmed Strike,
 * reach 5 ft) and has it within that weapon's reach — and at least two of them are on opposite sides of it: the straight line between their centres
 * (in 3D: token size and elevation count) passes through the target's space. Melee attacks against a flanked creature
 * by one of its opponents get +1 for each opponent threatening it, up to the attacker's Proficiency Bonus. Stacks with
 * Advantage.
 *
 * Geometry (grid cells, from TokenDocument#getOccupiedGridSpaceOffsets(); i = row, j = column): the target occupies a
 * rectangle of cells. A flanker cell touching that rectangle lies in one of eight regions around it, written (di, dj)
 * with di = -1 above, +1 below, 0 within the rows of the target; dj likewise for columns. Two creatures flank when one
 * of the attacker's cells and one of the ally's cells are in opposite regions (di, dj) and (-di, -dj). That covers
 * opposite sides and opposite corners, and a Large (or bigger) flanker counts through any of its cells.
 *
 * Applied at `dnd5e.preRollAttackV2`: Advantage sets config.advantage; the bonus pushes a part into the roll's `parts`
 * (dnd5e keeps them, then appends the weapon's own parts), so it is part of the formula and shown in the roll tooltip.
 * Only when exactly one target is selected on the rolling client (multi-target melee is rare). A short " (flanking)"
 * is appended to the chat message flavor.
 */
import { opt } from "./settings.mjs";
import * as Creatures from "./creatures.mjs";

/**
 * Which of the eight regions around a rectangle a cell lies in.
 * @param {{i:number,j:number}} cell
 * @param {{i0:number,i1:number,j0:number,j1:number}} box  The target's cell rectangle (inclusive).
 * @returns {[number,number]|null}  [di, dj], or null when the cell is inside the box or not adjacent to it.
 */
function regionOf(cell, box) {
  const di = cell.i < box.i0 ? -1 : (cell.i > box.i1 ? 1 : 0);
  const dj = cell.j < box.j0 ? -1 : (cell.j > box.j1 ? 1 : 0);
  if ( !di && !dj ) return null;                                  // inside the target's space
  if ( (di && Math.abs(cell.i - (di < 0 ? box.i0 : box.i1)) !== 1) ) return null;
  if ( (dj && Math.abs(cell.j - (dj < 0 ? box.j0 : box.j1)) !== 1) ) return null;
  return [di, dj];
}

/**
 * Pure geometry: do the attacker and the ally flank the target?
 * @param {{i:number,j:number}[]} attackerCells  Grid cells the attacker occupies.
 * @param {{i:number,j:number}[]} allyCells      Grid cells the ally occupies.
 * @param {{i:number,j:number}[]} targetCells    Grid cells the target occupies.
 * @returns {boolean}
 */
export function flankingCells(attackerCells, allyCells, targetCells) {
  if ( !attackerCells?.length || !allyCells?.length || !targetCells?.length ) return false;
  const box = {
    i0: Math.min(...targetCells.map(c => c.i)), i1: Math.max(...targetCells.map(c => c.i)),
    j0: Math.min(...targetCells.map(c => c.j)), j1: Math.max(...targetCells.map(c => c.j))
  };
  const attackerRegions = attackerCells.map(c => regionOf(c, box)).filter(Boolean);
  const allyRegions = allyCells.map(c => regionOf(c, box)).filter(Boolean);
  return attackerRegions.some(([di, dj]) => allyRegions.some(([ei, ej]) => (ei === -di) && (ej === -dj)));
}

/**
 * Is a token's creature unable to take part (Incapacitated, dead, at 0 HP or Defeated)?
 * @param {TokenDocument} tokenDoc
 * @returns {boolean}
 */
function incapacitated(tokenDoc) {
  return Creatures.outOfFight(tokenDoc.actor, tokenDoc);
}

/**
 * Grid cells a token occupies, as {i, j}.
 * @param {TokenDocument} tokenDoc
 * @returns {{i:number,j:number}[]}
 */
function cellsOf(tokenDoc) {
  try { return tokenDoc.getOccupiedGridSpaceOffsets?.() ?? []; } catch { return []; }
}

/**
 * Is the attacker flanking the target? Checks the relation (enemy), sight, Incapacitated and the geometry.
 * @param {TokenDocument} attackerToken
 * @param {TokenDocument} targetToken
 * @returns {boolean}
 */
export function isFlanking(attackerToken, targetToken) {
  const scene = attackerToken?.parent;
  if ( !scene || (targetToken?.parent !== scene) || (attackerToken === targetToken) ) return false;
  if ( canvas.grid?.type !== CONST.GRID_TYPES.SQUARE ) return false;
  const attacker = attackerToken.actor;
  const target = targetToken.actor;
  if ( !attacker || !target ) return false;
  if ( Creatures.relation(attacker, target, scene) !== "enemy" ) return false;
  if ( incapacitated(attackerToken) || !Creatures.canSee(attackerToken, targetToken) ) return false;

  const targetCells = cellsOf(targetToken);
  const attackerCells = cellsOf(attackerToken);
  if ( !targetCells.length || !attackerCells.length ) return false;

  return scene.tokens.some(ally => (ally !== attackerToken) && flankPartner(attacker, attackerCells, ally, targetToken, targetCells));
}

/** Is this ally on the far side of the target from the attacker, and able to take part? */
function flankPartner(attacker, attackerCells, ally, targetToken, targetCells) {
  const scene = targetToken.parent;
  if ( (ally === targetToken) || ally.hidden || !ally.actor ) return false;
  if ( Creatures.relation(attacker, ally.actor, scene) !== "ally" ) return false;
  if ( incapacitated(ally) || !Creatures.canSee(ally, targetToken) ) return false;
  return flankingCells(attackerCells, cellsOf(ally), targetCells);
}

/**
 * The allies flanking a target together with the attacker (non-surround variants), or none.
 * @param {TokenDocument} attackerToken
 * @param {TokenDocument} targetToken
 * @returns {TokenDocument[]}
 */
export function flankPartners(attackerToken, targetToken) {
  if ( !isFlanking(attackerToken, targetToken) ) return [];
  const targetCells = cellsOf(targetToken), attackerCells = cellsOf(attackerToken);
  return targetToken.parent.tokens.filter(ally => (ally !== attackerToken)
    && flankPartner(attackerToken.actor, attackerCells, ally, targetToken, targetCells));
}

/* -------------------------------------------- */
/*  Variant "surround"                          */
/* -------------------------------------------- */

/**
 * A token's box in feet: x / y from its position and size, z from its elevation up to its height (its size in feet:
 * Medium 5 ft, Large 10 ft…).
 * @param {TokenDocument} t
 * @returns {{x0:number,x1:number,y0:number,y1:number,z0:number,z1:number}}
 */
function boxFt(t) {
  const grid = t.parent.grid;
  const k = grid.distance / grid.size;
  const x0 = t._source.x * k, y0 = t._source.y * k;
  const w = t.width * grid.distance, h = t.height * grid.distance;
  const z0 = Number(t.elevation ?? 0);
  return { x0, x1: x0 + w, y0, y1: y0 + h, z0, z1: z0 + Math.max(w, h) };
}

const centre = b => [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2];

/**
 * Pure geometry: does the segment from p to q pass through the box, inset by eps on every side (so a line clipping an
 * edge or a corner doesn't count)? Slab method.
 * @param {number[]} p  [x, y, z]
 * @param {number[]} q  [x, y, z]
 * @param {{x0,x1,y0,y1,z0,z1}} box
 * @param {number} [eps=1]  Inset, in the box's units (feet): a fifth of a 5 ft square rules out "N and SE" on a Medium
 *                           target (the DMG's opposite sides / corners only) while two flankers straight across a Large
 *                           one still count.
 * @returns {boolean}
 */
export function segmentThroughBox(p, q, box, eps=1) {
  const lo = [box.x0 + eps, box.y0 + eps, box.z0 + eps];
  const hi = [box.x1 - eps, box.y1 - eps, box.z1 - eps];
  let t0 = 0, t1 = 1;
  for ( let a = 0; a < 3; a++ ) {
    const d = q[a] - p[a];
    if ( Math.abs(d) < 1e-9 ) {
      if ( (p[a] <= lo[a]) || (p[a] >= hi[a]) ) return false;
      continue;
    }
    let ta = (lo[a] - p[a]) / d, tb = (hi[a] - p[a]) / d;
    if ( ta > tb ) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
    if ( t0 >= t1 ) return false;
  }
  return true;
}

/**
 * Distance in feet between two tokens, counting elevation: the larger of the horizontal distance (as Opportunity
 * Attacks measure it) and the vertical gap between their boxes plus one square.
 * @param {TokenDocument} a
 * @param {TokenDocument} b
 * @returns {number}
 */
function distance3d(a, b) {
  const flat = Creatures.distanceFt(a, b);
  const A = boxFt(a), B = boxFt(b);
  const gap = Math.max(0, Math.max(A.z0, B.z0) - Math.min(A.z1, B.z1));
  return Math.max(flat, gap ? gap + a.parent.grid.distance : 0);
}

/**
 * The longest reach among the melee weapons a creature wields (equipped weapons with a melee attack; natural weapons
 * count even unequipped). Every creature can make an Unarmed Strike (2024 PHB), which counts as a melee weapon here
 * (maintainer, 2026-10-04), so the reach is at least 5 ft for any character or NPC, Unarmed Strike item or not.
 * @param {Actor} actor
 * @returns {number}
 */
function meleeReach(actor) {
  let reach = ["character", "npc"].includes(actor?.type) ? 5 : 0;
  for ( const item of actor?.items ?? [] ) {
    if ( item.type !== "weapon" ) continue;
    const always = (item.system.type?.value === "natural") || (item.system.identifier === "unarmed-strike");
    if ( !item.system.equipped && !always ) continue;
    const melee = (item.system.activities ?? []).some(a => (a.type === "attack") && (a.attack?.type?.value === "melee"));
    if ( !melee ) continue;
    reach = Math.max(reach, item.system.range?.reach || (item.system.properties?.has("rch") ? 10 : 5));
  }
  return reach;
}

/**
 * The opponents flanking a creature under the "surround" variant: every opponent threatening it, when at least two of
 * them are on opposite sides; else none.
 * @param {TokenDocument} targetToken
 * @returns {TokenDocument[]}
 */
export function flankersOf(targetToken) {
  const threatening = threateningOf(targetToken);
  if ( threatening.length < 2 ) return [];
  const scene = targetToken.parent;
  const box = boxFt(targetToken);
  const centres = threatening.map(t => centre(boxFt(t)));
  for ( let i = 0; i < centres.length; i++ ) {
    for ( let j = i + 1; j < centres.length; j++ ) {
      if ( oppositeSides(centres[i], centres[j], box, scene.grid.distance / 5) ) return threatening;
    }
  }
  return [];
}

/**
 * The opponents threatening a creature under the "surround" variant, flanking or not: each can see it, isn't out of
 * the fight and has it within the reach of a melee weapon it wields.
 * @param {TokenDocument} targetToken
 * @returns {TokenDocument[]}
 */
export function threateningOf(targetToken) {
  const scene = targetToken?.parent;
  const target = targetToken?.actor;
  if ( !scene || !target ) return [];
  const threatening = [];
  for ( const t of scene.tokens ) {
    if ( (t === targetToken) || t.hidden || !t.actor ) continue;
    if ( Creatures.relation(t.actor, target, scene) !== "enemy" ) continue;
    if ( incapacitated(t) || !Creatures.canSee(t, targetToken) ) continue;
    const reach = meleeReach(t.actor);
    if ( !reach || (distance3d(t, targetToken) > reach) ) continue;
    threatening.push(t);
  }
  return threatening;
}

/**
 * Pure geometry: are two points on opposite sides of a box? Either seen from above (the line between them, at the
 * box's mid-height, crosses its middle: flyers hovering on both sides still flank) or in 3D (one above, one below).
 * @param {number[]} p  [x, y, z]
 * @param {number[]} q  [x, y, z]
 * @param {{x0,x1,y0,y1,z0,z1}} box
 * @param {number} [eps=1]  See segmentThroughBox.
 * @returns {boolean}
 */
export function oppositeSides(p, q, box, eps=1) {
  const mid = (box.z0 + box.z1) / 2;
  return segmentThroughBox([p[0], p[1], mid], [q[0], q[1], mid], box, eps) || segmentThroughBox(p, q, box, eps);
}

/**
 * The "surround" bonus for a melee attack: +1 per opponent flanking the target, up to the attacker's Proficiency
 * Bonus; 0 when the target isn't flanked or the attacker isn't one of its opponents.
 * @param {TokenDocument} attackerToken
 * @param {TokenDocument} targetToken
 * @returns {number}
 */
export function surroundBonus(attackerToken, targetToken) {
  const scene = attackerToken?.parent;
  if ( !scene || (targetToken?.parent !== scene) || (attackerToken === targetToken) ) return 0;
  if ( Creatures.relation(attackerToken.actor, targetToken.actor, scene) !== "enemy" ) return 0;
  const flankers = flankersOf(targetToken);
  if ( !flankers.length ) return 0;
  const ranged = opt("flankingRanged") ? rangedContributors(targetToken).filter(t => !flankers.includes(t)) : [];
  const pb = Number(attackerToken.actor?.system.attributes?.prof ?? 0) || 2;
  return Math.min(flankers.length + ranged.length, pb);
}

/* -------------------------------------------- */
/*  Variant "surround": ranged attackers        */
/* -------------------------------------------- */

/*
 * Setting flankingRanged (only with "surround"; on by default): ranged attacks (weapons, thrown weapons, spells) against
 * a flanked creature get the bonus too, and ranged attackers add to it. A creature that made a ranged attack against a
 * target during its turn adds +1 to that target's flank bonus from the end of that turn until the end of its next
 * turn; if it attacks the target at range again on that next turn, it keeps adding. Nothing that happens to it in
 * between (Incapacitated, out of sight) ends that early. Ranged attackers only add to the bonus: the target must still
 * be flanked by two melee opponents on opposite sides.
 *
 * Kept on the attacker's token, flag `rangedFlank`: { pending: [target token ids attacked at range this turn],
 * active: [target token ids it is adding to] }. Its owner writes `pending` when it rolls; at the end of its turn the
 * lead GM moves pending to active (combatTurnChange); the flag goes when the combat ends.
 */
const MODULE_ID = "alivas-engine-of-triggers";

/**
 * Creatures adding to a target's flank bonus with ranged attacks: they made one against it during their last turn. The
 * distraction an attack causes doesn't depend on what happens to the attacker afterwards, so nothing else is checked
 * (not sight, Incapacitated or a changed side): it lasts until the end of its next turn regardless (maintainer).
 * @param {TokenDocument} targetToken
 * @returns {TokenDocument[]}
 */
export function rangedContributors(targetToken) {
  const scene = targetToken?.parent;
  if ( !scene || !targetToken.actor ) return [];
  return scene.tokens.filter(t => (t !== targetToken)
    && (t.getFlag(MODULE_ID, "rangedFlank")?.active ?? []).includes(targetToken.id));
}

/** Is this attack ranged: a ranged attack activity (weapon or spell), or a thrown weapon? */
function isRangedAttack(activity, attackMode) {
  return (activity?.attack?.type?.value === "ranged") || String(attackMode ?? "").startsWith("thrown");
}

/**
 * `dnd5e.rollAttackV2` (the attacker's client): remember a ranged attack's target for the end of the attacker's turn.
 * @param {Roll[]} rolls
 * @param {{subject: Activity}} data
 */
async function onRollAttack(rolls, { subject: activity }={}) {
  if ( (opt("flanking") !== "surround") || !opt("flankingRanged") ) return;
  if ( !isRangedAttack(activity, rolls?.[0]?.options?.attackMode) ) return;
  const attackerToken = Creatures.tokenFor(activity.actor, canvas.scene);
  if ( !attackerToken?.inCombat || !attackerToken.isOwner ) return;
  const ids = Array.from(game.user.targets ?? []).map(t => t.document).filter(d => d?.parent === attackerToken.parent).map(d => d.id);
  if ( !ids.length ) return;
  const flag = attackerToken.getFlag(MODULE_ID, "rangedFlank") ?? {};
  const pending = Array.from(new Set([...(flag.pending ?? []), ...ids]));
  await attackerToken.setFlag(MODULE_ID, "rangedFlank", { pending, active: flag.active ?? [] });
}

/**
 * `combatTurnChange` (lead GM): the creature whose turn just ended now adds to the targets it attacked at range during
 * it, and stops adding to any it didn't.
 * @param {Combat} combat
 * @param {{combatantId: string|null, round: number}} prior
 * @param {{combatantId: string|null, round: number}} current
 */
async function onTurnChange(combat, prior, current) {
  if ( !Creatures.isLeadGM() || !prior?.combatantId ) return;
  if ( (prior.combatantId === current?.combatantId) && (prior.round === current?.round) ) return;
  const token = combat.combatants.get(prior.combatantId)?.token;
  const flag = token?.getFlag(MODULE_ID, "rangedFlank");
  if ( !flag ) return;
  if ( !flag.pending?.length ) await token.unsetFlag(MODULE_ID, "rangedFlank");
  else await token.setFlag(MODULE_ID, "rangedFlank", { pending: [], active: flag.pending });
}

/** `deleteCombat` / combat ended (lead GM): nobody keeps adding. */
async function clearRangedFlank(combat) {
  if ( !Creatures.isLeadGM() ) return;
  for ( const c of combat.combatants ) {
    if ( c.token?.getFlag(MODULE_ID, "rangedFlank") ) await c.token.unsetFlag(MODULE_ID, "rangedFlank");
  }
}

/**
 * `dnd5e.preRollAttackV2`: apply flanking to a melee attack against the single selected target.
 * @param {object} config   Attack roll process configuration (config.subject is the attack activity).
 * @param {object} dialog   Dialog configuration.
 * @param {object} message  Message configuration (message.data.flavor).
 */
function onPreRollAttack(config, dialog, message) {
  const mode = opt("flanking");
  if ( !mode || (mode === "off") ) return;
  const activity = config.subject;
  // Melee only (a thrown weapon is a ranged attack), except with surround's ranged option.
  const rangedOk = (mode === "surround") && opt("flankingRanged");
  if ( isRangedAttack(activity, config.attackMode) ? !rangedOk : (activity?.attack?.type?.value !== "melee") ) return;
  const targets = Array.from(game.user.targets ?? []);
  if ( targets.length !== 1 ) return;                                         // multi-target melee: not handled
  const attackerToken = Creatures.tokenFor(activity.actor, canvas.scene);
  const targetToken = targets[0].document;
  if ( !attackerToken || !targetToken ) return;
  if ( mode === "surround" ) {
    const bonus = surroundBonus(attackerToken, targetToken);
    if ( !bonus ) return;
    config.rolls ??= [{}];
    config.rolls[0] ??= {};
    config.rolls[0].parts = [...(config.rolls[0].parts ?? []), String(bonus)];
    if ( message?.data ) message.data.flavor = `${message.data.flavor ?? ""} (flanked: +${bonus})`;
    return;
  }
  if ( !isFlanking(attackerToken, targetToken) ) return;

  if ( mode === "advantage" ) config.advantage = true;
  else {
    const part = (mode === "plus2") ? "2" : String(opt("flankingFormula") ?? "").trim();
    if ( !part ) return;
    config.rolls ??= [{}];
    config.rolls[0] ??= {};
    config.rolls[0].parts = [...(config.rolls[0].parts ?? []), part];
  }
  if ( message?.data ) message.data.flavor = `${message.data.flavor ?? ""} (flanking)`;
}

/* -------------------------------------------- */
/*  Display: who counts                         */
/* -------------------------------------------- */

/*
 * Setting flankingDisplay: while this user targets exactly one creature, lines on the map (this client only) join the
 * target to everyone who counts toward flanking it, with a label over it.
 *   Surround: each opponent threatening it, gold when it is flanked and grey while it isn't (no two on opposite
 *             sides); ranged attackers adding to it (flankingRanged) in blue. Label "Flanked +N" (N for the selected
 *             token's attack, capped by its Proficiency Bonus; with no selected opponent, the uncapped count) or
 *             "Not flanked".
 *   Other variants: the selected token and the allies flanking with it, gold. Label "Flanking".
 * Redrawn when targets, selection, tokens, effects, items or HP change.
 */
let overlay = null;
let redrawQueued = false;

const COLOURS = { flank: 0xf2c94c, idle: 0x9a9a9a, ranged: 0x5aa9ff };

function queueRedraw() {
  if ( redrawQueued ) return;
  redrawQueued = true;
  requestAnimationFrame(() => { redrawQueued = false; drawOverlay(); });
}

function clearOverlay() {
  if ( overlay && !overlay.destroyed ) overlay.destroy({ children: true });
  overlay = null;
}

/**
 * What the display shows for a target.
 * @param {TokenDocument} targetToken
 * @param {TokenDocument|null} attackerToken  The user's selected token, if any.
 * @returns {{lines: {from: TokenDocument, colour: number}[], label: string}|null}
 */
export function flankDisplayFor(targetToken, attackerToken) {
  const mode = opt("flanking");
  if ( !mode || (mode === "off") || !targetToken?.actor ) return null;
  if ( mode === "surround" ) {
    const threatening = threateningOf(targetToken);
    const flanked = flankersOf(targetToken).length > 0;
    const ranged = (flanked && opt("flankingRanged")) ? rangedContributors(targetToken).filter(t => !threatening.includes(t)) : [];
    if ( !threatening.length ) return null;
    const lines = [...threatening.map(t => ({ from: t, colour: flanked ? COLOURS.flank : COLOURS.idle })),
      ...ranged.map(t => ({ from: t, colour: COLOURS.ranged }))];
    let label = "Not flanked";
    if ( flanked ) {
      const opponent = attackerToken && (Creatures.relation(attackerToken.actor, targetToken.actor, targetToken.parent) === "enemy");
      label = `Flanked +${opponent ? surroundBonus(attackerToken, targetToken) : (threatening.length + ranged.length)}`;
    }
    return { lines, label };
  }
  if ( !attackerToken ) return null;
  const partners = flankPartners(attackerToken, targetToken);
  if ( !partners.length ) return null;
  return { lines: [attackerToken, ...partners].map(t => ({ from: t, colour: COLOURS.flank })), label: "Flanking" };
}

function drawOverlay() {
  clearOverlay();
  if ( !canvas?.ready || !opt("flankingDisplay") ) return;
  const targets = Array.from(game.user.targets ?? []);
  if ( targets.length !== 1 ) return;
  const target = targets[0];
  const attacker = canvas.tokens.controlled.find(t => t !== target)?.document ?? null;
  let show = null;
  try { show = flankDisplayFor(target.document, attacker); } catch(err) { console.error(`${MODULE_ID} | flanking display`, err); }
  if ( !show ) return;
  overlay = new PIXI.Container();
  overlay.eventMode = "none";
  const g = overlay.addChild(new PIXI.Graphics());
  const to = target.center;
  const w = Math.max(3, canvas.dimensions.size / 25);
  for ( const { from, colour } of show.lines ) {
    const c = from.object?.center;
    if ( !c ) continue;
    g.lineStyle({ width: w, color: colour, alpha: 0.85, cap: "round" });
    g.moveTo(c.x, c.y).lineTo(to.x, to.y);
    g.lineStyle(0);
    g.beginFill(colour, 0.85).drawCircle(c.x, c.y, w * 2).endFill();
  }
  const style = CONFIG.canvasTextStyle.clone();
  style.fontSize = Math.max(18, Math.round(canvas.dimensions.size / 4));
  const text = overlay.addChild(new foundry.canvas.containers.PreciseText(show.label, style));
  text.anchor.set(0.5, 1);
  text.position.set(to.x, target.y - 4);
  canvas.interface.addChild(overlay);
}

/** Register the flanking hook (called once from main.mjs during init). */
export function registerFlanking() {
  Hooks.on("dnd5e.preRollAttackV2", onPreRollAttack);
  Hooks.on("dnd5e.rollAttackV2", onRollAttack);
  Hooks.on("combatTurnChange", onTurnChange);
  Hooks.on("deleteCombat", clearRangedFlank);
  // Display (this client only).
  Hooks.on("canvasReady", queueRedraw);
  Hooks.on("canvasTearDown", clearOverlay);
  Hooks.on("targetToken", user => { if ( user === game.user ) queueRedraw(); });
  Hooks.on("controlToken", queueRedraw);
  Hooks.on("sightRefresh", queueRedraw);   // sight checks after a move only settle once vision is recomputed
  Hooks.on("refreshToken", (token, flags) => { if ( flags?.refreshPosition || flags?.refreshSize ) queueRedraw(); });
  for ( const hook of ["updateToken", "createToken", "deleteToken", "updateActor", "createActiveEffect", "deleteActiveEffect",
    "updateActiveEffect", "updateCombatant", "createItem", "updateItem", "deleteItem", "updateScene"] ) Hooks.on(hook, queueRedraw);
  Hooks.on("updateSetting", setting => { if ( String(setting.key ?? "").startsWith(`${MODULE_ID}.flanking`) ) queueRedraw(); });
}
