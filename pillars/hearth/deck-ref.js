/* Hearth 37-row deck lumber/hardware BOM & 6 Kern/CRC inspection stages (Drive _kept). */
(function () {
  var CUTS = [
 {
  "n": 1,
  "item": "Deck ledger board (base)",
  "product": "2x8x12 ft Pressure-Preservative-Treated No. 2 Lumber (DF-Larch or Hem-Fir)",
  "qty": 2,
  "math": "23 ft deck width / 12 ft stock = 1.917 -> ceil(1.917) = 2 boards (24 lf stock for 23 ft ledger)",
  "rule": "Ledger board must be minimum nominal 2x8 pressure-preservative-treated No. 2 lumber, equal to or greater than deck joist depth.",
  "page": "Page 13 (Ledger Attachment Requirements) & Page 15 (Table 5 Note 5)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "The ledger shall be a minimum nominal 2x8."
 },
 {
  "n": 2,
  "item": "Deck ledger board (+10% waste)",
  "product": "2x8x12 ft Pressure-Preservative-Treated No. 2 Lumber (DF-Larch or Hem-Fir)",
  "qty": 3,
  "math": "23 ft / 12 ft = 1.917 -> 2 boards base; +10% waste = ceil(2 * 1.10) = ceil(2.20) = 3 boards",
  "rule": "10% waste allowance applied to base 2x8x12 PT ledger lumber count, rounded up to whole boards.",
  "page": "Page 15 (Table 5 Note 5)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Deck ledgers shall be minimum 2x8 pressure-preservative-treated No.2 grade lumber, or other approved materials as established by standard engineering practice."
 },
 {
  "n": 3,
  "item": "Field deck joists at 16 in OC (base)",
  "product": "2x8x10 ft Pressure-Preservative-Treated No. 2 Lumber (DF-Larch or Hem-Fir)",
  "qty": 19,
  "math": "23 ft * 12 in/ft / 16 in OC + 1 = 18.25 -> 19 joists (10 ft span <= 11 ft 1 in DF-Larch/Hem-Fir allowable; 2x8 min where guard posts attach)",
  "rule": "DF-Larch/Hem-Fir 2x8 joists at 16 in OC allow up to 11'-1\" span (40 psf DCA 6 baseline; confirm 60 psf CA live load with Kern County); joists carrying guard posts must be minimum 2x8.",
  "page": "Page 4 (Table 2 & Footnote 6)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Ledger shall be a minimum of 2x8 nominal. Joists and rim joists to which guard posts are attached shall be a minimum of 2x8 nominal."
 },
 {
  "n": 4,
  "item": "Field deck joists at 16 in OC (+10% waste)",
  "product": "2x8x10 ft Pressure-Preservative-Treated No. 2 Lumber (DF-Larch or Hem-Fir)",
  "qty": 21,
  "math": "23 ft * 12 in/ft / 16 in OC + 1 = 18.25 -> 19 joists; +10% waste = ceil(19 * 1.10) = ceil(20.90) = 21 joists",
  "rule": "10% waste allowance applied to 19 base joists at 16 in OC maximum spacing.",
  "page": "Page 4 (Substructure/Preparation)",
  "url": "https://assets.timbertech.com/content/dam/document-library/TimberTech/installation-guides/decking/TimberTech-Composite-Installation-Guide-ENG.pdf",
  "quote": "Joist spacing should never exceed 16\" on center. For a more rigid feel, 12\" may be preferred. However, all angled or commercial installations of decking require 12\" oc max."
 },
 {
  "n": 5,
  "item": "Mid-span solid wood joist blocking (base)",
  "product": "2x8x12 ft Pressure-Preservative-Treated No. 2 Lumber",
  "qty": 2,
  "math": "19 joists -> 18 bays * 14.5 in clear = 261 in = 21.75 lf (1 mid-span row at 5 ft, within 4-6 ft rule); ceil(21.75 / 12) = 2 boards",
  "rule": "Install solid wood blocking between each joist every 4 ft to 6 ft to prevent joist twisting and reduce gapping.",
  "page": "Page 4 (Substructure/Preparation)",
  "url": "https://assets.timbertech.com/content/dam/document-library/TimberTech/installation-guides/decking/TimberTech-Composite-Installation-Guide-ENG.pdf",
  "quote": "For best results, install solid wood blocking between each joist, placed every 4' - 6' within the structure, can help reduce movement or twisting of the joists."
 },
 {
  "n": 6,
  "item": "Mid-span solid wood joist blocking (+10% waste)",
  "product": "2x8x12 ft Pressure-Preservative-Treated No. 2 Lumber",
  "qty": 3,
  "math": "21.75 lf blocking -> 2 base boards; +10% waste = ceil(2 * 1.10) = ceil(2.20) = 3 boards",
  "rule": "10% waste allowance on mandatory solid wood blocking between joists every 4 ft to 6 ft.",
  "page": "Page 4 (Substructure/Preparation)",
  "url": "https://assets.timbertech.com/content/dam/wp-content/TimberTech-Advanced-PVC-Decking-Installation-Guide_ENG.pdf",
  "quote": "You MUST install SOLID WOOD BLOCKING between each joist, placed in rows at maximum every 4' - 6' within the structure using exterior grade screws."
 },
 {
  "n": 7,
  "item": "Front continuous rim joist (base)",
  "product": "2x8x12 ft Pressure-Preservative-Treated No. 2 Lumber",
  "qty": 2,
  "math": "23 ft front rim / 12 ft stock = 1.917 -> ceil(1.917) = 2 boards (24 lf stock)",
  "rule": "Attach a continuous rim joist to the ends of joists; minimum 2x8 nominal where guard posts attach.",
  "page": "Page 11 (Rim Joist Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Attach a continuous rim joist to the ends of joists as shown in Figure 11. Attach decking to the rim joist as shown in Figure 11."
 },
 {
  "n": 8,
  "item": "Front continuous rim joist (+10% waste)",
  "product": "2x8x12 ft Pressure-Preservative-Treated No. 2 Lumber",
  "qty": 3,
  "math": "23 ft front rim -> 2 base boards; +10% waste = ceil(2 * 1.10) = ceil(2.20) = 3 boards",
  "rule": "10% waste allowance applied to continuous front rim joist stock.",
  "page": "Page 11 (Rim Joist Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Attach a continuous rim joist to the ends of joists as shown in Figure 11."
 },
 {
  "n": 9,
  "item": "3-ply drop beam lumber (base)",
  "product": "2x10x12 ft Pressure-Preservative-Treated No. 2 Lumber (DF-Larch or Hem-Fir)",
  "qty": 6,
  "math": "3 plies * 23 ft = 69 lf; 69 lf / 12 ft stock = 5.75 -> ceil(5.75) = 6 boards (3-2x10 DF-Larch/Hem-Fir spans 9'-1\" > 7'-8\" bay)",
  "rule": "Per Table 3A for 10 ft joist span, a 3-2x10 DF-Larch/Hem-Fir beam allows up to 9'-1\" span between posts (40 psf baseline; verify for 60 psf CA live load).",
  "page": "Page 6 (Table 3A)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Beam depth must be equal to or greater than joist depth if joist hangers are used (see Figure 6, Option 3)."
 },
 {
  "n": 10,
  "item": "3-ply drop beam lumber (+10% waste)",
  "product": "2x10x12 ft Pressure-Preservative-Treated No. 2 Lumber (DF-Larch or Hem-Fir)",
  "qty": 7,
  "math": "3 plies * 23 ft = 69 lf -> 6 base boards; +10% waste = ceil(6 * 1.10) = ceil(6.60) = 7 boards",
  "rule": "10% waste allowance applied to 3-ply drop beam 2x10x12 lumber.",
  "page": "Page 5 (Beam Size & Assembly Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Deck beam spans shall be in accordance with Table 3 and can extend past the post face up to LB/4 as shown in Figure 3."
 },
 {
  "n": 11,
  "item": "Structural support posts (base)",
  "product": "6x6 Pressure-Treated No. 2 Post (AWPA UC4A Ground Contact)",
  "qty": 4,
  "math": "23 ft beam / 3 bays of 7 ft 8 in OC (<= 9 ft 1 in max 3-2x10 span) + 1 = 4 posts (height field-verify, <= 14 ft max)",
  "rule": "All deck support posts must be 6x6 nominal or larger, centered on footings, and cut ends field-treated with preservative.",
  "page": "Page 10 (Post Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "All deck post sizes shall be 6x6 (nominal) or larger, and the maximum height shall be in accordance with Table 4 and measured from grade or top of foundation, whichever is highest, to the underside of the beam."
 },
 {
  "n": 12,
  "item": "Concrete footings for support posts (base)",
  "product": "20 in dia. (or 18x18 in sq.) x 8 in thick min, 2,500 psi Concrete Footing",
  "qty": 4,
  "math": "1 footing per 6x6 support post = 4 footings (Table 4 for 8 ft beam span, <=10 ft joist span, 1,500 psf soil)",
  "rule": "Footings must bear on undisturbed soil at least 12 in below grade or below local frost line, whichever is deeper.",
  "page": "Page 11 (Footings) & Page 12 (Table 4)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "All footings shall bear on undisturbed soil at least 12 inches below the undisturbed ground surface or below the frost line, whichever is deeper."
 },
 {
  "n": 13,
  "item": "Ledger corrosion-resistant L-flashing (+10% waste)",
  "product": "4 in x 4 in x 10 ft Galvanized Steel 90-deg L-Flashing (min 0.019 in)",
  "qty": 3,
  "math": "23 ft ledger * 1.10 lap/waste = 25.3 lf -> ceil(25.3 / 10 ft piece) = 3 pieces (30 lf)",
  "rule": "Continuous corrosion-resistant metal flashing (min 0.019 in thick; no bare aluminum on copper-treated wood) is required at ledger-to-wall connections.",
  "page": "Page 3 (Minimum Requirements Item 11) & Page 13 (Siding and Flashing)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Flashing shall be corrosion-resistant metal [R703.8] of minimum nominal 0.019-inch thickness or approved non-metallic material."
 },
 {
  "n": 14,
  "item": "Wood deck boards — 2x6x12 staggered (base)",
  "product": "2x6x12 ft Construction Common Redwood or PT Decking (actual 1.5 in x 5.5 in)",
  "qty": 42,
  "math": "10 ft * 12 in/ft / 5.625 in pitch (5.5 in + 1/8 in gap) = 21.33 -> 21 courses; staggered 12-ft layout (11+12 / 5'-4\"+12+5'-8\") = 2 boards/course * 21 = 42 boards",
  "rule": "Dimension lumber decking (2 in nominal) spaced approx. 1/8 in apart; each segment must bear on a minimum of 3 joists.",
  "page": "Page 3 (Decking Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Attach decking to each joist with 2-8d threaded nails or 2-#8 screws. Space decking boards approximately 1/8\" apart."
 },
 {
  "n": 15,
  "item": "Wood deck boards — 2x6x12 staggered (+10% waste)",
  "product": "2x6x12 ft Construction Common Redwood or PT Decking (actual 1.5 in x 5.5 in)",
  "qty": 47,
  "math": "21 courses * 2 boards/course = 42 base boards; +10% waste = ceil(42 * 1.10) = ceil(46.20) = 47 boards",
  "rule": "10% waste allowance on 2x6x12 staggered wood decking boards (covers saw kerfs, miscuts, and grading).",
  "page": "Page 3 (Decking Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Each segment of decking must bear on a minimum of 3 joists (or 3 supports)."
 },
 {
  "n": 16,
  "item": "TimberTech Composite/PVC 1x6x12 deck boards — comparison option (base)",
  "product": "TimberTech Composite (PRO/EDGE) or Advanced PVC 1x6x12 ft Deck Board",
  "qty": 42,
  "math": "23 ft * 10 ft = 230 sq ft; 230 sq ft / 5.5 sq ft per 12-ft board = 41.82 -> ceil(41.82) = 42 boards",
  "rule": "TimberTech material formula: divide deck square footage by 5.5 for 12-ft boards and round up.",
  "page": "Page 3 (Calculating Material Requirements)",
  "url": "https://assets.timbertech.com/content/dam/document-library/TimberTech/installation-guides/decking/TimberTech-Composite-Installation-Guide-ENG.pdf",
  "quote": "Once you know the square footage number, divide it by 5.5 for 12' boards, 7.3 for 16' boards and 9.1 for 20' boards."
 },
 {
  "n": 17,
  "item": "TimberTech Composite/PVC 1x6x12 deck boards — comparison option (+10% waste)",
  "product": "TimberTech Composite (PRO/EDGE) or Advanced PVC 1x6x12 ft Deck Board",
  "qty": 47,
  "math": "230 sq ft / 5.5 = 41.82 -> 42 base boards; +10% scrap factor = ceil(42 * 1.10) = ceil(46.20) = 47 boards",
  "rule": "TimberTech recommends adding roughly 10% scrap factor and rounding up to whole boards.",
  "page": "Page 3 (Calculating Material Requirements)",
  "url": "https://assets.timbertech.com/content/dam/document-library/TimberTech/installation-guides/decking/TimberTech-Composite-Installation-Guide-ENG.pdf",
  "quote": "When calculating the amount of decking you will need, it is recommended that you add roughly 10% to the total for a scrap factor."
 },
 {
  "n": 18,
  "item": "Butyl joist tape (+10% waste)",
  "product": "1-5/8 in x 50 ft Self-Adhesive Butyl Joist Tape (e.g. PRO-Tac / Trex Protect)",
  "qty": 5,
  "math": "19 joists * 10 ft = 190 lf + 23 ft ledger = 213 lf; +10% waste = 213 * 1.10 = 234.3 lf -> ceil(234.3 / 50 ft roll) = 5 rolls",
  "rule": "Apply butyl joist tape over tops of wood joists and ledger to protect framing from moisture intrusion.",
  "page": "Page 4 (Substructure/Preparation)",
  "url": "https://assets.timbertech.com/content/dam/wp-content/TimberTech-Advanced-PVC-Decking-Installation-Guide_ENG.pdf",
  "quote": "For better results use TimberTech PRO-Tac joist tape to provide protection for wood joists and framing."
 },
 {
  "n": 19,
  "item": "Guardrail posts (base)",
  "product": "4x6x8 ft Pressure-Treated No. 2 Post (P1/P2/P4/P5, cut to height)",
  "qty": 4,
  "math": "3 front bays @ 7 ft 8 in OC -> 4 guard posts (P1 front-left, P2/P4 intermediate, P5 front-right); exceeds DCA 6 4x4 min",
  "rule": "Guard posts must be minimum 4x4 nominal with adjusted bending design value >= 1,100 psi, attached to min 2x8 joist or rim joist.",
  "page": "Page 19 (Guard Post Attachments for Required Guards)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Deck guard posts for required guards shall be a minimum 4x4 (nominal) with an adjusted bending design value not less than 1,100 psi."
 },
 {
  "n": 20,
  "item": "Guardrail 2x6x12 top cap & upper/lower rails (+10% waste)",
  "product": "2x6x12 ft Redwood or Pressure-Treated Lumber (3-sided 43 lf guard)",
  "qty": 15,
  "math": "43 lf perimeter (23 ft front + 10 ft left + 10 ft right) / 12 ft = 3.58 -> 4 boards/rail * 3 rails = 12 base; +10% waste = ceil(4 * 1.10) = 5 boards/rail * 3 = 15 boards",
  "rule": "All decks > 30 in above grade require a guard (42 in CA height per CRC R312.1.2) with 3-rail assembly and 10% waste.",
  "page": "Page 19 (Guard Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "All decks greater than 30\" above grade are required to have a guard [R312.1] - one example is shown in Figure 24."
 },
 {
  "n": 21,
  "item": "Guardrail 1x4x12 upper & lower face boards (+10% waste)",
  "product": "1x4x12 ft Exterior Trim / Redwood Face Board (3-sided 43 lf guard)",
  "qty": 10,
  "math": "43 lf perimeter / 12 ft = 3.58 -> 4 boards/rail * 2 rails = 8 base; +10% waste = ceil(4 * 1.10) = 5 boards/rail * 2 = 10 boards",
  "rule": "Opposing 1x4 upper and lower face boards hugging balusters along 43 lf 3-sided guard, with 10% waste.",
  "page": "Page 19 (Guard Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "All decks greater than 30\" above grade are required to have a guard [R312.1] - one example is shown in Figure 24."
 },
 {
  "n": 22,
  "item": "Guardrail 2x4x8 baluster stock (+10% waste)",
  "product": "2x4x8 ft Redwood or Pressure-Treated Lumber (baluster stock)",
  "qty": 27,
  "math": "43 lf guard @ 3.5 in clear (< 4 in sphere) -> ~70 balusters / 3 pcs per 8-ft board = 23.33 -> 24 base boards; +10% waste = ceil(24 * 1.10) = ceil(26.4) = 27 boards",
  "rule": "Guard openings must not allow passage of a 4 in diameter sphere; 10% waste added to baluster stock.",
  "page": "Page 41 (Commentary: Guard Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Figure 24 requires that openings not allow the passage of a 4\" diameter sphere."
 },
 {
  "n": 23,
  "item": "Ledger-to-house structural screws (base)",
  "product": "FastenMaster LedgerLOK 3-5/8 in (or 5 in) Flat/Hex Head Structural Ledger Screw",
  "qty": 16,
  "math": "23 ft * 12 in/ft = 276 in; less 2 * 3.75 in min end distance = 268.5 in; @ 18 in OC staggered (DCA 6 Table 5 10-ft span, 1.5 in band) = ceil(268.5 / 18) + 1 = 16 screws",
  "rule": "Stagger LedgerLOK screws in a 'V' pattern with min 3-3/4 in end distance and 2 in edge distance; verify tighter OC spacing for 60 psf CA live load per FastenMaster Table 1.",
  "page": "Spacing Requirements & Connection Details",
  "url": "https://www.fastenmaster.com/technical-documents/ledgerlok",
  "quote": "The LedgerLOK Ledger Board Fastener has been designed specifically for attaching the deck ledger to a rim joist or band board of the house in a code compliant manner."
 },
 {
  "n": 24,
  "item": "Ledger-to-house structural screws (+10% waste)",
  "product": "FastenMaster LedgerLOK 3-5/8 in (or 5 in) Flat/Hex Head Structural Ledger Screw",
  "qty": 18,
  "math": "16 base ledger screws; +10% waste = ceil(16 * 1.10) = ceil(17.60) = 18 screws",
  "rule": "10% waste/spare allowance on LedgerLOK structural ledger screws (must extend beyond inside face of rim joist).",
  "page": "Installation Procedures",
  "url": "https://www.fastenmaster.com/technical-documents/ledgerlok",
  "quote": "Install fasteners through the ledger and sheathing. Continue in to the rim joist until the washer head is drawn firm and flush to the ledger board. Do not overdrive."
 },
 {
  "n": 25,
  "item": "Joist hangers at ledger (base)",
  "product": "Simpson Strong-Tie LUS28Z (18-ga ZMAX Face-Mount Double-Shear Joist Hanger)",
  "qty": 19,
  "math": "23 ft * 12 in/ft / 16 in OC + 1 = 18.25 -> 19 joists * 1 hanger/joist = 19 hangers",
  "rule": "Install 1 LUS28Z hanger per 2x8 joist at ledger; ZMAX coating required for exterior preservative-treated lumber.",
  "page": "Product Overview & Product Information Table",
  "url": "https://www.strongtie.com/facemounthangersssl_solidsawnlumberconnector/lus_hanger/p/lus",
  "quote": "This widely used hanger features double-shear nailing that distributes the load through two points on each joist nail for greater strength."
 },
 {
  "n": 26,
  "item": "Joist hangers at ledger (+10% waste)",
  "product": "Simpson Strong-Tie LUS28Z (18-ga ZMAX Face-Mount Double-Shear Joist Hanger)",
  "qty": 21,
  "math": "19 base LUS28Z hangers; +10% waste = ceil(19 * 1.10) = ceil(20.90) = 21 hangers",
  "rule": "10% waste/spare allowance on LUS28Z face-mount joist hangers.",
  "page": "Installation",
  "url": "https://www.strongtie.com/facemounthangersssl_solidsawnlumberconnector/lus_hanger/p/lus",
  "quote": "Use all specified fasteners; see General Notes. Joist nails must be driven at an angle through the joist or truss into the header to achieve the table loads."
 },
 {
  "n": 27,
  "item": "Joist-to-beam hurricane ties (+10% waste)",
  "product": "Simpson Strong-Tie H2.5AZ (18-ga ZMAX Hurricane Tie)",
  "qty": 21,
  "math": "19 joists bearing over drop beam = 19 base ties; +10% waste = ceil(19 * 1.10) = ceil(20.90) = 21 ties",
  "rule": "Attach each joist bearing on drop beam with 1 H2.5AZ hurricane tie (resists 625 lb DF/SP uplift with SD9112 screws, exceeding DCA 6 100 lb min).",
  "page": "Product Overview & Load Values with Strong-Drive SD Connector Screws",
  "url": "https://www.strongtie.com/seismicandhurricaneties_strapsandties/h25a_htie/p/h25a",
  "quote": "As part of a continuous load path, the H2.5A resists both lateral and uplift loads. The symmetrical design eliminates the need for separate right and left parts."
 },
 {
  "n": 28,
  "item": "Connector screws — #9 x 1-1/2 in for LUS28Z header & H2.5AZ (+10% waste)",
  "product": "Simpson Strong-Tie Strong-Drive SD9112 (#9 x 1-1/2 in, Class 55 Galv; R100/R500)",
  "qty": 335,
  "math": "LUS28Z header: 19 * 6 = 114 + H2.5AZ (5 joist + 5 beam = 10/tie): 19 * 10 = 190 -> 304 base screws; +10% waste = ceil(304 * 1.10) = ceil(334.4) = 335 screws (order 4x SD9112R100 or 1x SD9112R500)",
  "rule": "LUS28 specifies (6) SD9112 into header and H2.5A specifies (5) SD9112 to joist + (5) SD9112 to beam; Class 55 galvanized meets IRC treated-wood corrosion rules.",
  "page": "Load Values with Strong-Drive SD Connector Screws (LUS & H2.5A)",
  "url": "https://www.strongtie.com/strongdrive_exteriorwoodscrews/sd_screw/p/strong-drive-sd-connector-screw",
  "quote": "Specifically designed to replace nails in certain Simpson Strong-Tie connectors and is the only screw approved for that application; the #9 and #10 SD screws replace 10d and 16d nails, respectively."
 },
 {
  "n": 29,
  "item": "Connector screws — #9 x 2-1/2 in for LUS28Z double-shear joist (+10% waste)",
  "product": "Simpson Strong-Tie Strong-Drive SD9212 (#9 x 2-1/2 in, Class 55 Galv; SD9212R100-R)",
  "qty": 84,
  "math": "LUS28Z joist double-shear: 19 hangers * 4 SD9212/hanger = 76 base screws; +10% waste = ceil(76 * 1.10) = ceil(83.60) = 84 screws (order 1x SD9212R100-R)",
  "rule": "LUS28 requires (4) SD9212 screws driven at an angle through the joist into the ledger header to achieve full table loads.",
  "page": "Load Values with Strong-Drive SD Connector Screws",
  "url": "https://www.strongtie.com/facemounthangersssl_solidsawnlumberconnector/lus_hanger/p/lus",
  "quote": "LUS28 (6) SD9112 (4) SD9212 1,335 1,445 1,570 1,570 1,150 1,010 1,165 1,265"
 },
 {
  "n": 30,
  "item": "Adjustable standoff post bases for 6x6 posts (base)",
  "product": "Simpson Strong-Tie ABU66Z (ZMAX Adjustable Post Base w/ 1 in Standoff)",
  "qty": 4,
  "math": "4 support posts (6x6) * 1 base/post = 4 ABU66Z post bases (each anchored with 1 x 5/8 in concrete anchor bolt)",
  "rule": "1 in standoff meets code requirements for structural posts exposed to weather; anchor each ABU66Z with one 5/8 in anchor bolt.",
  "page": "Product Overview & Allowable Loads - Post Installation",
  "url": "https://www.strongtie.com/retrofitpostbases_postbases/abu_base/p/abu",
  "quote": "The built-in 1\" standoff of this adjustable post base helps to prevent rot at the end of the post."
 },
 {
  "n": 31,
  "item": "Post base fasteners — 16d HDG nails for ABU66Z (+10% waste)",
  "product": "0.162 in x 3-1/2 in (16d) Hot-Dip Galvanized Connector Nails",
  "qty": 53,
  "math": "4 ABU66Z bases * 12 nails/base = 48 base nails; +10% waste = ceil(48 * 1.10) = ceil(52.80) = 53 nails (alt: 2 x 1/2 in through-bolts/base = 8 bolts)",
  "rule": "ABU66Z specifies (12) 0.162 in x 3-1/2 in nails OR (2) 1/2 in structural through-bolts (not both) per base.",
  "page": "Allowable Loads - Post Installation",
  "url": "https://www.strongtie.com/retrofitpostbases_postbases/abu_base/p/abu",
  "quote": "Some ABU products may be installed with either bolts or nails (not both) to achieve table loads."
 },
 {
  "n": 32,
  "item": "Post-to-beam caps for 3-ply beam on 6x6 posts (base)",
  "product": "Simpson Strong-Tie BCS2-3/6Z (18-ga ZMAX Post Cap for Triple 2x Beam on 6x Post)",
  "qty": 4,
  "math": "4 support posts (6x6) * 1 post cap/post = 4 BCS2-3/6Z caps (required by AWC DCA 6 p. 10 for all 3-ply beams)",
  "rule": "All 3-ply beams must connect to 6x6 posts with an approved post cap; BCS2-3/6Z fits triple 2x beam on 6x6 post with double-shear nailing.",
  "page": "Product Overview & Product Information Table",
  "url": "https://www.strongtie.com/onepiecepostcaps_postcaps/bcs_cap/p/bcs",
  "quote": "The BCS is designed to connect a multi-ply member beam to a post. The dimensions of this post cap accommodate the narrower width of multiple 2x members on top of the post."
 },
 {
  "n": 33,
  "item": "Post cap fasteners — 16d HDG/SS nails for BCS2-3/6Z (+10% waste)",
  "product": "0.162 in x 3-1/2 in (16d) Hot-Dip Galvanized or Stainless Connector Nails",
  "qty": 80,
  "math": "4 BCS2-3/6Z caps * (12 beam + 6 post = 18 nails/cap) = 72 base nails; +10% waste = ceil(72 * 1.10) = ceil(79.20) = 80 nails",
  "rule": "BCS2-3/6 requires 12-16d nails (0.162 in x 3-1/2 in) into beam and 6-16d nails into post (18 nails per cap); drive dome nails at angle through beam into post.",
  "page": "Installation & Load Values with Stainless Steel Nails",
  "url": "https://www.strongtie.com/onepiecepostcaps_postcaps/bcs_cap/p/bcs",
  "quote": "Install dome nails on beam; drive nails at an angle through the beam into the post below to achieve the table loads"
 },
 {
  "n": 34,
  "item": "Deck-to-house lateral load tension ties (base)",
  "product": "Simpson Strong-Tie DTT2Z (14-ga ZMAX Deck Tension Tie, includes 1/4x1-1/2 in SDS screws)",
  "qty": 2,
  "math": "Minimum 2 locations within 2 ft of deck edges per IRC R507.9.2(1) / DCA 6 p. 17 = 2 DTT2Z ties (pair with 2 x 1/2 in dia. bolts/threaded rods)",
  "rule": "Provide at least two 1,500 lb lateral hold-down tension devices within 2 ft of deck edges; each DTT2Z includes SDS screws and accepts a 1/2 in bolt.",
  "page": "Product Overview & Product Details",
  "url": "https://www.strongtie.com/decks_decksandfences/dtt2_tie/p/dtt2",
  "quote": "DTT2 installations satisfy the 2015/2018/2021/2024 IRC requirements for 1,500 lb. deck-to-house lateral load connections when installed per code at two locations per deck."
 },
 {
  "n": 35,
  "item": "Guardrail post reinforcement tension ties (base)",
  "product": "Simpson Strong-Tie DTT2Z (14-ga ZMAX Deck Tension Tie, includes 1/4x1-1/2 in SDS screws)",
  "qty": 4,
  "math": "4 guardrail posts (P1/P2/P4/P5) * 1 DTT2Z/post = 4 ties (add 4 more at lower bolt if inward-force pair specified)",
  "rule": "DTT2Z reinforces guardrail post connections for outward force; an additional DTT2Z can be added at the lower bolt for inward force.",
  "page": "Load Tables",
  "url": "https://www.strongtie.com/decks_decksandfences/dtt2_tie/p/dtt2",
  "quote": "The guardrail post illustration above addresses an outward force on the guardrail. An additional DTT2Z can be added at the lower bolt to address an inward force."
 },
 {
  "n": 36,
  "item": "Wood decking exterior screws (+10% waste)",
  "product": "#9 or #10 x 3 in Exterior Coated/Stainless Star-Drive Wood Deck Screws",
  "qty": 878,
  "math": "19 joists * 21 courses * 2 screws/joist = 798 base screws; +10% waste = ceil(798 * 1.10) = ceil(877.80) = 878 screws (order 3 boxes of 310 or 417)",
  "rule": "Attach wood decking to each joist with 2-8d threaded nails or 2-#8 (or larger) corrosion-resistant wood screws.",
  "page": "Page 3 (Decking Requirements)",
  "url": "https://web-media.awc.org/wp-content/uploads/2022/02/17210514/AWC-DCA62015-DeckGuide-1804.pdf",
  "quote": "Attach decking to each joist with 2-8d threaded nails or 2-#8 screws. Space decking boards approximately 1/8\" apart."
 },
 {
  "n": 37,
  "item": "TimberTech Composite/PVC top-down deck screws — comparison option (+10% waste)",
  "product": "TimberTech TOPLoc Stainless Steel or Cortex Hidden Fasteners (min #7 x 2-1/4 in)",
  "qty": 946,
  "math": "19 joists * 21 courses * 2 screws = 798 + 31 staggered butt joints (11 odd * 1 + 10 even * 2) * 2 extra end screws on doubled joists = 860 base; +10% waste = ceil(860 * 1.10) = 946 screws",
  "rule": "Fasten TimberTech square-shouldered boards with 2 screws per joist including end joints (double joists at butt seams; 3 screws at ends recommended for Advanced PVC).",
  "page": "Page 7 (Square Shouldered Board Installation Instructions)",
  "url": "https://assets.timbertech.com/content/dam/document-library/TimberTech/installation-guides/decking/TimberTech-Composite-Installation-Guide-ENG.pdf",
  "quote": "Fasten no closer than 3/4\" from the outside edge of each board,using two screws per joist including end joints."
 }
];
  var INSPS = [
 {
  "n": 1,
  "inspection": "Pre-Construction Permit & Approved Plans Verification (CRC Section 1.8.4.4 / R105.2)",
  "checks": "Confirms permit issuance for any residential deck that fails any of the four CRC R105.2 item 10 exemption conditions (>200 sq ft, >30 in above grade at any point, attached to dwelling, or serving required exit door). Verifies stamped approved plans are on site and work remains accessible and exposed until each stage is approved. Common failure: starting excavation or framing without stamped approved plans physically on site.",
  "book": "Call Kern County Building Inspection Division (BID) Inspection Requests at (661) 862-8681 (24/7 line including after-hours requests) or log in to a registered account on the Kern County Citizen Portal, select your Permit Record Number, and schedule online. Mountain-area in-person support: Lebec Building Inspection Office, 6468 Laval Rd, Lebec, CA 93243, (661) 858-1006, Tue & Thu 8:00-9:30 AM. Keep the stamped approved plan set on the job site or inspections will not be performed.",
  "source_url": "https://www.kernpublicworks.com/about-us/frequently-asked-questions",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/about-us/frequently-asked-questions"
 },
 {
  "n": 2,
  "inspection": "Footing / Foundation Inspection (CRC Section R109.1.1 & R507.3)",
  "checks": "Performed after trenches/excavations are dug and forms, reinforcement, and post-base hardware are in place, BEFORE concrete is poured. Inspector checks footing depth (minimum 12 in below undisturbed grade per CRC R403.1.4 and frost-depth/snow-load specs on approved plans for mountain areas like Mountain community), footing width/thickness, setbacks to property lines, rebar size/clearance, and embedded post-to-footing connectors (CRC Fig. R507.3). Common failures: pouring concrete before inspection, insufficient footing depth/frost protection, loose dirt in trench, or missing rebar/chairs.",
  "book": "Call Kern County Building Inspection Division (BID) Inspection Requests at (661) 862-8681 (24/7 line including after-hours requests) or log in to a registered account on the Kern County Citizen Portal, select your Permit Record Number, and schedule online. Mountain-area in-person support: Lebec Building Inspection Office, 6468 Laval Rd, Lebec, CA 93243, (661) 858-1006, Tue & Thu 8:00-9:30 AM. Keep the stamped approved plan set on the job site or inspections will not be performed.",
  "source_url": "https://codes.iccsafe.org/content/CARC2025P1/chapter-1-administration",
  "checked": "2026-11-24",
  "url": "https://codes.iccsafe.org/content/CARC2025P1/chapter-1-administration"
 },
 {
  "n": 3,
  "inspection": "Framing, Ledger & Lateral Hold-Down Inspection (CRC Section R109.1.4 & R507)",
  "checks": "Performed after posts, beams, joists, ledger board, blocking, joist hangers, and lateral load connectors are installed, BEFORE decking boards conceal the structural framing. Inspector checks lumber grade stamps (DOC PS 20) and preservative treatment, ledger attachment (minimum 2x8 pressure-treated, staggered 1/2-in hot-dip galvanized or stainless lag screws/bolts into rim joist/band per CRC R507.9, never into brick veneer/cantilever), continuous metal flashing over ledger, two 1,500-lb lateral hold-downs (CRC R507.9.2), beam-to-post bearing/hardware, joist spans/cantilevers, and corrosion-resistant hangers/fasteners. Common failures: covering joists with decking before approval, missing ledger flashing, wrong fastener coating or missing hanger nails, and omitted lateral tension ties.",
  "book": "Call Kern County Building Inspection Division (BID) Inspection Requests at (661) 862-8681 (24/7 line including after-hours requests) or log in to a registered account on the Kern County Citizen Portal, select your Permit Record Number, and schedule online. Mountain-area in-person support: Lebec Building Inspection Office, 6468 Laval Rd, Lebec, CA 93243, (661) 858-1006, Tue & Thu 8:00-9:30 AM. Keep the stamped approved plan set on the job site or inspections will not be performed.",
  "source_url": "https://codes.iccsafe.org/content/CARC2025P1/chapter-5-floors",
  "checked": "2026-11-24",
  "url": "https://codes.iccsafe.org/content/CARC2025P1/chapter-5-floors"
 },
 {
  "n": 4,
  "inspection": "Rough Electrical Inspection (if deck includes exterior lighting, receptacles, or spa circuits — CRC Section R109.1.2)",
  "checks": "Performed before trench backfill or framing concealment when deck work adds electrical wiring, stair/post lighting, or GFCI receptacles. Inspector checks conduit depth/type, weather-resistant (WR) boxes and fittings, wire gauge, grounding/bonding, and GFCI protection per California Electrical Code. Common failures: non-wet-rated boxes/conduit, shallow trench depth, or concealing wiring before sign-off.",
  "book": "Call Kern County Building Inspection Division (BID) Inspection Requests at (661) 862-8681 (24/7 line including after-hours requests) or log in to a registered account on the Kern County Citizen Portal, select your Permit Record Number, and schedule online. Mountain-area in-person support: Lebec Building Inspection Office, 6468 Laval Rd, Lebec, CA 93243, (661) 858-1006, Tue & Thu 8:00-9:30 AM. Keep the stamped approved plan set on the job site or inspections will not be performed.",
  "source_url": "https://www.kernpublicworks.com/services/development/building-inspection",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/services/development/building-inspection"
 },
 {
  "n": 5,
  "inspection": "Final Deck Inspection (CRC Section R109.1.6, R311.7 & R312.1)",
  "checks": "Performed after all permitted deck work is complete and prior to use/occupancy. Inspector checks decking attachment and spacing, guardrails where walking surface is >30 in above grade within 36 in horizontally (42 in minimum height in California per CRC R312.1.2; balusters/openings must not pass a 4-in sphere per R312.1.3; 200-lb top-rail load resistance), stairs (36 in minimum clear width, 7-3/4 in maximum riser, 10 in minimum tread, riser/tread uniformity, graspable handrail 34-38 in high on flights with 4+ risers per CRC R311.7), exterior door landing and lighting, wildland-urban interface (WUI) ignition-resistant decking/materials in SRA mountain zones (Mountain community), and interior smoke/CO alarms as required on residential permits. Common failures: 36-in guardrails instead of California's 42-in minimum, uneven stair risers >3/8 in variance, non-graspable handrails, or >4-in baluster/under-rail gaps.",
  "book": "Call Kern County Building Inspection Division (BID) Inspection Requests at (661) 862-8681 (24/7 line including after-hours requests) or log in to a registered account on the Kern County Citizen Portal, select your Permit Record Number, and schedule online. Mountain-area in-person support: Lebec Building Inspection Office, 6468 Laval Rd, Lebec, CA 93243, (661) 858-1006, Tue & Thu 8:00-9:30 AM. Keep the stamped approved plan set on the job site or inspections will not be performed.",
  "source_url": "https://www.kernpublicworks.com/services/development/building-inspection/check-your-permit-status",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/services/development/building-inspection/check-your-permit-status"
 },
 {
  "n": 6,
  "inspection": "Site / Re-Inspection & Unpermitted Work Verification (Kern County Public Works BID)",
  "checks": "If an inspection fails, non-complying work must be corrected and left exposed until re-inspected and approved (CRC R109.1). For unpermitted residential deck work, Kern County allows paying for a Building Inspector site inspection to specify in writing the plans/documents required; any concealed structural work the inspector cannot verify must be certified by a California-licensed engineer or architect, which may require testing or demolition.",
  "book": "Schedule re-inspections via (661) 862-8681 or Citizen Portal; for site inspections or permit questions contact Kern County Public Works Building Inspection Division at (661) 862-8650, bid@kerncounty.com, 2700 M St Suite 150, Bakersfield, CA 93301 (Mon-Fri 8:00 AM-5:00 PM) or Lebec Office (661) 858-1006 (Tue & Thu 8:00-9:30 AM).",
  "source_url": "https://www.kernpublicworks.com/services/development/building-inspection/building-inspection-office-locations-hours",
  "checked": "2026-11-24",
  "url": "https://www.kernpublicworks.com/services/development/building-inspection/building-inspection-office-locations-hours"
 }
];
  window.HEARTH_CUTLIST = CUTS;
  window.HEARTH_INSPECTIONS = INSPS;
  if (!window.PK_REFS) return;
  PK_REFS({
    id: "h-cutlist-ref",
    title: "Deck Bill of Materials & Cut List (37 items)",
    intro: "Engineered lumber, structural fasteners, flashing, and footing quantities with code citations (also synced to Quartermaster).",
    rows: CUTS,
    head: function (r) { return r.item + " × " + r.qty; },
    sub: function (r) { return r.product; },
    fields: [["math", "Takeoff math"], ["rule", "Code / maker rule"], ["page", "Reference"]]
  });
  PK_REFS({
    id: "h-inspections-ref",
    title: "Deck Permit & Inspection Gates (6 stages)",
    intro: "Sequential California Residential Code & Kern County Building Inspection hold points.",
    rows: INSPS,
    head: function (r) { return "Stage " + r.n + ": " + r.inspection; },
    sub: function (r) { return r.book || "CRC / Kern Building"; },
    fields: [["checks", "Inspector verifies"], ["checked", "Verified"]]
  });

  /* Stateful Deck BOM Procurement Tracker + Emergency Shutoff & Breaker Directory */
  function mountHearthOps() {
    var app = document.getElementById("h-ops-host") || document.getElementById("app");   /* inside the job book, folded (22 Dec 2026) */
    if (!app || document.getElementById("h-ops-v2")) return;
    var BOM_KEY = "prometheus.hearth.deckBomV1";
    var SHUT_KEY = "prometheus.hearth.shutoffsV1";
    var DEF_SHUTOFFS = [
      { id: "water-main", label: "Main Potable Water Shutoff", loc: "Ground crawlspace entry / street meter box (keep curb key hung inside garage)" },
      { id: "gas-propane", label: "Gas / Propane Service Valve", loc: "Exterior regulator valve — quarter-turn wrench strapped to riser" },
      { id: "main-200a", label: "Main 200A Breaker & Subpanel", loc: "Exterior service panel + garage/mudroom subpanel" },
      { id: "heat-tape", label: "Crawlspace Pipe Heat-Tape GFCI", loc: "Crawlspace dedicated GFCI circuit — verify indicator lit before Nov 1 frost" }
    ];
    function readObj(k, fb) { try { return JSON.parse(localStorage.getItem(k) || "null") || fb; } catch (_) { return fb; } }
    function writeObj(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }

    var sec = document.createElement("section");
    sec.id = "h-ops-v2";
    sec.className = "glass";
    sec.style.marginTop = "14px";
    app.appendChild(sec);

    function render() {
      var st = readObj(BOM_KEY, {});
      var shuts = readObj(SHUT_KEY, DEF_SHUTOFFS);
      var counts = { queued: 0, onhand: 0, installed: 0 };
      CUTS.forEach(function (c) { var v = st[c.n] || "queued"; counts[v] = (counts[v] || 0) + 1; });
      sec.innerHTML = '<h2>Deck Procurement Tracker &amp; Homestead Emergency Shutoffs</h2>' +
        '<p class="stat-s">Track all 37 engineered BOM items from Queued → On Hand → Installed, push remaining pickups to Quartermaster, and keep emergency utility shutoff locations ready.</p>' +
        '<div class="row-actions" style="gap:8px;flex-wrap:wrap;margin:8px 0">' +
          '<span class="pill">Installed: ' + counts.installed + ' / ' + CUTS.length + '</span>' +
          '<span class="pill">On Hand: ' + counts.onhand + '</span>' +
          '<span class="pill soon">Queued: ' + counts.queued + '</span>' +
          '<button type="button" class="btn quiet small" id="h-push-qm">Send Queued BOM → Quartermaster</button>' +
          '<button type="button" class="btn quiet small" id="h-pub-insp">Publish Next Inspection Hold-Point → Kairos</button>' +
        '</div>' +
        '<details style="margin-top:8px"><summary><b>Interactive 37-Item Deck BOM Status</b> (click status pill to cycle Queued → On Hand → Installed)</summary>' +
          '<div style="margin-top:8px;display:grid;gap:6px">' +
          CUTS.map(function (c) {
            var cur = st[c.n] || "queued";
            var cls = cur === "installed" ? "pill" : (cur === "onhand" ? "pill" : "pill soon");
            return '<div class="kv"><span><b>#' + c.n + ' ' + c.item + '</b> × ' + c.qty + '<br><span class="stat-s">' + c.product + '</span></span>' +
              '<button type="button" class="btn quiet small" data-bom="' + c.n + '"><span class="' + cls + '">' + cur.toUpperCase() + '</span></button></div>';
          }).join("") +
          '</div></details>' +
        '<details style="margin-top:10px" open><summary><b>Emergency Utility Shutoffs &amp; Frost Circuits (' + shuts.length + ')</b></summary>' +
          '<div style="margin-top:8px;display:grid;gap:6px">' +
          shuts.map(function (s, idx) {
            return '<div class="kv"><span><b>' + s.label + '</b><br><span class="stat-s">' + s.loc + '</span></span>' +
              '<button type="button" class="btn quiet small" data-shut-idx="' + idx + '">Edit note</button></div>';
          }).join("") +
          '</div></details>';

      sec.querySelectorAll("[data-bom]").forEach(function (b) {
        b.onclick = function () {
          var n = b.getAttribute("data-bom");
          var cur = st[n] || "queued";
          st[n] = cur === "queued" ? "onhand" : (cur === "onhand" ? "installed" : "queued");
          writeObj(BOM_KEY, st);
          render();
        };
      });
      sec.querySelectorAll("[data-shut-idx]").forEach(function (b) {
        b.onclick = function () {
          var i = +b.getAttribute("data-shut-idx");
          var next = prompt("Update exact shutoff valve / breaker location:", shuts[i].loc);
          if (next != null && next.trim()) { shuts[i].loc = next.trim(); writeObj(SHUT_KEY, shuts); render(); }
        };
      });
      var qmBtn = sec.querySelector("#h-push-qm");
      if (qmBtn) qmBtn.onclick = function () {
        var qStops = readObj("prometheus.quartermaster.stops", []);
        var added = 0;
        CUTS.forEach(function (c) {
          if ((st[c.n] || "queued") !== "queued") return;
          var label = c.item + " (" + c.product.slice(0, 48) + ")";
          if (!qStops.some(function (x) { return !x.done && x.item === label; })) {
            qStops.push({ id: "hm-" + c.n + "-" + Date.now().toString(36), item: label, corridor: "bakersfield", store: "Home Depot Bakersfield", qty: c.qty || 1, source: "hearth", done: false });
            added++;
          }
        });
        writeObj("prometheus.quartermaster.stops", qStops);
        if (window.PK && PK.toast) PK.toast(added ? "Queued " + added + " Deck BOM items in Quartermaster" : "All queued items already in Quartermaster");
      };
      var inBtn = sec.querySelector("#h-pub-insp");
      if (inBtn) inBtn.onclick = function () {
        var d = new Date(); d.setDate(d.getDate() + 10);
        var ds = d.toISOString().slice(0, 10);
        if (window.PB && PB.deadlines) {
          PB.deadlines.publish({ title: "Hearth: Kern County Deck Framing/Ledger Inspection Hold-Point", date: ds, source: "hearth", kind: "inspection", ref: "deck-insp-hold" });
          if (window.PK && PK.toast) PK.toast("Published Kern inspection hold-point (" + ds + ") to Kairos");
        }
      };
    }
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountHearthOps);
  else setTimeout(mountHearthOps, 0);
})();
