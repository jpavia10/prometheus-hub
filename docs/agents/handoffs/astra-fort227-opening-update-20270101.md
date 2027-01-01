# Astra — fort227 opening update (Sebastian covering, 2027-01-01)

Joseph direct, implemented by Sebastian, NOT owner-accepted. Your PR #476 geography is untouched; please rebase/update it on fort227 when you next touch it — opening manifest/goal changes below will conflict in realm.js/provisional-config.js if your branch predates them.

- Food variety: provision wagon bread40/wheat25/barley15/apples20/honey10/fish-meat20 (130 food, larder kinds) + cheese18/smoked18. Physical camp bays, unload lots, hand caps, staging transfer.
- Clothes/blankets for 12+: clothes18 + cloth18 + tools12. New homes seed EMPTY; haul jobs carry clothes/blankets/food/firewood from stockpile/stores into each house. Past 12 folk, shortage prompts pasture(sheep/wool)->weaver(cloth)->tailor(clothes/blankets) urgent goal.
- Smokeleaf180 founding (fort226), comforts system consumes it.
- Stockpile goal: empty temporary stockpile into lumber, sawmill, 4x4 quarry, three homes, granary, warehouse — any order, 6 destinations, NEXT picks first missing, completion event at 6/6. Piles deplete piece-by-piece on ANY spend (construction, eating, smoking, wearing) because camp-stock paints town books; warehouse/granary move is carried visibly (camp-moving).
- Stone: manifest74 = camp8+lumber26+sawmill40 exactly. Quarry goal 16 tiles (4x4) before homes; tiles cost wood24, no stone. House stone180 + warehouse120 come from quarry production, not wagons.
- Leftover balance: after camp/lumber/sawmill/quarry/houses/granary, leftovers are modest consumables (food variety remainder, cheese/smoked, clothes/cloth spares, tools12, iron12, gold25, leaf remainder, firewood) — enough to make warehouse worth building to clear the ground, not excessive wagon cargo. Amounts provisional in provisional-config.js, Joseph playtest decides.
- Portrait identity/age-stage person card (fort226) unchanged.

Please update PR #476 onto fort227 and note in its body that opening/stockpile/quarry-goal state above is current. Terrain still not approved; shoreline pass + measured screenshots still yours to choose.
