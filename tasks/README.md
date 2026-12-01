# Tasks

Open work, handoffs and work logs. One file per task: `T-<nnn>-<slug>.md`. Next free number: **T-036**.

**Foundry?** column: `no` = can be done fully without Foundry · `test` = the work is offline, only the final check
needs Foundry · `yes` = needs a running Foundry throughout.

| Task | Title | Status | Foundry? |
|---|---|---|---|
| [T-001](T-001-future-levels.md) | Prepare automation for the party's future levels (classes, subclasses, species, backgrounds, feats) | open | test |
| [T-002](T-002-live-test-backlog.md) | Live-test backlog: things built but not yet exercised in a real game flow | needs-live-test | yes |
| [T-003](T-003-srd-copies.md) | Match dnd5e SRD 2024 copies of every patched item | open | test |
| [T-004](T-004-remaining-masteries.md) | Weapon masteries Nick, Cleave, Push | open | test |
| [T-005](T-005-cover.md) | Cover as an effect rule (half / three-quarters), used by the Keywand of the Stars | open (cover itself built in v0.10.0: `cover.mjs`; Keywand still to wire) | test |
| [T-006](T-006-generators-in-repo.md) | Patch generators as public, rerunnable scripts | open | no |
| [T-007](T-007-deflect-redirect-type.md) | Deflect Attacks: redirect keeps the attack's damage type | open | test |
| [T-008](T-008-healers-kit-stabilize.md) | Healer's Kit / Medicine: stabilize a dying creature | open | test |
| [T-009](T-009-slow-fall.md) | Monk Slow Fall: reduce falling damage | open | test |
| [T-010](T-010-npc-condition-riders.md) | Condition riders on monster attacks (save-ends, bite → poisoned…) | open | test |
| [T-011](T-011-2014-variants.md) | 2014 variants of patched items, as separate patches | open | test |
| [T-012](T-012-editor-coverage-audit.md) | Editor coverage audit: every engine field reachable and described | done (v0.10.0) | test |
| [T-013](T-013-unit-tests.md) | Node unit tests for the pure parts (filters, formulas, patch matching, editor converters) | open | no |
| [T-014](T-014-uses-bug-items.md) | Items whose attack spends uses they don't have (Dagger, Rope, Hooded Lantern) | open | test |
| [T-015](T-015-paladin-barbarian-monk-species.md) | Aasimar, Lizardfolk, Paladin / Barbarian (Wild Magic) / Monk (Astral Self) to level 3 | needs-live-test | test |
| [T-016](T-016-stage-preset-review.md) | Visual review of the Stage's animation presets (Box items, conditions) | needs-live-test | yes |
| [T-017](T-017-ready-action.md) | Ready action: full automation (on hold; today Ready only spends the reaction) | open | test |
| [T-018](T-018-v010-open-items.md) | v0.10.0 follow-ups: unverified items, placeholders to confirm, session feedback | open | test |
| [T-019](T-019-unarmed-fighting.md) | Unarmed Fighting (2024 Fighting Style): damage swap and grapple damage | done | test |
| [T-020](T-020-weapon-option-spell-ability.md) | Weapon options use their spell's casting ability (Magic Initiate) | done | test |
| [T-021](T-021-pact-blade-unseen-alert.md) | Pact of the Blade (conjure, bond, invocations), Sacred Weapon, damage type choice, unseen attackers, Alert 2014/2024, Misty Step | needs-live-test | test |
| [T-022](T-022-concentration-graze.md) | Concentration popup for connected players; Graze fixes; reaction options skip unprepared spells and duplicates | done | test |
| [T-023](T-023-wardaway.md) | Wardaway (FRHoF): range/target fix, scaling, slow + action-or-bonus rider, Constructs/Undead auto-succeed | done | test |
| [T-024](T-024-player-workflow-defaults.md) | Player workflow defaults: manual attack and save rolls, automatic damage and effects | done | test |
| [T-025](T-025-alliances.md) | Alliances (baseline) — superseded by T-026 factions | done | test |
| [T-026](T-026-factions-spec.md) | Factions: per-scene relations table, perspective colours, disposition sync, pickers, movement, flanking, Dominate (built on branch alliances) | done | test |
| [T-027](T-027-metamagic-charm-swing.md) | Twinned Spell upcast, complete Charm/Dominate patches, Swing Creature, new perspective rule (branch alliances) | done | test |
| [T-028](T-028-factions-migration.md) | Factions: existing tokens keep their side on first load (migration) | done | test |
| [T-029](T-029-flanking-surround.md) | Flanking variant "surround": +1 per flanker up to PB, size and elevation | needs-live-test | test |
| [T-030](T-030-sky-below-c2.md) | Sky Below Chapter 2: Eye Rays, Web, Slow, Greater Restoration, Spell Immunity, Haul, Araj traps (Box only) | done | test |
| [T-031](T-031-sky-below-c2-update.md) | Sky Below Chapter 2 update: Shedrak's staff, Spectator, Shield Guardian, door glyphs, ward effects, The Welcome (Box only) | done | test |
| [T-032](T-032-torch-light.md) | Torch: a lit torch sheds light for whoever holds it, including a loot pile | done | test |
| [T-033](T-033-throwing-items.md) | Throwing items: improvised throws by weight and Strength, Thrown weapons land, lit torches land lit | done | test |
| [T-034](T-034-table-feedback-fixes.md) | Table feedback: 0-HP/Defeated creatures out of the fight, holds end with the holder, Disengage fallback, flanking display | in-progress | test |
| [T-035](T-035-mm-monster-patches.md) | Box patches: Mimic (Pseudopod, Bite, Adhesive, Shape-Shift), Animated Armor and Helmed Horror Multiattack, Magic Resistance, Eye Rays v2 | done | test |

Statuses: `open` · `in-progress` · `needs-live-test` · `blocked` · `done`. Keep this table in sync when you change a
task's status. Done tasks stay listed until the next release, then the file is deleted (git keeps it).

---

## Template

Copy this into a new `T-<nnn>-<slug>.md`, add a row above, bump "Next free number".

```markdown
# T-<nnn> — <title>

- **Status:** open | in-progress | needs-live-test | blocked | done
- **Foundry:** no | test | yes
- **Owner:** <name or blank>
- **Area:** engine | box | editor | tooling | docs

## Goal
One paragraph: the outcome, in rules terms and in engine/box terms.

## Sources
5etools entries (file + name), dnd5e packs/_source entries, anything else (and why 5etools didn't cover it).

## Plan
Numbered steps. Name the existing engine pieces reused; name any new generic piece and where it goes.

## Acceptance
Checklist that proves it works. Mark each with how it was verified: (offline) / (live) / (not yet).
- [ ] …

## Done
What exists now: files, patch ids + versions, commits.

## Left
What the next person does first. Be specific enough to start without reading anything else.

## Log
- YYYY-MM-DD — <who/agent>: what was done, what was learned, what failed. Newest last.
```

### Writing for the next agent

* State facts, not intentions. "`sneak-attack-phb-2024.json` v1 written, untested" — not "I think this should work".
* Name files, ids, functions and settings exactly. Quote the rules text you implemented only as a short paraphrase
  and cite the 5etools entry.
* List every assumption you couldn't verify (e.g. "assumed Plutonium stores the subclass as `system.identifier:
  warrior-of-mercy`").
* For untested work, write the exact live-test steps: actor setup, what to click, the expected numbers.
