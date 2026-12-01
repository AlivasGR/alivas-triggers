# T-035 — Box patches: Mimic, Animated Armor, Helmed Horror, Spectator (2025 MM)

- **Status:** done
- **Foundry:** test
- **Owner:** Alivas
- **Area:** box, engine

## Goal
Automate the 2025 Monster Manual features of four Sky Below Chapter 2 creatures that the Box didn't cover yet. Spectator
Eye Rays / Spell Reflection and Helmed Horror Spell Immunity existed (T-030, T-031).

## Sources
- 5etools `data/bestiary/bestiary-xmm.json`: Mimic (p. 212), Animated Armor (p. 16), Helmed Horror (p. 166), Spectator
  (p. 289).
- dnd5e 6.1.1 `dnd5e.actors24` (SRD 5.2): Mimic and Animated Armor items carry `_stats.compendiumSource`
  `Compendium.dnd-monster-manual.features.Item.mm…` (the official Monster Manual module's ids); Magic Resistance is
  `mmMagicResistanc`. Its Mimic has 1d4 acid where the 2025 MM has 1d8 (the patches use the MM).

## Patches (new, v1 unless noted)
| Patch | Mechanics |
|---|---|
| Pseudopod (Mimic) | 1d8 + mod bludgeoning + 1d8 acid; on a hit a Large or smaller target gets **Grappled (Mimic)**: engine tether (holder the mimic, escape DC 13, `escapeMode: disadvantage`, drag) and `attackedWith { advantage, by: source, item: ["bite"] }` |
| Bite (Mimic) | "Attack": 1d8 + mod piercing + 1d8 acid. "Bite (target Grappled by the mimic)": 2d8 + mod piercing + 1d8 acid, requires the mimic to be grappling the target. Advantage comes from the grapple effect |
| Adhesive (Object Form Only) | "Adhere" (special): the targeted Huge or smaller creature gets **Grappled (Adhesive)** (same hold) |
| Shape-Shift (Mimic) | "Object Form" (Bonus Action, effect on itself) / "True Form" (Bonus Action, ends it). While in Object Form, a melee hit from within 5 ft by a Huge or smaller attacker asks the GM whether the attacker touched it; yes → Grappled (Adhesive) |
| Multiattack (Animated Armor) | Extra Attack rule: one more Slam after a Slam |
| Multiattack (Helmed Horror) | Extra Attack rule: one more Arcane Sword |
| Magic Resistance | Advantage on saves against spells and magical effects (new engine rule). Matches any MM'25 / Monster Manual module Magic Resistance (same text on every monster) |
| Eye Rays (Spectator) **v2** | A ray already rolled this combat turn is rerolled |
Matching: Plutonium (`book "MM'25"`, page) and the Monster Manual module (`compendiumSource` + `owner`, or `name` +
`owner` where the module id isn't known: Helmed Horror, Spectator). Spell Reflection and Spell Immunity gained owner keys.

## Engine additions
- `attackedWith.item`: identifiers — only attacks with those items.
- Tether `escapeMode: "disadvantage" | "advantage"`: the escape action and `check` with `dc: "tether"` roll that way.
- Effect rule `saveAdvantageVsMagic`; `Workflow.isMagicalSource(item)` (spell, rarity, or `mgc` property) and
  `magicSaveAdvantage`; used by the save workflow and the trigger `save` action.
- Trigger `giveEffect` stamps a tether effect with the bearer as holder.
- `random` action `noRepeat: "turn"`.
- Follow-up attack popups are named after the feature (Multiattack) instead of always "Extra Attack".

## Done
Live-tested 2026-12-01 (GM; dnd5e SRD 5.2 Mimic and Animated Armor, hand-made Helmed Horror and Spectator with
MM'25 sources; all eight patched on creation):
- Pseudopod: `1d20 + 3 + 2`, `1d8 + 3` + `1d8` acid; Medium target grappled (tether DC 13, disadvantage, drag),
  Huge target hit but not grappled.
- Bite vs the grappled target: Advantage; the grappled version `2d8 + 3` + `1d8` acid; refused against a creature
  the mimic doesn't hold; plain Bite vs the Huge creature normal.
- Escape Grapple: `2d20dis`, broke free on 14 vs 13.
- Object Form → hit in melee → GM asked → yes → Grappled (Adhesive) held by the mimic; True Form ends Object Form;
  Adhere works on a Huge creature.
- Mimic at 0 HP: its grapple ends (T-034).
- Animated Armor: after a Slam, "Multiattack — target" picker; second Slam rolled.
- Helmed Horror: Wis save vs a spell `2d20adv`; no advantage for a mundane source; a creature without the rule gets
  none.
- Spectator: four Eye Rays in one turn gave four different rays.

## Left
- Adhere and the Object Form trigger don't check that the mimic is in Object Form for Adhere (the DM's call).
- Magic Resistance doesn't apply to saves rolled from a dnd5e chat card outside the engine's workflow (mode "off").
- The Spectator's Multiattack ("uses Eye Rays twice") isn't automated: use Eye Rays twice.
- Owner keys depend on the actor's name (a renamed Mimic only matches by Plutonium source).
- Not run with a player client.

## Log
- 2026-12-01 — Claude (Opus 5.5): built, packed and live-tested.
