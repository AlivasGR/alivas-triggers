# T-034 — Table feedback: dead creatures react, holds outlive their holder, Disengage, flanking display

- **Status:** in-progress
- **Foundry:** test
- **Owner:** Alivas
- **Area:** engine, box

## Reported (maintainer, after a session)
1. Divine Smite seems to reroll the weapon damage too.
2. A Rogue who took Disengage as a Bonus Action still drew Opportunity Attacks.
3. Dead NPCs still get Opportunity Attacks.
4. A display of who counts toward flanking (surround).
5. Sneak Attack is offered more than once per turn.
6. Effects such as the Mimic's Pseudopod grapple stay after the Mimic is dead.
7. Reaction popups reach players late and slow the game.

## Done
- **Out of the fight** (`creatures.mjs` `outOfFight`): one of dead / incapacitated / paralyzed / petrified / stunned /
  unconscious, **or 0 HP**, or the combatant marked **Defeated**. A monster at 0 HP that nobody marked dead had only
  "bloodied" and kept reacting. Used for reactions (all windows), Opportunity Attacks, Sneak Attack's "ally near the
  target", flanking (both variants) and tether holders.
- **Holds end with their holder** (`maneuvers.mjs`): besides engine tethers, any effect granting Grappled whose origin
  is the holder's item (a monster attack's "the target has the Grappled condition") ends when the holder is out of the
  fight (checked on HP changes, Defeated toggles, status effects) or its token is deleted (2024 Grappled: ends if the
  grappler is Incapacitated). A chat line says why.
- **Disengage fallback** (`reactions.mjs`): using any activity named "Disengage" (or an unnamed activity of an item
  named so) marks the actor `disengagedTurn` = the combat turn; that turn its movement offers no Opportunity Attacks,
  even if the item applies no Disengaged effect.
- **Box:** Sneak Attack and Cunning Action patches (v2) also match dnd5e's own 2024 rogue features (book "SRD 5.2",
  `dnd5e.classes24`). Before, a rogue built from dnd5e's compendium got no patch at all: its Disengage applied nothing.
- **Flanking display** (`flanking.mjs`, setting `flankingDisplay`, default on): with exactly one target, lines join it to
  everyone who counts. Surround: threatening opponents in gold (flanked) or grey (not yet), ranged contributors in
  blue, label "Flanked +N" (N for the selected token, capped by its PB) or "Not flanked". Other variants: the selected
  token and its flanking allies, label "Flanking". This client only; redrawn on target/selection/token/effect/HP/
  vision changes.

Live-tested 2026-11-29 (Foundry 14.370, dnd5e 6.1.1, ZZ scene, cleaned up):
- Divine Smite on a Longsword hit, attack modes "damage" and "full", normal and critical: one weapon damage roll, the
  smite rolled once and added once (HP checked). **Not reproduced.**
- Sneak Attack in combat, two hits in one turn: offered on the first only. **Not reproduced.**
- Opportunity Attack offered on leaving reach (control); none after the patched Cunning Action Disengage; none after an
  unpatched "Disengage" activity with no effect; none from a reactor at 0 HP; none from a Defeated reactor.
- A Grappled effect with the dummy's item as origin ends at 0 HP, on Defeated, and when its token is deleted; another
  creature's HP change leaves it.
- Display: "Flanked +2" with flankers opposite; "Not flanked" diagonal or opposite-corner-off; "Not flanked" when the
  ally drops to 0 HP; correct right after a move.

### Reaction popups (maintainer, 2026-12-01)
Rulings: timeout 10 s; a "remember answer" toggle, default off, per reaction and actor pair; reset by right-clicking
the actor (player or GM); popups appear together and the timing is resolved afterwards; a bar that empties along the top
instead of a countdown.
- `reactions.mjs`: prompting (`askChoice`, `askAll`) is split from using (`useChosen`, run on the controller's client;
  socket `reactionUse`, 120 s limit since dnd5e dialogs may open). Every window (hitBy/d20Succeeded, saves, failed
  checks, damageIncoming, spellCast, d20Rolling, Opportunity Attacks) asks all its reactors at once, then
  `resolveInOrder` uses the answers in the window's order (the creature it happens to first, then combat order),
  checking first that the moment is still open (still hits / succeeds / fails / damage left / not countered / no
  earlier d20Rolling pick / mover still up); otherwise "isn't needed any more — not used, nothing spent". The attacker's
  own "hitting" options stay one popup after another (same creature).
