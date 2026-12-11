/* Proposed inquiry routes; no owner-confirmed assertions. */
export default {
 "schema":"athenaeum.knowledge/1",
 "entities":[
  {"namespace":"inquiry","id":"unused-space","kind":"question","title":"What can we do with unused space?","aliases":["unused space","underused land","unused corners"],"provenance":{"source":"Owner discussion, framework regeneration","actor":"ChatGPT","basis":"Editorial interpretation of proposed farmland discovery routes; not a historical owner statement."}},
  {"namespace":"inquiry","id":"energy-generation","kind":"topic","title":"Energy generation","aliases":["power generation","wind generation"],"provenance":{"source":"Owner discussion and shipped seed tags","actor":"ChatGPT","basis":"Proposed inquiry route, supported by wind energy tag."}},
  {"namespace":"inquiry","id":"agricultural-design","kind":"topic","title":"Agricultural design","aliases":["farm design","agriculture design"],"provenance":{"source":"Owner discussion and shipped seed tags","actor":"ChatGPT","basis":"Proposed inquiry route, supported by agriculture and irrigation tags."}},
  {"namespace":"inquiry","id":"dual-use-infrastructure","kind":"principle","title":"What can existing infrastructure do twice?","aliases":["dual use infrastructure","infrastructure reuse","dual use"],"provenance":{"source":"Owner-supplied framework example","actor":"ChatGPT","basis":"Proposed inquiry label, not an attributed historical claim."}}
 ],
 "relations":[
  {"id":"inquiry:farmland:unused-space","from":"athenaeum/inquiry/unused-space","to":"athenaeum/idea/imp20261113-63","type":"asks","status":"proposed","reason":"The idea explicitly describes dead zones and four empty spots around pivot circles.","provenance":{"source":"vault:imp20261113-63","actor":"ChatGPT","basis":"title and example body"}},
  {"id":"inquiry:farmland:energy-generation","from":"athenaeum/inquiry/energy-generation","to":"athenaeum/idea/imp20261113-63","type":"about","status":"proposed","reason":"The title names wind turbines, and the seed has a wind energy tag.","provenance":{"source":"vault:imp20261113-63","actor":"ChatGPT","basis":"title; tags"}},
  {"id":"inquiry:farmland:agricultural-design","from":"athenaeum/inquiry/agricultural-design","to":"athenaeum/idea/imp20261113-63","type":"about","status":"proposed","reason":"The idea proposes infilling pivot circles; its tags include agriculture and irrigation.","provenance":{"source":"vault:imp20261113-63","actor":"ChatGPT","basis":"title; tags"}},
  {"id":"inquiry:farmland:dual-use","from":"athenaeum/inquiry/dual-use-infrastructure","to":"athenaeum/idea/imp20261113-63","type":"applies-principle","status":"proposed","reason":"The title combines farm design and wind turbines; the example refinement mentions a shared road. This is an editorial association, not proof of feasibility.","provenance":{"source":"vault:imp20261113-63","actor":"ChatGPT","basis":"title; chain[1].text"}}
 ]
};
