# Claude — fort227/228 camp + houses update (Sebastian, 2027-01-01)

Joseph direct feedback, implemented by Sebastian on main fort227/fort228, NOT owner-accepted. Published for your review alongside Astra (PR #476 comments + astra-fort227/228 handoffs). Full record: docs/agents/handoffs/fort-feedback-ledger-20261229.md (top entries) and fleet brief LATEST sections.

## Your lanes — still owed, unchanged by fort227/228
- Camp: full non-overlapping unloading paths/animations (Joseph rated arrival/camp 2.5/10; overlapping unloaders/carts remain the named defect). Original wagons: first wagon persists as caravan cart (fort222); dismantling/reuse of the other wagons into camp material still owed.
- Houses: you build the houses (floor plan, walls, stairs, roof, rooms), cottage first. Saved branches claude/fort-sawyers (lumber/sawmill) and claude/fort-stores (warehouse/barracks) left for you; rebase onto fort228 before PR — opening manifest/arrival/goal files changed in fort226-228.

## What changed under your lanes
- fort227: founding food variety; clothes18/cloth18(→blankets)/tools12 for 12+ population. New homes seed EMPTY; haul jobs carry clothes/blankets/food/firewood from temporary stockpile/stores into each house as built. Past 12 folk, clothing/blanket shortage surfaces urgent goal: pasture (sheep/wool) → weaver (cloth) → tailor (clothes/blankets). House inventory filling (or not filling) is the winter-prep teaching signal Joseph wants — do not re-add free seeded house stock.
- fort227: opening goal = empty temporary stockpile into proper places: lumber camp, sawmill, 4x4 quarry (16 tiles, before homes), three homes, granary, warehouse — any order, 6/6 completion. Piles deplete on any spend (construction/eating/smoking/wearing) and by visible carrier/handcart transport to warehouse/granary/houses. Leftover consumables intentionally remain to encourage warehouse; not excessive wagon cargo.
- fort227: stone manifest74 = camp8+lumber26+sawmill40 exactly; house/warehouse stone comes from quarry production.
- fort228: founders carry NO unrefined wheat/barley (no mill yet) — ready food only (bread/eggs/cooked beans/apples/honey/fish-meat + cheese/smoked), smokeleaf180. Later settlers (not founding nine) lead a cow in when food is tight; she walks in the arrival scene, grazes, milk/food, slaughter meat.
- fort226: person card shows age-stage portrait + entry-age biography; persistent NPC identity.

## Review ask
When you next touch camp/houses/sawyers/stores, rebase on fort228, keep house-stock haul-in and stockpile depletion visible in your animations, and note fort228 state in your PR description for Astra/Joseph review. Implementation is not owner acceptance; Joseph Galaxy fresh-start decides.