- Remembered answers: actor flag `reactionMemory` `[{ who, whoName, option, label, answer }]` on the reactor, keyed
  by option id and counterpart uuid (attacker for hitBy/d20Succeeded, the creature hit for hitting, the saver / checker
  / damaged creature, caster, roller, mover). Skip + box stores "skip" for every option shown (not offered again);
  picking + box stores "use" (taken without a popup). A timed-out popup remembers nothing. Unlinked tokens keep their
  own. Reset: actor directory context menu "Reset reaction defaults" (that actor and its unlinked tokens on every
  scene, for owners) and a Token HUD button (that token).
- Popup: a 5 px bar along the top drains over the timeout (CSS animation); several popups on one client cascade.
- Timeout default 30 → 10 s; `defaultsApplied` step 2 moves a world still storing 30 to 10 and whispers the GM. The
  concentration and save popups use the same setting.

Live-tested 2026-12-01 (GM client): migration 30 → 10 with the whisper; target and bystander popups open together
(bar 10 s, remember box, cascaded); both chose, answered out of order: the target's AC reaction resolved first (miss),
the bystander's "not needed, nothing spent"; both time out cleanly; remembered skip suppresses that popup only;
remembered use is applied with no popup; directory entry visible only with memory, reset clears it; HUD button shown.

### Resolution order (maintainer, 2026-12-01: "B, falling back to A's order on timeout")
- Default order: the creature the moment happens to first (where the window puts it), then initiative order from the
  current turn (`initiativeOrder`; was the order combatants were added). Opportunity Attacks likewise.
- When two or more creatures chose a reaction to one moment, the controller of the creature whose turn it is (out of
  combat: the GM) gets "Reactions — order": ▲/▼ rows, "Resolve in this order", the same draining bar; timeout keeps
  the default order (2024 PHB p. 374, Simultaneous Effects). A changed order is posted to chat. Damage changes
  (`damageNext`) apply in that order too.
- `useOption` refuses a reaction when the creature's Reaction is already used (two windows asking it at once, e.g. an
  Opportunity Attack and Shield): "isn't used — already used its Reaction", nothing spent.

Live-tested 2026-12-01 (GM): Accelerate-style +20 and Decelerate-style −40 on one hit: ordering popup on the
attacker's turn, reordered Accelerate first → 0 damage; untouched (timeout) → initiative order, Decelerate first →
20 damage. Two counters on one spell: order popup; the first counters, the second "not needed, nothing spent". A
reaction offered after the creature's Reaction was used: refused with the note.

### Counterspell can be counterspelled (maintainer, 2026-12-01: "Yes, allow it")
- `main.mjs` patched `use`: a spell cast as a reaction opens the spellCast window too (only `usage[MODULE_ID].noCounter`
  skips it). When countered, `usage[MODULE_ID].state.countered` is set.
- `useOption` takes the Reaction BEFORE using it (combatant flag + an in-memory `holding` set that `reactionUsed`
  checks), so the caster isn't offered a reaction inside its own nested window. Cancelled before it happened: the
  Reaction is given back (`unmarkReactionUsed`, GM relay `unmarkReaction`). Countered: it stays spent, no slot spent
  (2024 Counterspell). The chat line now says so.
- Live-tested 2026-12-01 (GM): enemy casts → our wizard's Counterspell → the enemy wizard's Counterspell on it (our
  wizard not offered anything in that window); ours is countered, its Reaction stays used, the original spell goes off.

## Left
- Ready (T-017) is still not wired in.
- Reaction popups not run with a player client (socket paths `reactionPrompt` / `reactionUse` untested live).
- **Pack the Box** (`npm run pack`, Foundry closed) before release: the two rogue patches are changed in source only and
  weren't live-tested matching an SRD 5.2 item.
- 56 of 151 Box patches match only book "PHB 2024" (Plutonium); dnd5e's own SRD 5.2 copies of those features aren't
  patched. Needs a pass (follow-up task).
- Divine Smite reroll and Sneak Attack twice per turn: need the table's details (who rolled, attack mode, in combat or
  not, on whose turn).
- Out of combat, oncePerTurn reactions (Sneak Attack) aren't limited at all (no turns to count).
- Not run with a player client.

## Log
- 2026-11-29 — Claude (Opus 5.5): reproduced and fixed 2, 3, 4, 6; could not reproduce 1 and 5.
