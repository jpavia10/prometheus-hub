/* Athenaeum Library, real-world research (Grok, 2026-12-07). For each Top 100 idea and a few other strong ones: who is already doing it
   (realWorld: name, url, note), the closest prior art, how feasible it is today (feasibility 1 to 5, with a short reason), one concrete
   lever, and `open` when no one seems to be doing it yet. Every link came from a live web search and was checked on 2026-12-07; pages that
   refuse automated fetches (some government and publisher sites) are kept because they appeared in search results with content.
   Notes are paraphrase. Nothing here is about the owner. Merged by id into the curated ideas at runtime; read-only reference. */
window.ATHENAEUM_REALWORLD = {
 "c-ai-grading": {
  "realWorld": [
   {
    "name": "PeerRank: autonomous LLM evaluation through web-grounded, bias-controlled peer review",
    "url": "https://arxiv.org/html/2602.02589v1",
    "note": "Paper where language models score each other's answers on a shared rubric."
   },
   {
    "name": "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena",
    "url": "https://arxiv.org/html/2306.05685v4",
    "note": "2023 paper establishing language models as judges of other models' answers."
   }
  ],
  "priorArt": "LLM-as-a-judge (MT-Bench, 2023) and peer-ranking systems such as PeerRank and Multivac (2026).",
  "feasibility": 5,
  "feasibilityWhy": "Models grading each other on rubrics is an active research area with published methods; the 'points' reward layer is the part he adds.",
  "lever": "Replicate PeerRank's rubric with his own point weights and see whether peer ranks agree with his judgment.",
  "open": false,
  "researched": "2026-12-07"
 },
 "c-digitize-standard": {
  "realWorld": [
   {
    "name": "Bibliotheque nationale de France: how to catalogue and digitise a collection of coins",
    "url": "https://www.bnf.fr/en/how-catalogue-digitise-and-move-collection-coins-simple-tips",
    "note": "National library guidance for photographing and cataloguing coins."
   },
   {
    "name": "Numista API",
    "url": "https://en.numista.com/api/",
    "note": "Programmatic access to a large coin catalogue and collection tools."
   }
  ],
  "priorArt": "Nomisma's NUDS schema and linked-open-data model.",
  "feasibility": 5,
  "feasibilityWhy": "An open standard for coin metadata already exists; his uniform full-field plus photo-naming discipline is a stricter collector-level layer on top.",
  "lever": "Map his collection fields to NUDS and publish a sample record with a stable identifier.",
  "open": false,
  "researched": "2026-12-07"
 },
 "t5-ai-os": {
  "realWorld": [
   {
    "name": "Microsoft Hybrid Computer Use (HCU)",
    "url": "https://microsoft.github.io/Hybrid-Computer-Use/",
    "note": "Open-source MCP server that lets an agent read the accessibility tree and use code and command-line tools, with the GUI only as a fallback for what the tree cannot show."
   },
   {
    "name": "UFO2: The Desktop AgentOS (Microsoft Research)",
    "url": "https://arxiv.org/html/2504.14603v2",
    "note": "A multi-agent layer for Windows that mixes UI Automation and native app APIs with screenshot-style control; the paper reports better robustness than earlier screenshot-only agents."
   },
   {
    "name": "desktop-touch-mcp",
    "url": "https://github.com/harusame64/desktop-touch-mcp",
    "note": "An MIT-licensed Windows MCP server using discover-then-act targeting on named controls instead of pixel coordinates."
   }
  ],
  "priorArt": "UFO2 AgentOS paper (2025) and Microsoft's Hybrid Computer Use server, both moving agents from pixel clicking toward semantic OS interfaces.",
  "feasibility": 4,
  "feasibilityWhy": "Working open-source servers already expose semantic control of Windows apps; the gap is a true OS-level command layer that every app supports.",
  "lever": "Wrap two or three of his own apps in an MCP server with semantic actions and measure the task success rate against a screenshot-based agent.",
  "open": false,
  "researched": "2026-12-07"
 },
 "t5-ocean": {
  "realWorld": [
   {
    "name": "The Ocean Cleanup annual report 2025",
    "url": "https://assets.theoceancleanup.com/app/uploads/2026/09/The-Ocean-Cleanup_Annual-Report-2025.pdf",
    "note": "The leading operator; its ocean system returns plastic to shore rather than recycling at sea, and it added AI-assisted steering in 2025."
   }
  ],
  "priorArt": "The Ocean Cleanup's System 03 (2023) with AI-assisted steering planned from 2025.",
  "feasibility": 3,
  "feasibilityWhy": "Collection at sea is proven in small volumes; the floating recycling ship is the part that nobody appears to run.",
  "lever": "Ask a recycler or ship-owner what a small at-sea sorting and baling line would weigh and cost.",
  "open": false,
  "researched": "2026-12-07"
 },
 "t5-space-miners": {
  "realWorld": [
   {
    "name": "NASA/ASEE 1980 summer study, Advanced Automation for Space Missions",
    "url": "https://en.wikisource.org/wiki/Advanced_Automation_for_Space_Missions/Chapter_5.3",
    "note": "The team judged self-replicating machine systems credible in principle and recommended a small lab-scale demonstration; full closure was seen as far harder than partial closure."
   },
   {
    "name": "Orbit2Orbit: space mining companies 2026",
    "url": "https://orbit2orbit.io/insights/space-mining-companies",
    "note": "Snapshot of AstroForge, Karman+, TransAstra and Origin Space: all at prospecting or demonstration stage, none selling mined material."
   },
   {
    "name": "Aerospace America: AstroForge preps second attempt",
    "url": "https://aerospaceamerica.aiaa.org/astroforge-preps-for-second-attempt-at-reaching-an-asteroid/",
    "note": "Its first probe was lost a day after launch in February 2025; the second was assembled in June 2026 and is slated to rendezvous with a metal asteroid."
   }
  ],
  "priorArt": "The 1980 NASA/ASEE self-replicating lunar factory study.",
  "feasibility": 1,
  "feasibilityWhy": "Asteroid prospecting is just starting and nobody has built a self-copying machine beyond paper concepts.",
  "lever": "Read the 1980 study's partial-closure idea and spec a tabletop robot that builds some of its own parts.",
  "open": false,
  "researched": "2026-12-07"
 },
 "t5-sr138": {
  "realWorld": [
   {
    "name": "Metro and Caltrans Northwest 138 Corridor final EIS/EIR",
    "url": "https://libraryarchives.metro.net/Press/PressReleases-2017/Final%20EIS-EIR%20for%20NW%20138%20Corridor%20Released%20DRAFT%20JG.pdf",
    "note": "The 2017 plan keeps the old highway as a local road and builds a phased expressway beside it from I-5 to SR-14; funding for construction was not identified."
   },
   {
    "name": "California Highways: Route 138",
    "url": "https://www.cahighways.org/ROUTE138.html",
    "note": "Notes that in December 2025 the state transportation commission approved the Avenue T to Route 18 widening for future funding consideration, as a four-lane conventional highway rather than a freeway."
   },
   {
    "name": "Wikipedia: California State Route 138",
    "url": "https://en.wikipedia.org/wiki/California_State_Route_138",
    "note": "Says the eight-lane High Desert Corridor freeway was put on hold in 2019, and that the Avenue T to Highway 18 widening dragged on for years."
   }
  ],
  "priorArt": "The Northwest 138 Corridor plan (final EIS/EIR, 2017) already proposes phased expansion beside the existing road.",
  "feasibility": 3,
  "feasibilityWhy": "Agencies already prefer his phased-beside-the-old-road shape, but construction money for the full corridor has not been identified.",
  "lever": "Submit a comment or ask the county's transportation coalition to prioritize the Gorman-to-I-5 freeway segment for a funding application.",
  "open": false,
  "researched": "2026-12-07"
 },
 "t5-tiered-truth": {
  "realWorld": [
   {
    "name": "Google Jigsaw: A Practical Guide to Prebunking Misinformation",
    "url": "https://interventions.withgoogle.com/static/pdf/A_Practical_Guide_to_Prebunking_Misinformation.pdf",
    "note": "Explains prebunking, rooted in 1960s inoculation theory, as a scalable way to build resistance before manipulation happens."
   },
   {
    "name": "Rethinking Misinformation Mitigation: The Case for Personalized Digital Interventions",
    "url": "https://doi.org/10.1145/3726831.3726835",
    "note": "Two experiments found interventions work differently by cognitive style and that LLM-written context beat nudges and videos for discernment."
   }
  ],
  "priorArt": "McGuire's inoculation theory (1960s), now applied through Google Jigsaw prebunking campaigns.",
  "feasibility": 2,
  "feasibilityWhy": "Adapting corrective information to a person's style is being studied, but gating destabilising truths by a psychological profile raises consent and manipulation problems nobody has solved.",
  "lever": "Run a small opt-in study that tests tailored versus generic prebunking on one topic.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-001": {
  "realWorld": [
   {
    "name": "2026 Economic Report of the President, Achieving Energy Dominance",
    "url": "https://www.govinfo.gov/content/pkg/ERP-2026/pdf/ERP-2026-chapter4.pdf",
    "note": "Chapter argues for expanding every energy source and notes wind and solar need dispatchable backup."
   },
   {
    "name": "NERC 2026 Summer Reliability Assessment",
    "url": "https://www.nerc.com/globalassets/our-work/assessments/nerc%5Fsra%5F2026.pdf",
    "note": "Finds normal conditions adequately resourced but flags extreme weather, drought and low wind as risks and recommends backup resources and demand management."
   }
  ],
  "priorArt": "The 'all of the above' energy strategy used in US policy for decades; the 2026 Economic Report of the President frames it as energy dominance.",
  "feasibility": 4,
  "feasibilityWhy": "Policy already favors expanding every source; the doctrine's planned obsolescence and AI endgame are the unfamiliar parts.",
  "lever": "Pick one dirty asset class and draft an end-date plus replacement path as a model policy memo.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-002": {
  "realWorld": [
   {
    "name": "NERC 2026 Summer Reliability Assessment",
    "url": "https://www.nerc.com/globalassets/our-work/assessments/nerc%5Fsra%5F2026.pdf",
    "note": "Finds normal conditions adequately resourced but flags extreme weather, drought and low wind as risks and recommends backup resources and demand management."
   },
   {
    "name": "2026 Economic Report of the President, Achieving Energy Dominance",
    "url": "https://www.govinfo.gov/content/pkg/ERP-2026/pdf/ERP-2026-chapter4.pdf",
    "note": "Chapter argues for expanding every energy source and notes wind and solar need dispatchable backup."
   }
  ],
  "priorArt": "Redundant dispatchable-plus-renewable planning in NERC reliability assessments.",
  "feasibility": 4,
  "feasibilityWhy": "Grid operators already carry reserve and backup capacity; the open question is only how much to pay for it.",
  "lever": "Compare reserve margins in two regions from the NERC assessment and note where parallel systems fail.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-003": {
  "realWorld": [
   {
    "name": "Powering Past Coal Alliance: growing the pipeline of coal-to-clean projects",
    "url": "https://poweringpastcoal.org/wp-content/uploads/CTC-Report%5FGrowing-the-Pipeline-of-Coal-to-Clean-Projects.pdf",
    "note": "Describes coal plants given set retirement years with named replacement projects, for example in Indonesia."
   },
   {
    "name": "MSCI Institute: simulating a managed phase-out of coal plants",
    "url": "https://www.msci-institute.com/wp-content/uploads/2023/12/MS194-Phaseout-of-Coal-Fired-Power-Plants-Report-201123_4.pdf",
    "note": "Model of phasing out coal plants on fixed dates, often by capping plant life."
   },
   {
    "name": "eCFR: 40 CFR 423.18, permit conditions (EPA coal cessation subcategory)",
    "url": "https://www.ecfr.gov/current/title-40/section-423.18",
    "note": "Federal rule letting some coal units run until 2034 under permit conditions."
   }
  ],
  "priorArt": "Managed coal phase-out schedules and the EPA's 2034 coal-cessation permit option.",
  "feasibility": 4,
  "feasibilityWhy": "End dates tied to replacement plans already exist for coal; applying the same to other high-emission systems is a policy design step.",
  "lever": "Draft a sunset-plus-replacement template for one non-coal system, such as diesel generators, and test it on a utility.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-004": {
  "realWorld": [
   {
    "name": "Dow and X-energy receive NRC construction permit (U.S. Department of Energy)",
    "url": "https://www.energy.gov/ne/articles/dow-x-energy-receive-construction-permit-advanced-nuclear-project-texas",
    "note": "Reports an NRC construction permit for four Xe-100 helium-cooled reactors at Dow's Seadrift site to supply power and high-temperature process steam."
   },
   {
    "name": "X-energy regulatory milestones",
    "url": "https://x-energy.com/regulatory-milestones/",
    "note": "Lists the Xe-100 helium-cooled pebble-bed design's licensing steps with the NRC."
   },
   {
    "name": "SMRMap: design reviews and approvals by regulator",
    "url": "https://smrmap.com/design-approvals.html",
    "note": "Tracks which small and advanced reactor designs have regulator reviews or approvals; used here to see that Kairos and Natura molten-salt units are test reactors on uranium fuel."
   }
  ],
  "priorArt": "Helium-cooled high-temperature reactors (the Xe-100 design) now licensed in the US.",
  "feasibility": 3,
  "feasibilityWhy": "A helium-cooled design has a construction permit, but no thorium-fuelled molten-salt reactor is licensed, and commercial operation is early 2030s.",
  "lever": "Track the Dow and Seadrift investment decision expected in 2027 and the Hermes test reactor schedule.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-005": {
  "realWorld": [
   {
    "name": "Orrick: Commercial Maritime Nuclear Power",
    "url": "https://www.orrick.com/Insights/2026/04/Commercial-Maritime-Nuclear-Power-Mobile-Energy-and-Propulsion-at-Scale",
    "note": "Legal overview of floating and maritime nuclear: the only operating commercial floating plant is Russia's Akademik Lomonosov, with US-oriented concepts still in feasibility."
   },
   {
    "name": "World Nuclear News: Core Power to assess BWXT reactors for floating plants",
    "url": "https://www.world-nuclear-news.org/articles/core-power-to-assess-bwxt-smrs-for-floating-power-plants",
    "note": "Core Power is studying small reactors on floating platforms; no licensed plant yet."
   },
   {
    "name": "Nuclear Innovation Alliance: Policy enablers for commercial maritime nuclear power",
    "url": "https://nuclearinnovationalliance.org/sites/default/files/2026-11/NIA%20Policy%20Enablers%20for%20Commercial%20%20Maritime%20Nuclear%20Power%20FINAL%2012.02.2026.pdf",
    "note": "December 2026 paper on what rules would be needed to license maritime nuclear power."
   }
  ],
  "priorArt": "Russia's Akademik Lomonosov, the one operating commercial floating nuclear plant, serving Pevek.",
  "feasibility": 2,
  "feasibilityWhy": "One working floating nuclear plant exists, but US designs are still in feasibility studies and licensing rules for them are not written.",
  "lever": "Read the Nuclear Innovation Alliance's policy list and pick the one rule change that would unlock a first coastal pilot.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-006": {
  "realWorld": [
   {
    "name": "Logistics of zoning, zoning for logistics (Journal of the American Planning Association)",
    "url": "https://www.tandfonline.com/doi/full/10.1080/01944363.2025.2515134",
    "note": "Finds that buffers alone do not reliably cut freight pollution for nearby residents."
   },
   {
    "name": "Rotterdam and The Hague: Cities of Making report",
    "url": "https://citiesofmaking.com/wp-content/uploads/2017/11/CoM_CityReport_Ch4_RotterdamDH.pdf",
    "note": "Describes Rotterdam's approach to mixing urban manufacturing and housing in port-adjacent land."
   },
   {
    "name": "City of Bell: Environmental Justice Element",
    "url": "https://www.cityofbell.gov/files/assets/city/v/1/community-development/documents/planning/adopted-environmental-justice-element.pdf",
    "note": "Example of a California city's required plan on pollution and equity, under a state law."
   }
  ],
  "priorArt": "Rotterdam's mixed urban manufacturing districts and California's SB 1000 environmental justice planning.",
  "feasibility": 3,
  "feasibilityWhy": "Hybrid districts exist, but research shows buffers alone do not protect health, so design details matter.",
  "lever": "Pick one proposed hybrid parcel and test its buffer against the freight-pollution findings.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-007": {
  "realWorld": [
   {
    "name": "PG&E 10-year electric undergrounding plan (volume 1, 2026)",
    "url": "https://www.pge.com/assets/pge/docs/outages-and-safety/safety/09-30-2026-pge-eup-vol1-r0.pdf",
    "note": "The utility's filing, which cuts its target from 10,000 miles to about 5,000 and reports a multi-billion-dollar cost."
   },
   {
    "name": "California Public Utilities Commission: undergrounding programs description",
    "url": "https://www.cpuc.ca.gov/industries-and-topics/electrical-energy/infrastructure/electric-reliability/undergrounding-program-description",
    "note": "Regulator's overview of undergrounding as a wildfire measure and how costs are approved."
   },
   {
    "name": "PG&E files 10-year undergrounding plan (press release)",
    "url": "https://investor.pgecorp.com/news-events/press-releases/press-release-details/2026/PGE-Files-10-Year-Electrical-Undergrounding-Plan-to-Deliver-Permanent-Wildfire-Protection-and-Improve-Safety-Reliability-and-Affordability/default.aspx",
    "note": "Company announcement of the plan and its cost."
   }
  ],
  "priorArt": "PG&E's 10-year undergrounding plan (filed 2026), which shrank from a 10,000-mile goal to about 5,000.",
  "feasibility": 4,
  "feasibilityWhy": "Undergrounding is happening at utility scale but costs roughly $2 to 3 million a mile, so it is limited to the highest-risk corridors, as he proposed.",
  "lever": "Compare the cost per mile with covered conductors for his own county's highest-risk lines.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-008": {
  "realWorld": [
   {
    "name": "Dow and X-energy receive NRC construction permit (U.S. Department of Energy)",
    "url": "https://www.energy.gov/ne/articles/dow-x-energy-receive-construction-permit-advanced-nuclear-project-texas",
    "note": "Reports an NRC construction permit for four Xe-100 helium-cooled reactors at Dow's Seadrift site to supply power and high-temperature process steam."
   },
   {
    "name": "X-energy regulatory milestones",
    "url": "https://x-energy.com/regulatory-milestones/",
    "note": "Lists the Xe-100 helium-cooled pebble-bed design's licensing steps with the NRC."
   }
  ],
  "priorArt": "Dow and X-energy's Seadrift project (permit 2026) is built around process steam for an industrial site.",
  "feasibility": 4,
  "feasibilityWhy": "A real industrial site now has a construction permit for nuclear process steam; steel, ammonia and cement heat at higher temperatures is still untested.",
  "lever": "Ask which temperature the Xe-100 can deliver and match it to the lowest-temperature steps in ammonia or cement.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-009": {
  "realWorld": [
   {
    "name": "STEP Demo project update (sCO2 Symposium 2026)",
    "url": "https://sco2symposium.com/proceedings2026/sCO2-KeyNote-Daniel-Dodd-2026.pdf",
    "note": "Keynote on the 10 MWe supercritical-CO2 pilot in San Antonio, which has run simple-cycle tests at 500 C and plans a hotter recompression cycle."
   }
  ],
  "priorArt": "The STEP Demo 10 MWe sCO2 pilot plant in San Antonio.",
  "feasibility": 3,
  "feasibilityWhy": "A pilot is running and partly tested; retrofitting existing thermal plants at scale is not yet shown.",
  "lever": "Find which existing plant owner has a heat source in the 500 C range and ask them about a retrofit study.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-010": {
  "realWorld": [
   {
    "name": "PTR: Grain Belt, SunZia and long-distance HVDC in the US",
    "url": "https://ptr.inc/grain-belt-sunzia-long-distance-hvdc-us/",
    "note": "Explains that SunZia's roughly 550-mile line entered service in 2026 while others remain in permitting."
   },
   {
    "name": "Grain Belt Express Phase 1 permitting dashboard",
    "url": "https://www.permits.performance.gov/permitting-project/fast-41-covered-projects/grain-belt-express-transmission-phase-1",
    "note": "Federal tracker showing the long HVDC line still in review, with completion of the federal review estimated for March 2027."
   },
   {
    "name": "DOE National Transmission Needs Study, draft July 2026",
    "url": "https://www.energy.gov/documents/national-transmission-needs-study-draft-july-2026",
    "note": "Federal draft assessment of where new transmission is needed."
   }
  ],
  "priorArt": "The SunZia HVDC line (in service 2026) and the Department of Energy's national transmission studies.",
  "feasibility": 3,
  "feasibilityWhy": "Long-distance HVDC is being built one line at a time; a connected national spine with isolating microgrids is not.",
  "lever": "Map existing and proposed HVDC lines and mark the gaps between regional grids.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-011": {
  "realWorld": [
   {
    "name": "World Nuclear Association: Nuclear desalination",
    "url": "https://world-nuclear.org/Information-Library/Non-power-nuclear-applications/Industry/Nuclear-Desalination",
    "note": "Overview of existing nuclear-coupled desalination, including India's Kudankulam plant of about 10,200 cubic metres a day."
   },
   {
    "name": "IAEA INIS: Nuclear Desalination Demonstration Plant, Kalpakkam",
    "url": "https://inis.iaea.org/records/s1dmm-cpn25",
    "note": "Describes India's demonstration plant with thermal and reverse-osmosis units that have run continuously since commissioning."
   },
   {
    "name": "IAEA INIS: Nuclear powered desalination in the United Arab Emirates",
    "url": "https://inis.iaea.org/records/ptqnm-91543",
    "note": "Study of technology options and costs for coupling desalination to UAE reactors; an assessment rather than a built plant."
   }
  ],
  "priorArt": "Kalpakkam (India) nuclear desalination demonstration and Kudankulam units, in operation.",
  "feasibility": 3,
  "feasibilityWhy": "Small nuclear-coupled desalination plants already run in India, but pairing them with large-scale desert greening has not been shown.",
  "lever": "Take a 100,000 cubic metre a day target and size the reactor and brine disposal using the IAEA feasibility tools.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-012": {
  "realWorld": [
   {
    "name": "Energize Framingham: Framingham's geothermal network",
    "url": "https://energizeframingham.org/2026/05/15/framinghams-geothermal-network-state-national-interest/",
    "note": "Reports a utility-run neighbourhood geothermal network serving dozens of buildings and expanding with more boreholes."
   },
   {
    "name": "Eversource: Framingham geothermal expansion",
    "url": "https://www.eversource.com/residential/save-money-energy/clean-energy-options/geothermal-energy/framingham-geothermal-expansion",
    "note": "The utility's page on doubling the network, pending state approval, with construction planned if approved."
   },
   {
    "name": "MassCEC: Massachusetts thermal energy networks",
    "url": "https://www.masscec.com/blog/how-massachusetts-leading-way-thermal-energy-networks",
    "note": "Describes the state program behind several utility-led networked-geothermal pilots."
   }
  ],
  "priorArt": "Framingham, Massachusetts' utility-run neighborhood geothermal network, expanding in 2026.",
  "feasibility": 4,
  "feasibilityWhy": "A utility already runs a neighbourhood network and a state program backs more; aquifer storage versions are less common.",
  "lever": "Check whether your own county's utility has a thermal-network pilot application with the state regulator.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-013": {
  "realWorld": [
   {
    "name": "Aurora Innovation: driverless network expands to 10 routes",
    "url": "https://ir.aurora.tech/news-events/press-releases/detail/132/aurora-triples-driverless-network-to-10-routes-and-prepares-to-expand-across-u-s-sun-belt",
    "note": "Company announcement of driverless freight on ordinary Texas interstate routes, expanding across the Sun Belt."
   },
   {
    "name": "FreightWaves: McLane and Aurora launch autonomous hauls in Texas",
    "url": "https://www.freightwaves.com/news/aurora-mclane-autonomous-hauls-texas-volvo-oklahoma-city",
    "note": "Trade coverage of customers using driverless trucks on a Texas route and a Volvo route reaching Oklahoma City."
   },
   {
    "name": "Caltrans: Truck-only lanes",
    "url": "https://dot.ca.gov/programs/traffic-operations/legal-truck-access/truck-only-lanes/",
    "note": "The state's page on existing truck-only lanes, which are conventional freight lanes rather than autonomous corridors."
   }
  ],
  "priorArt": "Aurora's driverless freight on shared Texas interstates (2026); California's conventional truck-only lanes on I-5.",
  "feasibility": 3,
  "feasibilityWhy": "Driverless trucks already work on ordinary highways, so a dedicated lane is a refinement; no autonomous-only corridor proposal was found for I-5 or 99.",
  "lever": "Ask Caltrans or a freight council whether the existing I-5 truck lanes could pilot platooning data collection.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-014": {
  "realWorld": [
   {
    "name": "Los Angeles Council File 13-1357-S2: seismic bond and retrofit assistance",
    "url": "https://lms.lacity.gov/files/13-1357-S2",
    "note": "City record on a bond-program idea for soft-story and non-ductile concrete retrofits that never became an established bond program."
   },
   {
    "name": "City of Berkeley: Mandatory earthquake retrofit programs",
    "url": "https://berkeleyca.gov/construction-development/seismic-safety/mandatory-earthquake-retrofit-programs",
    "note": "Berkeley mandates retrofits for qualifying soft-story buildings and offers financing and a transfer-tax rebate for seismic work."
   }
  ],
  "priorArt": "Los Angeles's soft-story retrofit ordinance and Berkeley's seismic transfer-tax rebate.",
  "feasibility": 3,
  "feasibilityWhy": "Mandates and some financing exist, but a bond repaid by insurance savings has not been set up; insurer cooperation is the missing piece.",
  "lever": "Ask a California insurer or the state earthquake authority if retrofit-linked premium cuts could back a bond.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-015": {
  "realWorld": [
   {
    "name": "California Board of Forestry: Defensible space zones 0, 1 and 2",
    "url": "https://bof.fire.ca.gov/projects-and-programs/defensible-space-zones-0-1-and-2/",
    "note": "State program page for the new five-foot ember-resistant Zone 0 requirement."
   },
   {
    "name": "BBK Law: Board of Forestry adopts emergency Zone 0 regulations",
    "url": "https://bbklaw.com/resources/la090926-california-board-of-forestry-adopts-emergency-zone-0-regulations-under-ab-3074",
    "note": "Law-firm explainer of the rule that bars combustible mulch and new combustible fences next to homes in very high hazard zones."
   },
   {
    "name": "City of Solana Beach: new statewide Zone 0 regulations",
    "url": "https://cityofsolanabeach.ca.gov/en/node/3914",
    "note": "City notice that new construction must comply right away and existing homes phase in over several years."
   }
  ],
  "priorArt": "California's Zone 0 rule under AB 3074, adopted as emergency regulations in 2026.",
  "feasibility": 4,
  "feasibilityWhy": "Ember-resistant zones are now law in high-hazard areas of California; smart evacuation and whole-community design are less standardized.",
  "lever": "Read the Zone 0 text for your own county's hazard zone and note where it stops short of community-wide design.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-016": {
  "realWorld": [
   {
    "name": "GAF Timberline Solar data sheet",
    "url": "https://www.gaf.com/en-us/document-library/documents/data-sheets/timberline-solar-data-sheet-sm512.pdf",
    "note": "Spec sheet for a solar roofing system that is installed as the roof covering itself."
   },
   {
    "name": "Florida Building Commission: Solar Roof installation manual (approval record)",
    "url": "https://www.floridabuilding.org/upload/PR_Instl_Docs/FL41923_R4_II_Solar%20Roof%20Install%20Manual%20-%2003-17-2026.pdf",
    "note": "Shows a roof-integrated solar system approved through a state product-approval process, including the installation conditions."
   },
   {
    "name": "Sustainable Energy Action Committee: BIPV roof inspection checklists",
    "url": "https://sustainableenergyaction.org/resources/residential-bipv-roof-coverings-roofing-electrical-inspection-checklists/",
    "note": "Explains that inspectors already apply roofing and electrical code rules to building-integrated solar roofs."
   }
  ],
  "priorArt": "Building-integrated solar roofing such as GAF Timberline Solar and Tesla Solar Roof, tested to a roofing standard (UL 7103).",
  "feasibility": 4,
  "feasibilityWhy": "Products are certified and code-reviewed already; the issue is cost and durability, and some sellers have pulled back from this market.",
  "lever": "Compare a certified solar roof quote to a standard roof plus panels for one house plan to see the premium.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-017": {
  "realWorld": [
   {
    "name": "Open Factory: three blueprints for the autonomous American factory",
    "url": "https://open-factory.com/articles/1872-foundational-industries-hadrian/",
    "note": "Describes Hadrian's standardized, swappable automated stations for high-mix, low-volume parts."
   }
  ],
  "priorArt": "Hadrian's automated factory stations and other US reshoring startups.",
  "feasibility": 3,
  "feasibilityWhy": "A funded company already builds standardized automated production cells; small local factories that reconfigure across product types is still unproven.",
  "lever": "Pick one product family and list which Hadrian-style stations it would need, to test the reconfiguration claim.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-018": {
  "realWorld": [
   {
    "name": "Union Pacific debuts first battery-electric locomotives in Southern California",
    "url": "https://www.up.com/press-releases/growth/battery-electric-locomotives-debut-260923",
    "note": "Railroad announcement of battery-electric units being tested in its Southern California yards."
   },
   {
    "name": "Wabtec FLXdrive",
    "url": "https://www.wabteccorp.com/locomotive/alternative-fuel-locomotives/FLXdrive",
    "note": "The battery-electric locomotive with modular batteries and fast charging used in these trials."
   },
   {
    "name": "Dayton-Phoenix Group: VOLT electrification",
    "url": "https://www.dayton-phoenix.com/%e2%9a%a1volt-electrification-made-simple/",
    "note": "Product page for portable battery-tender containers designed to be swapped quickly."
   },
   {
    "name": "Electrek: more battery-powered locomotives headed to Union Pacific yards in 2027",
    "url": "https://electrek.co/2026/12/05/more-battery-powered-locomotives-headed-to-union-pacific-yards-in-2027/",
    "note": "December 2026 coverage that more battery locomotives are planned for yard use."
   }
  ],
  "priorArt": "Wabtec FLXdrive battery locomotives, and swappable-battery rail startups such as Ailit (Y Combinator, 2026).",
  "feasibility": 3,
  "feasibilityWhy": "Battery locomotives are in yard trials, and at least two companies sell or build swappable battery containers for rail; mainline electrification is the missing, expensive part.",
  "lever": "Contact a short-line railroad about piloting a swappable battery car on one branch line.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-019": {
  "realWorld": [
   {
    "name": "Habitat Magazine: NYC Accelerator launches new portal for building owners",
    "url": "https://www.habitatmag.com/Publication-Content/Bricks-Bucks/2026/April-2026/momentum-portal-building-retrofits-accelerator",
    "note": "April 2026 report on a portal that generates a retrofit scope, cost, savings and incentives for a building from its address."
   },
   {
    "name": "Cambio: joins forces with IMT to accelerate building performance standards compliance",
    "url": "https://cambio.ai/news/cambio-joins-forces-with-imt",
    "note": "Company news on AI retrofit analytics and capital planning built from audits and building data."
   },
   {
    "name": "Built Environment Smarter Transformation: Geovation Scotland and GreenFlip",
    "url": "https://www.be-st.build/blogs/geovation-scotland-scaling-retrofit-innovation-with-greenflip",
    "note": "Describes a UK tool that finds high-potential homes and packages retrofit portfolios."
   }
  ],
  "priorArt": "NYC Accelerator's Momentum portal (2026) and similar AI retrofit-scoping tools such as Cambio and GreenFlip.",
  "feasibility": 4,
  "feasibilityWhy": "Address-level AI scoping and pricing for retrofits is live in New York and in startups; city-scale QA of the finished work is less visible.",
  "lever": "Ask a city retrofit programme whether its scoping tool also checks the contractor's finished work against the plan.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-020": {
  "realWorld": [
   {
    "name": "Georgetown Climate Center: Oakwood Beach buyout case study",
    "url": "https://www.georgetownclimate.org/files/MRT/GCC_20_Oakwood-4web.pdf",
    "note": "Describes the Staten Island neighbourhood where most homeowners joined a state buyout and the land became open space."
   },
   {
    "name": "California Governor's Office of Emergency Services: Hazard Mitigation Grant Program",
    "url": "https://www.caloes.ca.gov/office-of-the-director/operations/recovery-directorate/hazard-mitigation/hm-grant-opportunities/hma-hmgp/",
    "note": "State page explaining federal funds that can pay for voluntary property buyouts, usually 75 percent federal with a local match, after a disaster declaration."
   },
   {
    "name": "Los Angeles Times: new sea level rise bill proposes buyouts",
    "url": "https://www.latimes.com/environment/story/2026-12-07/el-nino-sea-level-rise-buyout-rentback-new-bill-california-legislature",
    "note": "Reports a bill to fund buyouts and rent-back for threatened coastal homes in California, a reintroduction after an earlier proposal was vetoed."
   },
   {
    "name": "Stanford Ocean Solutions: buyout programs policy brief",
    "url": "https://oceansolutions.stanford.edu/sites/g/files/sbiybj25061/files/media/file/buyout_programs_web.pdf",
    "note": "Policy brief on how buyout programs work and where California's tools fall short."
   }
  ],
  "priorArt": "Oakwood Beach, Staten Island's community-led state buyout after Hurricane Sandy, and FEMA hazard-mitigation buyouts.",
  "feasibility": 3,
  "feasibilityWhy": "Buyouts happen after disasters and are patchy; a pre-planned corridor with designated rebuild zones is only now being legislated in California.",
  "lever": "Support or track the 2026 California buyout and rent-back bill and ask your county if it has a pre-mapped retreat zone.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-021": {
  "realWorld": [
   {
    "name": "The Ocean Cleanup annual report 2025",
    "url": "https://assets.theoceancleanup.com/app/uploads/2026/09/The-Ocean-Cleanup_Annual-Report-2025.pdf",
    "note": "Reports 27.3 million kg caught from rivers in 2025 and that the ocean System 03 paused extraction for a year to map the densest plastic and improve steering."
   },
   {
    "name": "The Ocean Cleanup 2025 in review",
    "url": "https://theoceancleanup.com/updates/2025-in-review-the-ocean-cleanup/",
    "note": "Summarizes over 25 million kg removed in 2025 and a total above 45 million kg."
   }
  ],
  "priorArt": "The Ocean Cleanup's System 03 (deployed 2023) tows a net between two ships and returns plastic to shore; its Interceptors work rivers.",
  "feasibility": 3,
  "feasibilityWhy": "Real systems exist, but the ocean catch is only hundreds of thousands of kg a year, and recycling at sea on a drone-fed freighter is not what anyone runs.",
  "lever": "Model the cost per kg of a drone-to-mothership handoff versus tow-and-return, using the public catch figures.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-022": {
  "realWorld": [
   {
    "name": "PlasticsToday: cruise ships turn plastic waste into marine fuel",
    "url": "https://www.plasticstoday.com/packaging/plastic-packaging-waste-to-fuel-plan-sets-sail",
    "note": "January 2026 plan for port-based pyrolysis of cruise-ship plastic into marine fuel; the processing is on land because international rules require ships to deliver plastic to ports."
   },
   {
    "name": "Klean Industries: plastic pyrolysis and low-carbon marine fuel, Malta",
    "url": "https://kleanindustries.com/projects/plastic-pyrolysis/low-carbon-marine-fuel/",
    "note": "A company project converting plastic into marine fuel on land."
   },
   {
    "name": "ScienceDirect review: marine plastic pyrolysis oil",
    "url": "https://www.sciencedirect.com/science/article/pii/S0306261925014898",
    "note": "Review of using plastic pyrolysis oil as a maritime fuel."
   }
  ],
  "priorArt": "Port-based plastic-to-marine-fuel schemes such as Klean Industries in Malta and a 2026 Caribbean cruise-port plan.",
  "feasibility": 2,
  "feasibilityWhy": "Plastic-to-marine-fuel works on land; no ship-based processing vessel was found, and international rules push plastic processing to ports.",
  "lever": "Ask a pyrolysis vendor for the footprint and power draw of a container-sized unit and test it on a barge in a port.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-023": {
  "realWorld": [
   {
    "name": "Utah Division of Water Resources: Cloud seeding",
    "url": "https://water.utah.gov/cloudseeding/",
    "note": "State program running a remote ground-based seeding network and testing drones."
   },
   {
    "name": "U.S. GAO: Cloud Seeding Technology, assessing effectiveness",
    "url": "https://www.gao.gov/assets/880/876410.pdf",
    "note": "Federal review of whether cloud seeding works; finds effectiveness hard to measure and notes the cost range of western programs."
   },
   {
    "name": "Colorado Sun: cloud-seeding company claims big water boost",
    "url": "https://coloradosun.com/2026/08/05/cloud-seeding-company-billion-gallons-water-utah-colorado-river/",
    "note": "August 2026 report of a company claiming extra water for the Colorado River basin, with the claim still disputed."
   },
   {
    "name": "Saudi Green Initiative",
    "url": "https://www.sgi.gov.sa/sgi-initiatives",
    "note": "Government program that reports restoring land and planting trees at national scale."
   }
  ],
  "priorArt": "Utah's and Colorado's state cloud-seeding programs.",
  "feasibility": 3,
  "feasibilityWhy": "Cloud seeding is routine in several western states, but its benefit is hard to measure; large-scale desert reversal and water redirection are not combined anywhere.",
  "lever": "Ask a state water agency for its seeding evaluation and the cost per acre-foot it reports.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-024": {
  "realWorld": [
   {
    "name": "Saudi Green Initiative",
    "url": "https://www.sgi.gov.sa/sgi-initiatives",
    "note": "Government program that reports restoring land and planting trees at national scale."
   },
   {
    "name": "U.S. GAO: Cloud Seeding Technology, assessing effectiveness",
    "url": "https://www.gao.gov/assets/880/876410.pdf",
    "note": "Federal review of whether cloud seeding works; finds effectiveness hard to measure and notes the cost range of western programs."
   }
  ],
  "priorArt": "Saudi Green Initiative, which irrigates greening with rainwater, dams and treated wastewater rather than long desal pipelines.",
  "feasibility": 2,
  "feasibilityWhy": "A national greening program exists, but pumping desalinated water to greening belts is costly and none was found at scale.",
  "lever": "Compute the energy per cubic metre to lift desalinated water 500 metres inland and compare to treated wastewater.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-025": {
  "realWorld": [
   {
    "name": "Geoengineering Monitor: stratospheric aerosol injection",
    "url": "https://www.geoengineeringmonitor.org/technologies/stratospheric-aerosol-injection",
    "note": "Advocacy tracker saying the SCoPEx balloon trial was cancelled in 2024 and that private launches continue without a treaty."
   },
   {
    "name": "U.S. GAO: Science and Tech Spotlight on solar geoengineering",
    "url": "https://www.gao.gov/assets/gao-26-108837.pdf",
    "note": "2026 federal overview of solar geoengineering technologies, risks and governance gaps."
   },
   {
    "name": "The Atlantic: A private company wants to block the sun, responsibly",
    "url": "https://www.theatlantic.com/science/2026/04/stardust-solar-radiation-management/686664/",
    "note": "April 2026 profile of Stardust Solutions and its plans to build regulation before outdoor tests."
   }
  ],
  "priorArt": "SCoPEx at Harvard, a small balloon test cancelled in 2024 before it flew.",
  "feasibility": 2,
  "feasibilityWhy": "Small monitored trials were tried and cancelled under opposition; no accepted shutdown framework exists.",
  "lever": "Draft a one-page shutdown-threshold spec (what is measured, who can trigger it) and share it with a governance group.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-026": {
  "realWorld": [
   {
    "name": "Reef Restoration and Adaptation Program: Cloud and Sky Brightening final report",
    "url": "https://gbrrestoration.org/wp-content/uploads/2026/06/RRAP-CS-06_FINAL-REPORT-2025.pdf",
    "note": "Final report showing sprayed seawater aerosol reached cloud height and changed cloud properties during Great Barrier Reef field work."
   },
   {
    "name": "Southern Cross University: Marine cloud brightening",
    "url": "https://www.scu.edu.au/research/reefs-and-oceans/marine-cloud-brightening/",
    "note": "University program page for the reef cloud brightening research."
   },
   {
    "name": "Atmospheric Chemistry and Physics: cloud brightening over the Great Barrier Reef model study",
    "url": "https://acp.copernicus.org/articles/26/15895/2026/",
    "note": "2026 modelling paper on how aerosol variation affects reef cloud brightening."
   }
  ],
  "priorArt": "Australia's Great Barrier Reef marine cloud brightening research (Southern Cross University and the Reef Restoration and Adaptation Program, 2020s).",
  "feasibility": 2,
  "feasibilityWhy": "Field tests show aerosol reaches clouds, but effects are small and local, and no reef-scale cooling has been shown.",
  "lever": "Follow the program's next field season and ask what area one vessel set can shade.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-027": {
  "realWorld": [
   {
    "name": "California Governor's Office: 400 wildfire prevention projects and draft five-year action plan",
    "url": "https://www.gov.ca.gov/2026/06/05/governor-newsom-fast-tracks-400-wildfire-prevention-projects-expands-prescribed-fire-and-unveils-draft-five-year-action-plan/",
    "note": "June 2026 announcement of fast-tracked projects, prescribed fire and a draft 2026 to 2030 plan."
   },
   {
    "name": "CAL FIRE Vegetation Management Program",
    "url": "https://www.fire.ca.gov/what-we-do/natural-resource-management/vegetation-management-program",
    "note": "State program funding prescribed fire and some mechanical treatment on state responsibility lands."
   }
  ],
  "priorArt": "California's strategic fuel break network and prescribed grazing in the 2026 to 2030 draft Wildfire and Landscape Resilience Action Plan.",
  "feasibility": 4,
  "feasibilityWhy": "The state is already building fuel breaks and funding grazing; permanent regional-scale supercorridors with access roads are a larger, newer step.",
  "lever": "Look up the fuel breaks planned near your area in the draft action plan and note which have grazing agreements.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-028": {
  "realWorld": [
   {
    "name": "Indigo Ag: carbon credit resources",
    "url": "https://www.indigoag.com/carbon-resources",
    "note": "Describes paying farmers a share of credits only after verification, using the Soil Enrichment Protocol."
   },
   {
    "name": "Michigan MDARD: NextGen Crop Insurance Pilot",
    "url": "https://www.michigan.gov/mdard/business-development/grantfund/nextgen-crop-insurance-pilot",
    "note": "State pilot offering lower premiums for farmers who adopt soil-health practices."
   },
   {
    "name": "USDA: cancels climate-smart commodities partnerships, April 2025",
    "url": "https://www.usda.gov/about-usda/news/press-releases/2025/04/14/usda-cancels-biden-era-climate-slush-fund-reprioritizes-existing-funding-farmers",
    "note": "Federal announcement ending a program that paid for climate-friendly farming pilots."
   }
  ],
  "priorArt": "Indigo Ag's verified carbon payments and Michigan's NextGen crop insurance pilot (2027 crop year).",
  "feasibility": 3,
  "feasibilityWhy": "Verified soil payments exist and one state is piloting insurance discounts; a federal yield-guarantee backstop tied to verified gains does not.",
  "lever": "Follow the Michigan pilot's results and pitch the same design to another state department of agriculture.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-029": {
  "realWorld": [
   {
    "name": "CarbonCredits.com: Exomad Green and Carbonfuture lock in 1.1M tonnes of biochar",
    "url": "https://carboncredits.com/biochar-carbon-removal-is-heating-up-exomad-green-and-carbonfuture-lock-in-1-1m-tonnes-through-2035/",
    "note": "Reports biochar as the largest durable carbon-removal pathway, with multi-year purchase deals through 2035."
   },
   {
    "name": "Integrity Council for the Voluntary Carbon Market: biochar methodologies",
    "url": "https://www.icvcm.org/biochar/",
    "note": "Shows the high-integrity label approved for a biochar carbon methodology."
   }
  ],
  "priorArt": "Commercial biochar carbon removal sold through registries such as Puro.earth.",
  "feasibility": 5,
  "feasibilityWhy": "Biochar is already the biggest durable carbon-removal channel; scaling and soil-health claims are the open questions.",
  "lever": "Buy a test lot from a certified producer and run it on one plot with a soil lab baseline.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-030": {
  "realWorld": [
   {
    "name": "California RNG Project Tracker: operating, under construction and planned",
    "url": "https://rngmap.com/rng-projects/california/",
    "note": "Tracker listing California dairy and landfill biogas projects that inject renewable gas into pipelines."
   },
   {
    "name": "SoCalGas: Maas Energy Works dairy RNG success story",
    "url": "https://www.socalgas.com/sustainability/renewable-gas/rng-success-stories/maas-energy-works",
    "note": "Example of a dairy cluster using private gathering lines to a central plant that injects renewable gas into the utility grid."
   }
  ],
  "priorArt": "California dairy and landfill biogas projects connected to the gas grid.",
  "feasibility": 5,
  "feasibilityWhy": "Dozens of projects operate or are being built in California alone; a single standard across landfills, dairies and mines is the missing layer.",
  "lever": "Pull the tracker data and identify clusters of dairies without a collection pipeline.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-031": {
  "realWorld": [
   {
    "name": "Commonwealth: community-led mangrove restoration in Gazi Bay, Kenya (Mikoko Pamoja)",
    "url": "https://thecommonwealth.org/case-study/case-study-community-led-mangrove-restoration-and-conservation-gazi-bay-kenya-lessons",
    "note": "Case study of a small community project whose carbon-credit income pays for guards and local needs."
   },
   {
    "name": "World Bank document on the Delta Blue mangrove project",
    "url": "https://documents1.worldbank.org/curated/en/099092223142013793/pdf/P1803270733769058099a406ce8a40b23e6.pdf",
    "note": "Describes a very large mangrove restoration project in Pakistan registered under a Verra wetland methodology."
   },
   {
    "name": "Verra project 2360: Virginia Coast Reserve seagrass restoration",
    "url": "https://carbon.supply/p/verra/2360/",
    "note": "Registry listing for a Nature Conservancy seagrass project that was still in the pipeline with no credits issued."
   }
  ],
  "priorArt": "Mikoko Pamoja in Kenya (credits issued 2014 to 2018) and the Delta Blue project in Pakistan.",
  "feasibility": 5,
  "feasibilityWhy": "Blue carbon projects are registered and funded worldwide; scale and credit integrity are the open issues.",
  "lever": "Pick a Southern California estuary and check which restoration permits and credits it qualifies for.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-032": {
  "realWorld": [
   {
    "name": "City of Phoenix: Cool Pavement Program",
    "url": "https://www.phoenix.gov/administration/departments/streets/initiatives/pavement-maintenance/cool-pavement-program.html",
    "note": "City program that coats streets with reflective sealant; the city reports well over 200 miles applied."
   },
   {
    "name": "ULI Developing Urban Resilience: cool surfaces, roofs and roads",
    "url": "https://developingresilience.uli.org/case/cool-surfaces-roofs-and-roads/",
    "note": "Case study of Los Angeles' cool-roof code and cool-pavement pilots, with surface temperature drops of about 10 degrees F."
   },
   {
    "name": "City of Phoenix 2026 Heat Response Plan",
    "url": "https://www.phoenix.gov/content/dam/phoenix/heatsite/documents/2026%20Heat%20Response%20Plan.pdf",
    "note": "A city plan with dozens of actions: cooling centers, home cooling help, worker protections and outreach."
   }
  ],
  "priorArt": "Los Angeles's cool-roof code and Phoenix's Cool Pavement Program.",
  "feasibility": 5,
  "feasibilityWhy": "Two large cities run cool surfaces and heat offices; a bundled kit with shade and cool corridors is less standardized.",
  "lever": "Assemble the measured costs and temperature results from Phoenix and LA into a one-page kit for a small city.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-033": {
  "realWorld": [
   {
    "name": "CSIRO: Spatial tool for water accounting in the Murray-Darling Basin",
    "url": "https://www.csiro.au/en/research/natural-environment/water/Murray-Darling-Basin/Spatial-tool-MDB",
    "note": "Satellite-based tool for tracking water use on the Murray-Darling floodplain."
   },
   {
    "name": "OpenET consortium press release",
    "url": "https://etdata.org/press-release-10-2021/",
    "note": "Announcement of a satellite platform giving field-scale water-use data for western US water management."
   },
   {
    "name": "NSW Water Dashboard: water trade",
    "url": "https://data.nsw.gov.au/data/en/dataset/nsw-water-dashboards-water-trade",
    "note": "Public daily data on water trades in New South Wales."
   }
  ],
  "priorArt": "Australia's Murray-Darling water market with satellite evapotranspiration data, plus OpenET in the western US (announced 2021).",
  "feasibility": 3,
  "feasibilityWhy": "Water trading and satellite verification exist separately within regions; a cross-border market with automatic verification is untried.",
  "lever": "Pull OpenET field data for one California basin and compare it with reported diversions to test verification accuracy.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-034": {
  "realWorld": [
   {
    "name": "WBCSD: MATI, unlocking carbon finance for smallholder agriculture",
    "url": "https://www.wbcsd.org/resources/mati-unlocking-carbon-finance-for-smallholder-agriculture/",
    "note": "Describes spreading basalt rock dust on smallholder farms funded by verified carbon removal."
   },
   {
    "name": "UNDO Carbon: Kingston wollastonite rebate 2026",
    "url": "https://un-do.com/resources/blog/the-kingston-wollastonite-rebate-2026-helping-farmers-access-fully-subsidized-soil-resilience/",
    "note": "Program supplying and spreading wollastonite with soil testing for farmers in Ontario."
   },
   {
    "name": "Springer: soil remineralizers after Brazil's legal framework",
    "url": "https://link.springer.com/article/10.1007/s42729-026-03446-8",
    "note": "Review of Brazil's remineralizer law and the research that followed it."
   }
  ],
  "priorArt": "Brazil's 2013 remineralizer law (Law 12,890) and current rock-dust programs such as MATI and UNDO.",
  "feasibility": 3,
  "feasibilityWhy": "Rock-dust remineralization has a legal framework in Brazil and funded programs elsewhere; trace-element balancing of nutrition by region is less developed.",
  "lever": "Order soil tests across a few fields and compare trace elements to published yield-limiting thresholds before choosing a mineral.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-035": {
  "realWorld": [
   {
    "name": "Watergen GEN-L product page",
    "url": "https://watergen.com/product-page-gen-l/",
    "note": "Commercial unit that makes air-to-water at farm scale, listed at thousands of litres a day and a few hundred watt-hours per litre."
   },
   {
    "name": "Mongabay India: liquid-desiccant air-to-water",
    "url": "https://india.mongabay.com/2024/08/innovative-air-to-water-tech-using-liquid-desiccant-makes-affordable-renewable-water/",
    "note": "Reports a liquid-desiccant system producing about 4,000 litres a day with plans to grow much larger."
   },
   {
    "name": "I3 Capital: atmospheric water generation vendors and cost",
    "url": "https://i3-capital.com/green-data/atmospheric-water-generation-vendors-cost",
    "note": "Independent look at vendor claims, noting that small panels yield only a few litres a day."
   }
  ],
  "priorArt": "Watergen's farm-scale units and India's Uravu liquid-desiccant plants.",
  "feasibility": 3,
  "feasibilityWhy": "Units producing thousands of litres a day exist, but at hundreds of watt-hours per litre they only make sense where power is cheap and desal is impractical.",
  "lever": "Price a pilot array against trucking water for one remote site using the vendors' energy numbers.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-036": {
  "realWorld": [
   {
    "name": "Carbfix: direct air capture operations",
    "url": "https://www.carbfix.com/operations/dac",
    "note": "Describes Iceland's geothermal-powered DAC and storage operation."
   },
   {
    "name": "Schneider Electric: direct air capture cost, what 1 Gt of removal takes",
    "url": "https://www.se.com/ww/en/insights/sustainability/sustainability-research-institute/take-scale-direct-air-carbon-capture-storage/",
    "note": "Industry analysis of the scale and cost of direct air capture, including the status of Stratos in Texas."
   },
   {
    "name": "Geo CDR: DAC hubs in Louisiana and Texas back on track",
    "url": "https://www.geocdr.com/2026/04/dac-hubs-in-louisiana-and-texas-back-on-track-testing-three-technologies.html",
    "note": "April 2026 report that two federally backed DAC hubs continue with funding uncertainty."
   }
  ],
  "priorArt": "Climeworks' Mammoth plant in Iceland, which runs on geothermal energy.",
  "feasibility": 3,
  "feasibilityWhy": "DAC paired with geothermal already runs; gigaton scale and nuclear pairing are projections, and the US hubs' funding is uncertain.",
  "lever": "Request the energy-per-tonne figures from Mammoth and model what a 100,000 tonne plant needs from a nearby baseload source.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-037": {
  "realWorld": [
   {
    "name": "Google Jigsaw: A Practical Guide to Prebunking Misinformation",
    "url": "https://interventions.withgoogle.com/static/pdf/A_Practical_Guide_to_Prebunking_Misinformation.pdf",
    "note": "Explains prebunking, rooted in 1960s inoculation theory, as a scalable way to build resistance before manipulation happens."
   },
   {
    "name": "Rethinking Misinformation Mitigation: The Case for Personalized Digital Interventions",
    "url": "https://doi.org/10.1145/3726831.3726835",
    "note": "Two experiments found interventions work differently by cognitive style and that LLM-written context beat nudges and videos for discernment."
   }
  ],
  "priorArt": "McGuire's inoculation theory (1960s), now applied through Google Jigsaw prebunking campaigns.",
  "feasibility": 2,
  "feasibilityWhy": "Adapting corrective information to a person's style is being studied, but gating destabilising truths by a psychological profile raises consent and manipulation problems nobody has solved.",
  "lever": "Run a small opt-in study that tests tailored versus generic prebunking on one topic.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-038": {
  "realWorld": [
   {
    "name": "Congressional Research Service: U.S. Policy on Lethal Autonomous Weapon Systems",
    "url": "https://www.congress.gov/crs-product/IF11150",
    "note": "Explains the Pentagon directive that requires appropriate human judgment over the use of force and senior review for autonomous weapons."
   },
   {
    "name": "Lieber Institute: human responsibility retained in US positions on autonomous weapons",
    "url": "https://lieber.westpoint.edu/human-responsibility-retained-us-positions-judgment-oversight-laws/",
    "note": "Legal analysis of how US policy keeps human judgment and oversight in the loop."
   }
  ],
  "priorArt": "US Department of Defense Directive 3000.09 on autonomy in weapon systems.",
  "feasibility": 4,
  "feasibilityWhy": "The bounded-authority principle is existing US policy; commanding strategy with AI beyond weapon use is less defined.",
  "lever": "Compare the directive's review requirements to a proposed AI planning aid and note where bounds would need new text.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-039": {
  "realWorld": [
   {
    "name": "AmeriCorps NCCC Forest Corps",
    "url": "https://www.americorps.gov/serve/americorps/americorps-nccc/forest-corps",
    "note": "A current federal programme supplying trained teams for fuels reduction and wildfire work."
   },
   {
    "name": "Civilian Climate Corps for Jobs and Justice Act of 2026 one-pager",
    "url": "https://ocasio-cortez.house.gov/sites/evo-subsites/ocasio-cortez-evo.house.gov/files/evo-media-document/ccc-one-pager.pdf",
    "note": "Bill summary proposing 1.5 million public-works workers over five years."
   },
   {
    "name": "FEMA Strategic Foresight 2050 final report",
    "url": "https://www.fema.gov/sites/default/files/documents/fema_strategic-foresight-2050-final-report.pdf",
    "note": "Discusses how AI may help emergency planning, with cautions on bias and overreliance."
   }
  ],
  "priorArt": "AmeriCorps NCCC Forest Corps and the 2026 Civilian Climate Corps bill proposal.",
  "feasibility": 3,
  "feasibilityWhy": "A workforce pipeline for hardening exists at small scale and a larger one is proposed; AI-driven scheduling is not documented.",
  "lever": "Use a county's fuel-break plan to estimate crew-days and test an AI scheduler on that list.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-040": {
  "realWorld": [
   {
    "name": "The Universal Record: how AI is transforming agriculture (August 2026)",
    "url": "https://universalrecord.org/2026/08/10/ai-transforming-agriculture/",
    "note": "Overview of autonomous tractors and AI crop monitoring now in commercial or research use."
   },
   {
    "name": "Packaging Digest: how e-commerce grocery giants use tech to reduce food waste",
    "url": "https://www.packagingdigest.com/ecommerce/ecommerce-grocery-giants-use-tech-to-reduce-food-waste",
    "note": "Describes AI inventory and temperature tracking in grocery supply chains."
   },
   {
    "name": "FoodWireDaily: Wonder execs lay out plan for autonomous food platform",
    "url": "https://foodwiredaily.net/article/2026-09-28-wonder-execs-lay-out-plan-for-autonomous/",
    "note": "September 2026 report on one company's plan for automated food preparation."
   }
  ],
  "priorArt": "Precision agriculture autonomy and Walmart's automated beef and inventory systems.",
  "feasibility": 3,
  "feasibilityWhy": "Pieces are automated (farm machinery, processing, inventory), but end-to-end autonomous food supply is not in place; it also concentrates risk.",
  "lever": "Map which links in one food chain (say, milk) are already automated and where a single failure would stop it.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-041": {
  "realWorld": [
   {
    "name": "The global AI safety institute network, explained (Centre for Future Generations)",
    "url": "https://cfg.eu/the-ai-safety-institute-network-who-what-and-how/",
    "note": "Explains the international network of government AI safety institutes coordinating on evaluation and standards."
   },
   {
    "name": "European Commission: General-purpose AI models in the AI Act Q&A",
    "url": "https://digital-strategy.ec.europa.eu/en/faqs/general-purpose-ai-models-ai-act-questions-answers",
    "note": "Describes obligations for major AI model providers, including risk assessment and incident reporting for systemic-risk models."
   },
   {
    "name": "European Commission: Enforcement framework of the AI Act",
    "url": "https://digital-strategy.ec.europa.eu/en/policies/enforcement-ai-act",
    "note": "Explains the AI Office's powers from August 2026 to request model access and appoint independent experts."
   }
  ],
  "priorArt": "The international network of government AI safety institutes, and the EU AI Office's enforcement powers from 2026.",
  "feasibility": 3,
  "feasibilityWhy": "National bodies and an EU regulator with audit powers exist; a single independent global council with enforcement does not.",
  "lever": "Compare the EU AI Office's audit powers to what a global body would need and write the gaps as a proposal.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-042": {
  "realWorld": [
   {
    "name": "one sec app review",
    "url": "https://unrotten.app/blog/one-sec-app/",
    "note": "Review of an app that adds a short pause before chosen apps open, citing a six-week study with fewer opening attempts."
   },
   {
    "name": "Zensi: AI screen time control (App Store)",
    "url": "https://apps.apple.com/us/app/zensi-ai-screen-time-control/id6756569023",
    "note": "App where an AI coach grants or denies access after you explain why you need an app."
   },
   {
    "name": "Respite: best AI app blockers and screen time apps 2026",
    "url": "https://respite.liveintently.app/blog/best-ai-app-blockers-screen-time-apps-2026/",
    "note": "Comparison of several app blockers, some rule-based and some AI-driven."
   }
  ],
  "priorArt": "One Sec and similar friction apps, and AI-coach blockers such as Zensi.",
  "feasibility": 4,
  "feasibilityWhy": "Opt-in habit coaches for screen time exist; ones that also govern spending and wider addictions are not common.",
  "lever": "Prototype a spending-pause rule on his own device and track how many purchases get skipped.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-043": {
  "realWorld": [
   {
    "name": "Real-World Economics Review: the digital twin of the economy",
    "url": "https://www.paecon.net/PAEReview/issue94/Pobuda94.pdf",
    "note": "Proposes an agent-based digital twin of a national economy as a tool to design and test policy; presented as a proposal."
   },
   {
    "name": "INET Oxford: agent-based macroeconomics for the UK's Seventh Carbon Budget",
    "url": "https://arxiv.org/abs/2602.15607",
    "note": "2026 paper building a data-driven agent-based model to assess national carbon-budget impacts."
   },
   {
    "name": "UK National Digital Twin Programme",
    "url": "https://www.gov.uk/government/collections/the-national-digital-twin-programme-ndtp",
    "note": "Government programme on connecting infrastructure data; supports scenario testing but is not an economy model."
   },
   {
    "name": "GovTech Singapore: 5 things to know about Virtual Singapore",
    "url": "https://www.tech.gov.sg/technews/5-things-to-know-about-virtual-singapore/",
    "note": "Describes a national-scale 3D city model used for planning and simulations."
   }
  ],
  "priorArt": "Virtual Singapore and the UK National Digital Twin Programme for infrastructure; macro agent-based models in research.",
  "feasibility": 2,
  "feasibilityWhy": "Physical-city twins exist and economic ones are being researched; a nation-scale policy simulation trusted before rollout does not exist.",
  "lever": "Reproduce one published agent-based policy result with open data to see how stable it is.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-044": {
  "realWorld": [
   {
    "name": "Workday Skills Cloud",
    "url": "https://www.workday.com/en-us/pages/cb/workday-skills-cloud.html",
    "note": "Commercial AI skills matching for hiring, learning and internal mobility."
   },
   {
    "name": "Congressional Research Service: artificial intelligence in the workforce",
    "url": "https://www.congress.gov/crs_external_products/IN/PDF/IN12715/IN12715.2.pdf",
    "note": "Federal summary of workforce funds that can pay for AI-era reskilling."
   },
   {
    "name": "Brookings: workforce policy for the age of AI",
    "url": "https://www.brookings.edu/articles/workforce-policy-for-the-age-of-ai/",
    "note": "Policy paper on how to support workers during AI-driven change."
   }
  ],
  "priorArt": "Skills-matching platforms such as Workday Skills Cloud and federal WIOA retraining funds.",
  "feasibility": 4,
  "feasibilityWhy": "Commercial AI matching exists inside employer systems; a public, dynamic matching market with reskilling is not built.",
  "lever": "Test whether one public job centre could pilot a skills-matching tool using open skill taxonomies.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-045": {
  "realWorld": [
   {
    "name": "Resgrid: open-source dispatch and operations",
    "url": "https://resgrid.com/",
    "note": "An open-source computer-aided dispatch system with incidents, personnel, messaging and an API."
   },
   {
    "name": "Resgrid Core on GitHub",
    "url": "https://github.com/Resgrid/Core",
    "note": "Source code for the open dispatch system."
   },
   {
    "name": "bitdispatcher on GitHub",
    "url": "https://github.com/biodream-llc/bitdispatcher",
    "note": "A newer open-source 911 dispatch tool that is still early-version and not certified."
   },
   {
    "name": "aegis-dispatch on GitHub",
    "url": "https://github.com/ARP-source/aegis-dispatch",
    "note": "Open project for protocol-grounded, human-approved caller guidance and translation."
   }
  ],
  "priorArt": "Resgrid (open-source dispatch) plus newer open AI triage projects such as aegis-dispatch.",
  "feasibility": 4,
  "feasibilityWhy": "Open dispatch software exists and AI triage prototypes are appearing; certified, proven copilots for real 911 centres are not yet open.",
  "lever": "Run Resgrid with a volunteer fire department and trial AI-generated call summaries offline.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-046": {
  "realWorld": [
   {
    "name": "NBER: AI tutoring with Khanmigo in a two-year school experiment",
    "url": "https://www.nber.org/papers/w35620",
    "note": "Reports small average maths gains from a school-wide AI tutor, with limited student use."
   },
   {
    "name": "NBER: Making AI tutoring productive, a mastery-based maths experiment",
    "url": "https://www.nber.org/papers/w35621",
    "note": "Trial finding AI plus mastery learning gave only a small gain on practiced material."
   },
   {
    "name": "World Bank: evaluating generative AI on learning outcomes in Nigeria",
    "url": "https://thedocs.worldbank.org/en/doc/0c08ef70ff0e1d81997f116923c0e2c7-0140022025/related/EDU-WP-18-Evaluating-the-Impact-of-Generative-AI-on-Learning-Outcomes-in-Nigeria.pdf",
    "note": "Pilot where guided after-school sessions with an AI assistant raised test scores noticeably in six weeks."
   },
   {
    "name": "Tutor CoPilot (Stanford)",
    "url": "https://nssa.stanford.edu/sites/default/files/Tutor_CoPilot.pdf",
    "note": "Randomized study of AI help for human tutors, with a few points more students mastering topics."
   }
  ],
  "priorArt": "Khanmigo and the Nigeria pilot, plus the Tutor CoPilot study.",
  "feasibility": 3,
  "feasibilityWhy": "AI tutors are deployed widely but randomized results are modest unless sessions are guided; population-scale mastery has not been shown.",
  "lever": "Join or replicate the guided-session design from the Nigeria pilot in one classroom.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-047": {
  "realWorld": [
   {
    "name": "European Commission: General-purpose AI models in the AI Act Q&A",
    "url": "https://digital-strategy.ec.europa.eu/en/faqs/general-purpose-ai-models-ai-act-questions-answers",
    "note": "Describes obligations for major AI model providers, including risk assessment and incident reporting for systemic-risk models."
   },
   {
    "name": "European Commission: Enforcement framework of the AI Act",
    "url": "https://digital-strategy.ec.europa.eu/en/policies/enforcement-ai-act",
    "note": "Explains the AI Office's powers from August 2026 to request model access and appoint independent experts."
   },
   {
    "name": "The global AI safety institute network, explained (Centre for Future Generations)",
    "url": "https://cfg.eu/the-ai-safety-institute-network-who-what-and-how/",
    "note": "Explains the international network of government AI safety institutes coordinating on evaluation and standards."
   }
  ],
  "priorArt": "The EU AI Act's disclosure duties for general-purpose models (in force since August 2025) and access powers for the AI Office (from August 2026).",
  "feasibility": 4,
  "feasibilityWhy": "Mandatory transparency to regulators already exists in the EU; a secure exchange for researchers does not.",
  "lever": "Draft a secure-access protocol for vetted researchers and test it with a small open model developer.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-048": {
  "realWorld": [
   {
    "name": "Clinics On Cloud: Health ATM",
    "url": "https://exceptional.technology/clinics-on-cloud-health-atm-pune-india/",
    "note": "An Indian booth that runs dozens of tests offline with AI guidance and video links to doctors."
   },
   {
    "name": "CarePod debut in Malaysian communities",
    "url": "https://tehtariktimes.com/carepod-debut-bringing-smart-accessible-preventive-healthcare-to-malaysian-communities/",
    "note": "Report on a pod combining point-of-care tests, AI workflow and teleconsultation for semi-urban and rural areas."
   },
   {
    "name": "Assisted telemedicine with AI-supported clinical decisions in rural Rajasthan",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC13659328/",
    "note": "Mixed-methods study finding access improved but physician oversight was still needed."
   }
  ],
  "priorArt": "Health ATMs and rural telemedicine pods in India and Malaysia.",
  "feasibility": 4,
  "feasibilityWhy": "Pods with tests, AI triage and remote doctors are being deployed in rural areas; fully autonomous diagnosis without clinician oversight is not.",
  "lever": "Pilot one booth with an existing rural clinic network and measure referrals avoided.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-049": {
  "realWorld": [
   {
    "name": "Finnish National Agency for Education: multiliteracy and media literacy",
    "url": "https://www.oph.fi/en/education-and-qualifications/multiliteracy-and-media-literacy",
    "note": "National curriculum page showing media literacy built across subjects."
   },
   {
    "name": "Civic Online Reasoning across the curriculum (McGrew and Breakstone, 2023)",
    "url": "https://journals.sagepub.com/doi/full/10.1177/23328584231176451",
    "note": "Stanford study where short lessons raised students' ability to judge online sources."
   },
   {
    "name": "Bad News in the civics classroom",
    "url": "https://www.tandfonline.com/doi/full/10.1080/15391523.2024.2338451",
    "note": "Study of a game that teaches manipulation tactics, with a modest gain in spotting them."
   }
  ],
  "priorArt": "Finland's whole-curriculum media literacy, Stanford's Civic Online Reasoning lessons (2023 study) and the Bad News inoculation game.",
  "feasibility": 4,
  "feasibilityWhy": "Curricula exist and show short-term gains; long-term resilience evidence is mixed.",
  "lever": "Pilot a three-lesson unit with a pre- and six-month post-test in one school.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-050": {
  "realWorld": [
   {
    "name": "NASA/ASEE 1980 summer study, Advanced Automation for Space Missions",
    "url": "https://en.wikisource.org/wiki/Advanced_Automation_for_Space_Missions/Chapter_5.3",
    "note": "The team judged self-replicating machine systems credible in principle and recommended a small lab-scale demonstration; full closure was seen as far harder than partial closure."
   },
   {
    "name": "Orbit2Orbit: space mining companies 2026",
    "url": "https://orbit2orbit.io/insights/space-mining-companies",
    "note": "Snapshot of AstroForge, Karman+, TransAstra and Origin Space: all at prospecting or demonstration stage, none selling mined material."
   },
   {
    "name": "Aerospace America: AstroForge preps second attempt",
    "url": "https://aerospaceamerica.aiaa.org/astroforge-preps-for-second-attempt-at-reaching-an-asteroid/",
    "note": "Its first probe was lost a day after launch in February 2025; the second was assembled in June 2026 and is slated to rendezvous with a metal asteroid."
   }
  ],
  "priorArt": "The 1980 NASA/ASEE self-replicating lunar factory study.",
  "feasibility": 1,
  "feasibilityWhy": "Asteroid prospecting is just starting and nobody has built a self-copying machine beyond paper concepts.",
  "lever": "Read the 1980 study's partial-closure idea and spec a tabletop robot that builds some of its own parts.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-051": {
  "realWorld": [
   {
    "name": "Payload: Varda's prescription for growth",
    "url": "https://payloadspace.com/vardas-prescription-for-growth-from-ceo-will-bruey/",
    "note": "Interview with Varda's CEO on reentry capsules that return drug-crystal experiments from orbit."
   },
   {
    "name": "Orbit Economics: in-space manufacturing companies, every mission logged",
    "url": "https://orbiteconomics.com/in-space-manufacturing/",
    "note": "Tracker of space manufacturing missions including Varda, Space Forge and ZBLAN fiber work on the ISS."
   },
   {
    "name": "CNBC: space race comes for pharma",
    "url": "https://www.cnbc.com/2026/06/09/space-race-pharma-spacex-varda-redwire-drug-development-orbit.html",
    "note": "June 2026 coverage of drug crystallization experiments flown in orbit and returned."
   }
  ],
  "priorArt": "Varda Space Industries' returning capsules and ISS-drawn ZBLAN fiber (2024).",
  "feasibility": 3,
  "feasibilityWhy": "Companies already fly and return products from orbit; routine factories are still experiments, and economics are not yet shown.",
  "lever": "Compare the price per kilogram of a Varda-style return with the value of the drug crystals to find the break-even.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-052": {
  "realWorld": [
   {
    "name": "Caltech: space solar power demonstrator wirelessly transmits power in space",
    "url": "https://www.caltech.edu/about/news/in-a-first-caltechs-space-solar-power-demonstrator-wirelessly-transmits-power-in-space",
    "note": "First in-orbit test of wireless power transfer and a detectable beam to Earth."
   },
   {
    "name": "Caltech: space solar power project ends first mission with successes and lessons",
    "url": "https://www.caltech.edu/about/news/space-solar-power-project-ends-first-in-space-mission-with-successes-and-lessons",
    "note": "Summary of what worked and what failed on the 2023 to 2024 demonstrator."
   },
   {
    "name": "DTIC: recent progress in space-based solar power beaming",
    "url": "https://hdiac.dtic.mil/wp-content/uploads/2025/06/AD1333412_RecentProgressinSpace-BasedSolar-PowerBeaming.pdf",
    "note": "Government-hosted review of demonstrations by several countries."
   }
  ],
  "priorArt": "Caltech's SSPD-1, which transmitted power in orbit and showed a detectable beam to Earth in 2023.",
  "feasibility": 2,
  "feasibilityWhy": "Beaming works as a demonstration; commercial power at grid cost is far off.",
  "lever": "Read the Caltech lessons page and size a 1 MW pilot against the losses they report.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-053": {
  "realWorld": [
   {
    "name": "Blue Origin: Blue Alchemist milestone",
    "url": "https://www.blueorigin.com/news/blue-alchemist-hits-major-milestone-toward-permanent-sustainable-lunar-infrastructure",
    "note": "Company update on turning simulated moon dust into oxygen, metals and solar cells by molten-regolith electrolysis."
   },
   {
    "name": "Aerospace America: from moon dust to moon colonies",
    "url": "https://aerospaceamerica.aiaa.org/departments/from-moon-dust-to-moon-colonies/",
    "note": "Overview of lunar resource processing research and companies."
   },
   {
    "name": "NASA Lunar Surface Technology",
    "url": "https://www.nasa.gov/lunar-surface-technology/",
    "note": "NASA programs including the IPEx regolith excavator designed to move about 20 tonnes per mission."
   },
   {
    "name": "Aerospace America: lunar mining companies prepare for initial missions",
    "url": "https://aerospaceamerica.aiaa.org/drawn-by-helium-3-lunar-mining-companies-prepare-for-initial-missions/",
    "note": "Describes a helium-3 company's planned 2028 prospecting payload."
   }
  ],
  "priorArt": "Blue Origin's Blue Alchemist and ESA and NASA regolith oxygen experiments.",
  "feasibility": 3,
  "feasibilityWhy": "Ground demonstrations make oxygen and metals from simulated regolith; nothing has run on the Moon yet.",
  "lever": "Follow Blue Alchemist's end-to-end demo and ask which output steps are the most power-hungry.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-054": {
  "realWorld": [
   {
    "name": "NASA JPL: Asteroid Redirect Robotic Mission",
    "url": "https://www.jpl.nasa.gov/missions/asteroid-redirect-robotic-mission-arrm/",
    "note": "NASA's cancelled plan to bag a small asteroid and move it into a stable orbit around the Moon."
   },
   {
    "name": "NASA Technical Reports Server: legacy of the Asteroid Redirect Robotic Mission",
    "url": "https://ntrs.nasa.gov/citations/20210007891",
    "note": "Summary of what was learned from the cancelled mission's design."
   },
   {
    "name": "Ars Technica: a private space company has a radical new plan to bag an asteroid",
    "url": "https://arstechnica.com/space/2026/03/a-private-space-company-has-a-radical-new-plan-to-bag-an-asteroid/",
    "note": "March 2026 report on TransAstra's inflatable capture bag concept."
   }
  ],
  "priorArt": "NASA's Asteroid Redirect Mission (cancelled 2017) proposed bagging a small asteroid and parking it near the Moon; TransAstra's capture bag is the current descendant.",
  "feasibility": 2,
  "feasibilityWhy": "The exact idea was studied by NASA and abandoned; a private firm is rebuilding the capture hardware at small scale.",
  "lever": "Follow TransAstra's capture-bag growth from 1 metre to 10 metres and compare its price to the ARRM estimate.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-055": {
  "realWorld": [
   {
    "name": "NASA Lunar Surface Technology",
    "url": "https://www.nasa.gov/lunar-surface-technology/",
    "note": "NASA programs including the IPEx regolith excavator designed to move about 20 tonnes per mission."
   },
   {
    "name": "Blue Origin: Blue Alchemist milestone",
    "url": "https://www.blueorigin.com/news/blue-alchemist-hits-major-milestone-toward-permanent-sustainable-lunar-infrastructure",
    "note": "Company update on turning simulated moon dust into oxygen, metals and solar cells by molten-regolith electrolysis."
   }
  ],
  "priorArt": "NASA's IPEx regolith excavator and Blue Origin's solar-cell-from-regolith work, both ground-based.",
  "feasibility": 2,
  "feasibilityWhy": "Excavators and processing are tested on Earth; autonomous construction on the Moon or Mars with local materials has not been done.",
  "lever": "Build a tiny regolith-simulant paving robot and publish its accuracy results.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-056": {
  "realWorld": [
   {
    "name": "NASA JPL: deep space communications demo exceeds expectations",
    "url": "https://www.jpl.nasa.gov/news/nasas-deep-space-communications-demo-exceeds-project-expectations/",
    "note": "Laser data demonstrated from the Psyche spacecraft at distances up to hundreds of millions of kilometres."
   },
   {
    "name": "ESA: Lunar Pathfinder",
    "url": "https://www.esa.int/articles/about-us/directorates/human-and-robotic-exploration/moon/lunar-science-tech-demos/lunar-pathfinder",
    "note": "Relay spacecraft planned for lunar orbit as a first step toward a connected Moon."
   }
  ],
  "priorArt": "NASA's Deep Space Optical Communications demo (completed 2025) and ESA's Moonlight lunar relay programme.",
  "feasibility": 3,
  "feasibilityWhy": "Deep-space laser links have worked; a shared power-plus-data backbone is only at the concept stage.",
  "lever": "Combine DSOC's link figures with the OPAL concept to sketch one lunar relay with both functions.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-057": {
  "realWorld": [
   {
    "name": "Astroscale: ADRAS-J completes operations and begins deorbit",
    "url": "https://www.astroscale.com/en/news/astroscales-adras-j-mission-completes-operations-begins-deorbit",
    "note": "Company news that the inspection-only mission flew close to a real rocket stage and ended in 2026."
   },
   {
    "name": "Astroscale Japan selects Isar Aerospace to launch ADRAS-J2",
    "url": "https://www.astroscale.com/en/news/astroscale-japan-selects-isar-aerospace-to-launch-adras-j2",
    "note": "Next mission aims to capture and deorbit the same large derelict stage."
   },
   {
    "name": "ESA: ClearSpace-1 ready to be built",
    "url": "https://www.esa.int/articles/about-us/directorates/operations/space-safety/clean-space/clearspace-1-ready-to-be-built",
    "note": "ESA's page on a mission to capture a defunct satellite, now scheduled for around 2030."
   }
  ],
  "priorArt": "Astroscale's ADRAS-J inspection mission and ESA's ClearSpace-1 (planned).",
  "feasibility": 3,
  "feasibilityWhy": "No mission has captured and removed a large piece of debris yet; swarm-scale cleanup is further off.",
  "lever": "Track ADRAS-J2 capture results and calculate how many removals per year are needed to matter for LEO.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-058": {
  "realWorld": [
   {
    "name": "AP News: Trump creating a strategic reserve for rare earth elements",
    "url": "https://apnews.com/article/trump-rare-earths-china-tariffs-reserve-8238230f2bd740af3d2668e1b56155b0",
    "note": "Reports a government-backed reserve for rare earths and critical minerals."
   },
   {
    "name": "Congressional Research Service: rare earth elements and US supply chains",
    "url": "https://www.congress.gov/crs-product/IF13171",
    "note": "Plain summary of the US rare earth supply chain and policy options."
   }
  ],
  "priorArt": "Project Vault, a roughly $12 billion civilian critical-minerals reserve announced in February 2026.",
  "feasibility": 4,
  "feasibilityWhy": "A reserve is now being built; diversifying the supply behind it is the harder part.",
  "lever": "Compare Vault's mineral list with the transition metals most exposed to a single country and note the gaps.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-059": {
  "realWorld": [
   {
    "name": "U.S. trade deals lock in LNG sales with the EU, Japan and South Korea",
    "url": "https://doi.org/10.1111/oet.70005",
    "note": "Academic analysis of US energy-purchase agreements and how binding they are."
   },
   {
    "name": "NBR: the new geopolitics of LNG, Asia's energy security in a divided world",
    "url": "https://www.nbr.org/wp-content/uploads/pdfs/publications/sr120_new_geopolitics_of_lng_may2026.pdf",
    "note": "May 2026 report on how LNG supply deals shape alliances in Asia."
   },
   {
    "name": "U.S. Department of the Interior: $56 billion in deals at Indo-Pacific Energy Security Summit",
    "url": "https://www.doi.gov/trump-administration-announces-deals-totaling-56-billion-during-indo-pacific-energy-security-summit",
    "note": "Government announcement of energy deals negotiated with Asian partners."
   },
   {
    "name": "The Diplomat: US economic diplomacy with allies",
    "url": "https://thediplomat.com/2026/10/us-economic-diplomacy-with-allies-becomes-an-election-showcase-for-trump/",
    "note": "October 2026 analysis of how energy and trade deals are used as leverage."
   }
  ],
  "priorArt": "US LNG-for-trade deals with Japan, South Korea and the EU (2025 to 2026).",
  "feasibility": 4,
  "feasibilityWhy": "The US is already using energy supply as diplomatic leverage; the open question is how binding such pledges are.",
  "lever": "Track which of the announced purchase pledges become signed contracts and publish the ratio.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-060": {
  "realWorld": [
   {
    "name": "MP Materials 2025 annual report (SEC filing)",
    "url": "https://www.sec.gov/Archives/edgar/data/1801368/000180136826000008/mp-20251231.htm",
    "note": "Company filing describing mining and refining at Mountain Pass, including heavy rare earth separation planned in 2026."
   },
   {
    "name": "Feasibility study on vitrification for rare earth wastes",
    "url": "https://doi.org/10.7733/jkrws.2013.11.1.1",
    "note": "2013 Korean study showing rare earth oxides can be locked into glass at high loading."
   },
   {
    "name": "Congressional Research Service: rare earth elements and US supply chains",
    "url": "https://www.congress.gov/crs-product/IF13171",
    "note": "Plain summary of the US rare earth supply chain and policy options."
   }
  ],
  "priorArt": "MP Materials' Mountain Pass mine and refinery; glass vitrification of rare earth wastes was studied by 2013.",
  "feasibility": 3,
  "feasibilityWhy": "A domestic refinery exists and expands into heavy rare earths; making the waste glass part of refining is a research idea, not a standard.",
  "lever": "Ask a refiner whether the waste stream's radioactivity makes vitrification worth a small pilot.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-061": {
  "realWorld": [
   {
    "name": "U.S. Naval Institute Proceedings: the manned-unmanned surface force is here",
    "url": "https://www.usni.org/magazines/proceedings/2026/may/manned-unmanned-surface-force-here",
    "note": "May 2026 piece on unmanned surface vessels already operating with the fleet."
   },
   {
    "name": "Combined Maritime Forces: uncrewed vessel operations enhance Red Sea security",
    "url": "https://combinedmaritimeforces.com/2025/04/07/ctf-153-uncrewed-vessel-operations-enhance-red-sea-security/",
    "note": "Describes a 2025 multi-week patrol by uncrewed vessels in the Red Sea."
   },
   {
    "name": "USNI News: Navy creates a marketplace for medium unmanned surface vessels after cancelling MASC",
    "url": "https://news.usni.org/2026/03/26/navy-creates-new-marketplace-for-medium-unmanned-surface-vessels-after-cancelling-masc-program",
    "note": "March 2026 report that the Navy replaced a big procurement programme with a recurring marketplace for unmanned boats."
   }
  ],
  "priorArt": "US Navy Task Force 59 unmanned patrols and Red Sea uncrewed vessel operations (2025).",
  "feasibility": 3,
  "feasibilityWhy": "Unmanned boats already patrol for awareness; dedicated convoy escort is only proposed.",
  "lever": "Review the Proceedings proposal and list the sensor and decoy roles that could start now.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-062": {
  "realWorld": [
   {
    "name": "European Commission: supply chain stress tests for critical inputs, a proof of concept",
    "url": "https://single-market-economy.ec.europa.eu/publications/supply-chain-stress-tests-critical-inputs-proof-concept_en",
    "note": "EU pilot method for stress-testing supply chains for key inputs."
   },
   {
    "name": "U.S. Department of Commerce: 2021-2024 Quadrennial Supply Chain Review",
    "url": "https://www.trade.gov/sites/default/files/2025-01/20212024-Quadrennial-Supply-Chain-Review.pdf",
    "note": "Federal review of critical supply chains; a periodic report rather than recurring scenario stress tests."
   },
   {
    "name": "FDA: Executive Order 14017 on America's supply chains",
    "url": "https://www.fda.gov/about-fda/reports/executive-order-14017-americas-supply-chains",
    "note": "Summary of the 2021 order that launched one-off sector reviews."
   }
  ],
  "priorArt": "The EU's 2024 proof-of-concept stress test for critical inputs; US Executive Order 14017 supply-chain reviews.",
  "feasibility": 2,
  "feasibilityWhy": "The EU has a trial method and the US a one-off review; no recurring, publicly reported US stress-test regime was found.",
  "lever": "Adapt the EU proof-of-concept scenarios to one US-critical input and publish the results.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-063": {
  "realWorld": [
   {
    "name": "EY: China third-quarter economic review 2026",
    "url": "https://www.ey.com/content/dam/ey-unified-site/ey-com/en-cn/insights/china-opportunities/documents/ey-china-s-third-quarter-economic-review-2026-en.pdf",
    "note": "Reports retail sales growth of only about 2.6 percent through Q3 and falling factory capacity use despite the strategy."
   },
   {
    "name": "CSIS: China's localization drive in semiconductors",
    "url": "https://www.csis.org/analysis/chinas-localization-drive-semiconductors-gains-impetus-allied-chip-export-controls",
    "note": "Analysis showing progress in mature-node chips but limits at the cutting edge."
   },
   {
    "name": "ITIF: internal value chains remain dependent on China",
    "url": "https://itif.org/publications/2026/02/23/internal-value-chains-dependent-china-multinationals-shift-production-to-america/",
    "note": "February 2026 finding that moving production to the US has not reduced dependence on Chinese inputs."
   }
  ],
  "priorArt": "China's 'dual circulation' strategy, the nearest large-scale attempt at internal-demand resilience.",
  "feasibility": 2,
  "feasibilityWhy": "China's version has not restored broad domestic demand, and US reshoring still relies on Chinese inputs.",
  "lever": "Study which of China's measures failed on demand and pick a US-appropriate subset for critical goods only.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-064": {
  "realWorld": [
   {
    "name": "WRI Ross Center Prize for Cities: the 15-minute city",
    "url": "https://prizeforcities.org/project/15-minute-city",
    "note": "Overview of how Paris and other cities apply the concept."
   },
   {
    "name": "Traffic reduction and decarbonization through network changes: evidence from Paris",
    "url": "https://mediatum.ub.tum.de/doc/1742832/1742832.pdf",
    "note": "Study reporting lower car traffic and more cycling after street changes in Paris."
   },
   {
    "name": "The Age: Croydon South flagged as Melbourne's 15-minute pilot, but the idea has not worked",
    "url": "https://www.theage.com.au/national/victoria/news-to-me-inside-the-suburb-flagged-as-melbourne-s-first-walkable-neighbourhood-20260923-p60z3l.html",
    "note": "September 2026 report that a Melbourne pilot produced little visible change."
   }
  ],
  "priorArt": "Paris's 15-minute-city programme (2019 onward) and Melbourne's 20-minute neighbourhood pilots.",
  "feasibility": 4,
  "feasibilityWhy": "Cities already adopt the idea; the freedom-centric framing responds to the real backlash over fears of coercion.",
  "lever": "Write a pledge of voluntary-use design rules (no fines, no zones) and test them with a neighbourhood group.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-065": {
  "realWorld": [
   {
    "name": "Aurora Innovation: driverless network expands to 10 routes",
    "url": "https://ir.aurora.tech/news-events/press-releases/detail/132/aurora-triples-driverless-network-to-10-routes-and-prepares-to-expand-across-u-s-sun-belt",
    "note": "Company announcement of driverless freight on ordinary Texas interstate routes, expanding across the Sun Belt."
   },
   {
    "name": "FreightWaves: McLane and Aurora launch autonomous hauls in Texas",
    "url": "https://www.freightwaves.com/news/aurora-mclane-autonomous-hauls-texas-volvo-oklahoma-city",
    "note": "Trade coverage of customers using driverless trucks on a Texas route and a Volvo route reaching Oklahoma City."
   },
   {
    "name": "Caltrans: Truck-only lanes",
    "url": "https://dot.ca.gov/programs/traffic-operations/legal-truck-access/truck-only-lanes/",
    "note": "The state's page on existing truck-only lanes, which are conventional freight lanes rather than autonomous corridors."
   }
  ],
  "priorArt": "Aurora's driverless freight on shared Texas interstates (2026); California's conventional truck-only lanes on I-5.",
  "feasibility": 3,
  "feasibilityWhy": "Driverless trucks already work on ordinary highways, so a dedicated lane is a refinement; no autonomous-only corridor proposal was found for I-5 or 99.",
  "lever": "Ask Caltrans or a freight council whether the existing I-5 truck lanes could pilot platooning data collection.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-066": {
  "realWorld": [
   {
    "name": "OECD: how are countries trying to accelerate infrastructure permitting?",
    "url": "https://www.oecd.org/en/publications/accelerating-infrastructure-permitting_956037bd-en/full-report/how-are-countries-trying-to-accelerate-infrastructure-permitting_6291982f.html",
    "note": "Review of single-window and deadline approaches across countries."
   },
   {
    "name": "Council on Global Competition and Innovation: the nuclear investment thesis",
    "url": "https://cgci.org/resources/the-nuclear-investment-thesis/",
    "note": "Explains how the ADVANCE Act and related law push the NRC toward faster licensing."
   }
  ],
  "priorArt": "Single-window permitting in several OECD countries, and the ADVANCE Act's licensing deadlines.",
  "feasibility": 3,
  "feasibilityWhy": "Fast lanes exist for some project types, but a general safety-critical fast lane would need a legal definition of risk reduction.",
  "lever": "Draft the three tests a project must pass to qualify as lowering catastrophic risk.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-067": {
  "realWorld": [
   {
    "name": "California AB 1815: factory-built housing building standards",
    "url": "https://leginfo.legislature.ca.gov/faces/billNavClient.xhtml?bill_id=202520260AB1815",
    "note": "The 2026 bill text requiring factory-built homes to follow state building standards with limited local overrides."
   },
   {
    "name": "Terner Center: catalyzing factory-built housing (2026)",
    "url": "https://ternercenter.berkeley.edu/wp-content/uploads/2026/11/TernerCenterCatalyzingFactory-BuiltHousing2026.pdf",
    "note": "Berkeley research on policies that could help factory housing scale."
   },
   {
    "name": "HousingWire: modular housing fails to scale, will policy reforms alter that?",
    "url": "https://www.housingwire.com/articles/road-act-modular-housing/",
    "note": "Trade coverage of why modular housing has struggled and a federal bill to study barriers."
   }
  ],
  "priorArt": "California's AB 1815 (2026); trade coverage says modular housing has so far failed to scale.",
  "feasibility": 3,
  "feasibilityWhy": "Policy is now moving in California, but past modular firms failed on demand consistency and financing.",
  "lever": "Compare the Terner Center's list of barriers with one factory's order backlog to see which blocks scale first.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-068": {
  "realWorld": [
   {
    "name": "City of Amsterdam: Jordaan loading windows decision",
    "url": "https://zoek.officielebekendmakingen.nl/gmb-2026-355120.pdf",
    "note": "Official notice setting delivery windows for goods loading on specific streets."
   },
   {
    "name": "Venstertijden Amsterdam: when may you load and unload?",
    "url": "https://www.datafirstlogistics.com/venstertijden/amsterdam",
    "note": "Explains Amsterdam's rules for delivery windows and weight limits in the centre."
   }
  ],
  "priorArt": "Amsterdam's delivery-window rules for the city centre (in force in 2026).",
  "feasibility": 4,
  "feasibilityWhy": "Cities regulate time windows, but night delivery and dynamic curb pricing are less common.",
  "lever": "Collect a week of curb occupancy data for one block and see if a night window would clear it.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-069": {
  "realWorld": [
   {
    "name": "Leitgrad: Boring Company's promise versus Switzerland's shelved tunnel",
    "url": "https://www.leitgrad.ch/boring-company-austin-san-antonio-cargo-sous-terrain/",
    "note": "Reports that Switzerland suspended its Cargo Sous Terrain freight tunnel in 2025 for lack of private financing."
   },
   {
    "name": "Cargo Sous Terrain project description (Japan MLIT document)",
    "url": "https://www.mlit.go.jp/road/ir/ir-council/autoflowroad_consortium/mks/consortium2/01-2.pdf",
    "note": "Technical overview of the Swiss freight-only underground transport system."
   },
   {
    "name": "The Boring Company: tunnels",
    "url": "https://boringcompany.com/tunnels",
    "note": "The company's list of tunnel projects, mostly people-moving systems."
   }
  ],
  "priorArt": "Switzerland's Cargo Sous Terrain freight tunnel concept, suspended in 2025.",
  "feasibility": 2,
  "feasibilityWhy": "The best-known underground freight project stalled on financing, so shallow urban freight tunnels remain unbuilt.",
  "lever": "Study the Swiss financing gap and ask whether a public-private split could be tested in a single port or airport tunnel.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-070": {
  "realWorld": [
   {
    "name": "California Governor's Office of Emergency Services: Hazard Mitigation Grant Program",
    "url": "https://www.caloes.ca.gov/office-of-the-director/operations/recovery-directorate/hazard-mitigation/hm-grant-opportunities/hma-hmgp/",
    "note": "State page explaining federal funds that can pay for voluntary property buyouts, usually 75 percent federal with a local match, after a disaster declaration."
   },
   {
    "name": "Georgetown Climate Center: Oakwood Beach buyout case study",
    "url": "https://www.georgetownclimate.org/files/MRT/GCC_20_Oakwood-4web.pdf",
    "note": "Describes the Staten Island neighbourhood where most homeowners joined a state buyout and the land became open space."
   },
   {
    "name": "Stanford Ocean Solutions: buyout programs policy brief",
    "url": "https://oceansolutions.stanford.edu/sites/g/files/sbiybj25061/files/media/file/buyout_programs_web.pdf",
    "note": "Policy brief on how buyout programs work and where California's tools fall short."
   }
  ],
  "priorArt": "Oakwood Beach, Staten Island's community-led state buyout after Hurricane Sandy, and FEMA hazard-mitigation buyouts.",
  "feasibility": 3,
  "feasibilityWhy": "Federal buyout money exists for fire and flood areas; funded rebuild standards in fire-interface zones would need a county or state program to pair with it.",
  "lever": "Check whether your county's hazard mitigation plan lists wildfire buyouts as an eligible project.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-071": {
  "realWorld": [
   {
    "name": "California State Water Board: Regulating direct potable reuse",
    "url": "https://www.waterboards.ca.gov/drinking_water/certlic/drinkingwater/direct_potable_reuse.html",
    "note": "Page on the state's rules, effective October 2024, for treated wastewater going straight into drinking supply."
   },
   {
    "name": "Los Angeles Department of Water and Power: recycled water",
    "url": "https://www.ladwp.com/who-we-are/water-system/recycled-water",
    "note": "City utility page on its purple-pipe network for irrigation and industry."
   }
  ],
  "priorArt": "California's direct potable reuse regulations (effective October 2024) and Los Angeles's long-running purple-pipe network.",
  "feasibility": 4,
  "feasibilityWhy": "Reuse rules and pipe networks already exist, but they are voluntary and not mandated; a mandate would be a policy step.",
  "lever": "Look up your local water district's recycled-water service rules for new buildings.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-072": {
  "realWorld": [
   {
    "name": "FEMA: Community Emergency Response Team (CERT)",
    "url": "https://www.fema.gov/emergency-managers/individuals-communities/preparedness-activities-webinars/community-emergency-response-team",
    "note": "The national volunteer training programme in basic disaster response."
   },
   {
    "name": "American College of Surgeons: more than 5 million trained to control bleeding",
    "url": "https://www.facs.org/media-center/press-releases/2025/more-than-5-million-people-are-now-empowered-to-control-bleeding/",
    "note": "Stop the Bleed has trained millions in a short life-saving skill, a close model for CPR-style training."
   }
  ],
  "priorArt": "FEMA's Community Emergency Response Team programme and Stop the Bleed.",
  "feasibility": 4,
  "feasibilityWhy": "National preparedness training exists; a universal baseline taught like CPR is not yet standard.",
  "lever": "Pitch a single-day module combining CERT and Stop the Bleed to one school district.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-073": {
  "realWorld": [
   {
    "name": "ASHRAE Standard 241-2023 fact sheet",
    "url": "https://www.ashrae.org/file%20library/about/government%20affairs/advocacy%20toolkit/virtual%20packet/standard-241-fact-sheet.pdf",
    "note": "The first standard for equivalent clean airflow to control infectious aerosols in buildings."
   },
   {
    "name": "Lancet COVID-19 Commission: 31 lessons for future pandemic resilience",
    "url": "https://healthybuildings.hsph.harvard.edu/wp-content/uploads/2024/09/LANCET-COVID19-Commission.31-Lessons-from-COVID-19_Safe-Work-Safe-School-Safe-Travel_01-20-2022-1.pdf",
    "note": "Recommends ventilation and filtration targets for schools and workplaces."
   },
   {
    "name": "Blueprint Biosecurity: Blueprint for Far-UVC",
    "url": "https://blueprintbiosecurity.org/wp-content/uploads/2026/03/Blueprint-for-Far-UVC-V1.0-9.22.25-1-4.pdf",
    "note": "Guide on where far-UVC helps as a supplement to ventilation and filtration."
   }
  ],
  "priorArt": "ASHRAE Standard 241-2023, the first infection-control ventilation standard.",
  "feasibility": 4,
  "feasibilityWhy": "A voluntary national standard exists; making it mandatory with UV-C and filtration is a code change.",
  "lever": "Check whether your state building code adopted Standard 241 and for which building types.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-074": {
  "realWorld": [
   {
    "name": "Congressional Research Service: the Strategic National Stockpile",
    "url": "https://www.congress.gov/crs-product/R47400",
    "note": "Explains how the stockpile rotates and extends shelf life of products."
   },
   {
    "name": "FDA: expiration dating extension",
    "url": "https://www.fda.gov/emergency-preparedness-and-response/mcm-legal-regulatory-and-policy-framework/expiration-dating-extension",
    "note": "The federal programme that tests and extends expiration dates for stockpiled medicine."
   },
   {
    "name": "BioMaP Consortium: vendor-managed inventory capabilities request",
    "url": "https://www.biomap-consortium.org/solicitation/rpp-26-12-vmi/",
    "note": "2026 call for storage, rotation and shelf-life testing of drug ingredients, an actual stockpile-rotation market."
   }
  ],
  "priorArt": "The Strategic National Stockpile's vendor-managed inventory and the Shelf Life Extension Program.",
  "feasibility": 4,
  "feasibilityWhy": "Rotation and shelf-life extension already exist for medicine; a real-time marketplace across supplies is partial.",
  "lever": "Ask an emergency manager which stockpile categories expire unused and whether a vendor could rotate them.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-075": {
  "realWorld": [
   {
    "name": "Baltimore Office of Sustainability: Community Resiliency Hub Program",
    "url": "https://www.baltimoresustainability.org/baltimore-resiliency-hub-program/",
    "note": "City programme turning neighbourhood buildings into hubs with backup power, cooling and supplies, some with solar and batteries."
   },
   {
    "name": "Clean Coalition: how Santa Barbara schools' solar microgrids set a model",
    "url": "https://clean-coalition.org/news/how-sbusds-solar-microgrids-surpassed-expectations-and-set-a-model-for-resilience/",
    "note": "Describes a school district with solar-plus-battery microgrids at several sites."
   },
   {
    "name": "Clean Coalition: community microgrids across the United States",
    "url": "https://clean-coalition.org/community-microgrids/microgrids-across-the-united-states/",
    "note": "A catalog of community microgrid projects including fire stations."
   },
   {
    "name": "Local Climate Actions Toolbox: creating solar microgrids for resilience, 2026 update",
    "url": "https://toolbox.localclimateactions.org/creating-solar-microgrids-for-clean-energy-and-resilience-2026-update/",
    "note": "Guide with examples of schools and public buildings running microgrids."
   }
  ],
  "priorArt": "Baltimore's Community Resiliency Hub Program and Santa Barbara schools' solar microgrids.",
  "feasibility": 4,
  "feasibilityWhy": "Cities and a school district have already built civic microgrids; doing it at every school and fire station is a funding and standards step.",
  "lever": "List the fire stations and schools in one county that already have solar and add which lack batteries.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-076": {
  "realWorld": [
   {
    "name": "Maricopa Association of Governments: Heat Relief Network",
    "url": "https://azmag.gov/Programs/Community-Initiatives/Heat-Relief-Network",
    "note": "A regional map of cooling and water sites during summer, which does not include automatic check-ins."
   },
   {
    "name": "APS: heat relief and emergency contacts",
    "url": "https://newsroom.aps.com/aps-announces-expanded-customer-support-programs-related-to-heat-relief-and-emergency-contacts/",
    "note": "Utility holds disconnections at high forecast temperatures and supports trusted-contact alerts."
   },
   {
    "name": "California Department of Insurance: extreme heat neighborhood protection concept",
    "url": "https://www.insurance.ca.gov/01-consumers/180-climate-change/upload/Draft-Extreme-Heat-Neighborhood-Protection-Concept-November-2-2022.pdf",
    "note": "A 2022 concept for insurance that pays when heat triggers are met, funding cooling help and utility credits."
   }
  ],
  "priorArt": "Maricopa County's Heat Relief Network and utility shutoff holds in Arizona, plus California's 2022 parametric heat-insurance concept.",
  "feasibility": 3,
  "feasibilityWhy": "Pieces exist (cooling sites, shutoff holds), but automatic credits and check-ins for vulnerable people were not found anywhere as one programme.",
  "lever": "Ask a utility whether trusted-contact alerts could trigger an automatic bill credit on forecast heat days.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-077": {
  "realWorld": [
   {
    "name": "Mental Health First Aid: five million strong",
    "url": "https://mentalhealthfirstaid.org/news/five-million-strong/",
    "note": "Reports five million people trained in the US in mental-health first aid."
   },
   {
    "name": "Mental Health First Aid: impact",
    "url": "https://mentalhealthfirstaid.org/about/our-impact/",
    "note": "The programme's own figures on people trained."
   }
  ],
  "priorArt": "Mental Health First Aid USA, now at about five million people trained.",
  "feasibility": 4,
  "feasibilityWhy": "The training exists at multi-million scale; making it universal like CPR is a policy gap.",
  "lever": "Ask a local school or employer to host the standard course and report completion numbers.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-078": {
  "realWorld": [
   {
    "name": "Alaska Permanent Fund Corporation: the fund",
    "url": "https://apfc.org/the-fund/",
    "note": "The state fund that invests oil revenue and pays residents an annual dividend."
   },
   {
    "name": "Columbia Center on Global Energy Policy: structuring a US sovereign wealth fund",
    "url": "https://www.energypolicy.columbia.edu/structuring-a-us-sovereign-wealth-fund/",
    "note": "Analysis of how a US fund could be designed, including strategic investment in energy and supply chains."
   },
   {
    "name": "Aspen Institute: could sovereign wealth funds improve households' financial security?",
    "url": "https://www.aspeninstitute.org/blog-posts/sovereign-wealth-funds-financial-security/",
    "note": "Overview of dividend-paying funds like Alaska's and how they could be applied nationally."
   }
  ],
  "priorArt": "Alaska Permanent Fund and Norway's oil fund; a US federal fund has been proposed but not created.",
  "feasibility": 3,
  "feasibilityWhy": "Resource-revenue funds exist and pay dividends; using surplus energy revenue specifically to fund moonshots has no direct example found.",
  "lever": "Model a 1 percent allocation of an energy royalty to a research fund using Alaska's published numbers.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-079": {
  "realWorld": [
   {
    "name": "IISD review: Canadian carbon pricing systems (2026)",
    "url": "https://www.pembina.org/sites/default/files/2026-03/2026-02_IISD_Canadian_Carbon_Pricing_Systems_Review_Report.pdf",
    "note": "Review of Canada's industrial carbon pricing, which is intensity-based and ongoing rather than auto-expiring."
   },
   {
    "name": "International Carbon Action Partnership: compare emissions trading systems",
    "url": "https://icapcarbonaction.com/en/compare/70",
    "note": "Tool for comparing how carbon-pricing systems are designed, including how rules tighten over time."
   },
   {
    "name": "Grainews: carbon price exemption for farm gas clears Commons",
    "url": "https://www.grainews.ca/daily/carbon-price-exemption-for-farm-gas-clears-commons/",
    "note": "Example of an exemption in Canadian law that does include an eight-year expiry."
   }
  ],
  "priorArt": "Alberta's TIER and British Columbia's output-based pricing, which tax by emissions intensity and tighten over time; sunsets appear only in some exemptions.",
  "feasibility": 3,
  "feasibilityWhy": "Intensity-based carbon pricing is standard; a built-in expiry on the tax itself was not found anywhere.",
  "lever": "Model one industry's tax path with an automatic expiry after emissions reach a target and share the result with a policy group.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-080": {
  "realWorld": [
   {
    "name": "Open Contracting for Infrastructure Data Standards",
    "url": "https://standard.open-contracting.org/infrastructure/latest/en/",
    "note": "Open standard for publishing tenders, contracts, amendments, costs and delivery data for public works."
   },
   {
    "name": "CoST Infrastructure Transparency Initiative: tools and standards",
    "url": "https://infrastructuretransparency.org/tools-and-standards/",
    "note": "International programme and data standard for public infrastructure transparency."
   },
   {
    "name": "Open Government Partnership: building transparent infrastructure (2026 guide)",
    "url": "https://www.opengovpartnership.org/wp-content/uploads/2026/08/Building-Transparent-Infrastructure-OGP-Resource-Guide-2026.pdf",
    "note": "Resource guide for governments publishing infrastructure data."
   },
   {
    "name": "Appalachian Regional Commission: sample bill of materials for Build America, Buy America",
    "url": "https://www.arc.gov/wp-content/uploads/2026/07/ARC-BABA-Bill-of-Materials-Sample.pdf",
    "note": "A real sample of a project bill of materials with suppliers and origin evidence."
   }
  ],
  "priorArt": "The Open Contracting Data Standard for infrastructure (OC4IDS) and CoST, both active internationally.",
  "feasibility": 5,
  "feasibilityWhy": "Open standards for public works data exist and are used; an open bill of materials with warranties and QA is a smaller add-on.",
  "lever": "Add warranty and QA fields to the Appalachian bill-of-materials sample and test it on a real project.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-081": {
  "realWorld": [
   {
    "name": "Colorado General Assembly: HB23-1011 consumer right to repair ag equipment",
    "url": "https://leg.colorado.gov/bills/HB23-1011",
    "note": "Colorado law requiring manufacturers to give owners and independent shops parts, tools, software and documentation for farm machinery."
   },
   {
    "name": "Colorado Revised Statutes 6-1-1503: manufacturer obligations",
    "url": "https://law.justia.com/codes/colorado/title-6/fair-trade-and-restraint-of-trade/article-1/part-15/section-6-1-1503/",
    "note": "Statute text including exemptions for industrial and construction equipment."
   },
   {
    "name": "Faegre Drinker: unlocking the right to repair, expanding compliance landscape (2026)",
    "url": "https://www.faegredrinker.com/en/insights/publications/2026/7/unlocking-the-right-to-repair-the-expanding-compliance-landscape",
    "note": "Law-firm survey of state right-to-repair laws and what manufacturers must provide."
   }
  ],
  "priorArt": "Colorado's farm-equipment right-to-repair law (2023) and other state laws.",
  "feasibility": 3,
  "feasibilityWhy": "Agricultural equipment is covered in some states; industrial, mining and road-building machinery is mostly exempt, and upgrade paths are not required anywhere found.",
  "lever": "Draft an amendment adding construction and mining equipment and upgrade documentation to a state bill.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-082": {
  "realWorld": [
   {
    "name": "XPRIZE Carbon Removal",
    "url": "https://www.xprize.org/competitions/carbonremoval",
    "note": "A $100 million prize with milestone awards for verified, scalable carbon removal, run 2021 to 2025."
   },
   {
    "name": "ImpactAlpha: XPRIZE awards $15 million to scale carbon removal",
    "url": "https://impactalpha.com/elon-musks-100-million-xprize-awards-15-million-to-scale-carbon-removal/",
    "note": "Coverage of the milestone awards and how the prize money was split."
   },
   {
    "name": "Renaissance Philanthropy: market shaping",
    "url": "https://www.renaissancephilanthropy.org/playbooks/market-shaping",
    "note": "Explains advance market commitments such as Frontier's carbon-removal purchase promise."
   },
   {
    "name": "NBER: selecting innovation funding mechanisms, a framework for policymakers",
    "url": "https://www.nber.org/system/files/chapters/c15439/revisions/c15439.rev0.pdf",
    "note": "Research comparing prizes, grants and purchase commitments."
   }
  ],
  "priorArt": "XPRIZE Carbon Removal (2021 to 2025) and Frontier's advance purchase commitment.",
  "feasibility": 4,
  "feasibilityWhy": "Milestone prizes already exist for carbon removal; storage and nuclear equivalents are less common.",
  "lever": "Draft a prize rule for long-duration storage with measurable cost-per-kWh milestones.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-083": {
  "realWorld": [
   {
    "name": "RE.bound programme report: a guide for the public sector (resilience bonds)",
    "url": "https://www.refocuspartners.com/wp-content/uploads/pdf/RE.bound-Program-Report-September-2017.pdf",
    "note": "2017 report proposing a bond priced with and without mitigation, returning premium savings to fund risk reduction."
   },
   {
    "name": "Quantified Ventures: DC Water environmental impact bond",
    "url": "https://www.quantifiedventures.com/dc-water",
    "note": "The first US bond tying investor returns to measured environmental outcomes."
   },
   {
    "name": "World Bank: catastrophe bond for Jamaica (2026)",
    "url": "https://www.worldbank.org/en/news/press-release/2026/05/18/world-bank-prices-catastrophe-bond-for-disaster-protection-for-jamaica",
    "note": "A conventional hurricane cat bond, showing how the standard product is priced."
   }
  ],
  "priorArt": "The 2017 Re.bound resilience-bond proposal and the DC Water environmental impact bond (repaid 2021).",
  "feasibility": 3,
  "feasibilityWhy": "The mechanism was designed and one outcome-linked bond was issued; mitigation-linked cat bonds have not become routine.",
  "lever": "Pitch a transit or water agency to price one cat-bond layer with and without a planned mitigation project.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-084": {
  "realWorld": [
   {
    "name": "Brookings: a detailed, affordable plan for transition insurance in the AI era",
    "url": "https://www.brookings.edu/articles/a-detailed-affordable-plan-for-transition-insurance-in-the-ai-era/",
    "note": "A 2026 proposal for wage insurance during job transitions."
   },
   {
    "name": "Congressional Research Service: artificial intelligence in the workforce",
    "url": "https://www.congress.gov/crs_external_products/IN/PDF/IN12715/IN12715.2.pdf",
    "note": "Federal summary of workforce funds that can pay for AI-era reskilling."
   },
   {
    "name": "Brookings: workforce policy for the age of AI",
    "url": "https://www.brookings.edu/articles/workforce-policy-for-the-age-of-ai/",
    "note": "Policy paper on how to support workers during AI-driven change."
   }
  ],
  "priorArt": "Federal WIOA training funds and the expired Trade Adjustment Assistance programme; a 2026 Brookings plan for AI-era transition insurance.",
  "feasibility": 3,
  "feasibilityWhy": "Training funds with some income support exist, but wage insurance for automation shocks is a proposal only.",
  "lever": "Prototype a stipend-while-training formula using the Brookings three-year schedule and cost it for one state.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-085": {
  "realWorld": [
   {
    "name": "OpenResearch: Unconditional Cash Study",
    "url": "https://www.openresearchlab.org/projects/unconditional-cash-study",
    "note": "A large 2024 study of $1,000 monthly payments to low-income people."
   },
   {
    "name": "OpenResearch: key findings on employment and income",
    "url": "https://www.openresearchlab.org/findings/key-findings-employment-and-income",
    "note": "Found a small drop in work hours and more time on education and job training."
   },
   {
    "name": "LegalClarity: universal basic income in the United States, history and status",
    "url": "https://legalclarity.org/universal-basic-income-in-the-united-states-history-and-status/",
    "note": "Overview of pilots such as Stockton and Alaska's dividend."
   }
  ],
  "priorArt": "Alaska's Permanent Fund Dividend and OpenResearch's 2024 cash study.",
  "feasibility": 2,
  "feasibilityWhy": "Cash pilots exist, but a dividend funded specifically by AI productivity in energy-rich regions has no direct example.",
  "lever": "Propose a pilot funded by a local energy-industry fee and measure outcomes against the OpenResearch study design.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-086": {
  "realWorld": [
   {
    "name": "Budget Game: citizen participatory-budgeting simulation",
    "url": "https://policy.socialsimulations.org/project/budget-game/",
    "note": "A game where citizen teams negotiate how to spend a shared public budget."
   },
   {
    "name": "Meaningful Games: Democracy 4",
    "url": "https://meaningfulgames.com/games/democracy-4",
    "note": "A commercial game where players set policies and see effects on voter groups and the budget."
   },
   {
    "name": "Econiverse: simulation games where the numbers are real",
    "url": "https://econiverse.org/games/simulation-games",
    "note": "Policy simulators that use real country data."
   },
   {
    "name": "Nayaneethi Policy Collective: policy simulation game",
    "url": "https://www.nayaneethi.com/work/policy-simulation-game/",
    "note": "A group-negotiation game showing that every policy has trade-offs."
   }
  ],
  "priorArt": "Democracy 4 and participatory-budgeting games such as Budget Game.",
  "feasibility": 4,
  "feasibilityWhy": "Policy sim games sell commercially and are used in civic workshops; crowd-testing real draft policies at mass scale is not done.",
  "lever": "Turn one real city budget decision into a Budget Game scenario and run it in a library workshop.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-087": {
  "realWorld": [
   {
    "name": "Streamr: data unions framework",
    "url": "https://streamr.network/case-studies/data-unions/",
    "note": "Describes user-owned collectives that sell consented data and share revenue automatically."
   },
   {
    "name": "Marketplace: California's governor wants to pay residents a data dividend (2019)",
    "url": "https://www.marketplace.org/story/2019/02/22/californias-governor-wants-to-pay-residents-data-dividend",
    "note": "Report on a 2019 proposal to share data profits with residents; no implementation was found."
   }
  ],
  "priorArt": "Streamr data unions and Newsom's 2019 data-dividend proposal.",
  "feasibility": 3,
  "feasibilityWhy": "Data unions exist but are small; user-owned AI agents that negotiate access are not mainstream.",
  "lever": "Prototype an agent that offers one consented data type to a buyer and measure the price paid.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-088": {
  "realWorld": [
   {
    "name": "UK National Digital Twin Programme",
    "url": "https://www.gov.uk/government/collections/the-national-digital-twin-programme-ndtp",
    "note": "Government programme on connecting infrastructure data; supports scenario testing but is not an economy model."
   },
   {
    "name": "GovTech Singapore: 5 things to know about Virtual Singapore",
    "url": "https://www.tech.gov.sg/technews/5-things-to-know-about-virtual-singapore/",
    "note": "Describes a national-scale 3D city model used for planning and simulations."
   }
  ],
  "priorArt": "Virtual Singapore and the UK National Digital Twin Programme.",
  "feasibility": 3,
  "feasibilityWhy": "A national infrastructure twin exists in Singapore and a data-sharing programme in the UK; a live US model of grids, water and transport has not been found.",
  "lever": "Pick one metropolitan area and list which agencies hold live grid, water and transport data that could be linked.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-089": {
  "realWorld": [
   {
    "name": "Jumpstart: parametric earthquake insurance",
    "url": "https://app.jumpstartinsurance.com/start/1",
    "note": "A company paying a fixed amount after an earthquake measured by public data, priced by location."
   },
   {
    "name": "InsTech: modelled hazard data for parametric triggers",
    "url": "https://www.instech.co/knowledge-centre/modelled-hazard-data-for-parametric-triggers-the-parametric-post-issue-52/",
    "note": "Industry explainer of how hazard models trigger instant payouts."
   },
   {
    "name": "Insurance Journal: automated weather insurance",
    "url": "https://www.insurancejournal.com/news/national/2023/07/11/729423.htm",
    "note": "2023 article on automated weather-triggered insurance."
   },
   {
    "name": "Lloyd's: instant claims for earthquake damage (case studies)",
    "url": "https://assets.lloyds.com/assets/pdf-lloydsparametric-case-studies-v3-part1/1/pdf-lloydsparametric-case-studies-v3-Part1.pdf",
    "note": "Case studies of parametric earthquake insurance."
   }
  ],
  "priorArt": "Parametric insurance products such as Jumpstart's earthquake cover and Raincoat's modelled-hazard policies.",
  "feasibility": 5,
  "feasibilityWhy": "Instant parametric micro-insurance is sold today; open public hazard maps feeding dynamic prices are not standard.",
  "lever": "Compare a Jumpstart quote with a state hazard map for the same address and note the pricing gap.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-090": {
  "realWorld": [
   {
    "name": "BudgetOverrun: the Flyvbjerg project database",
    "url": "https://budgetoverrun.com/studies/flyvbjerg-megaproject-database",
    "note": "Summary of a database of over 16,000 projects that found very few finish on budget and schedule."
   },
   {
    "name": "Journal of Benefit-Cost Analysis: forecast errors based on the Flyvbjerg database",
    "url": "https://www.cambridge.org/core/journals/journal-of-benefit-cost-analysis/article/forecast-errors-and-welfare-conclusions-based-on-the-flyvbjerg-database/CD5C908A759C39C9B2A3F7CA30FDD24E",
    "note": "Academic critique and use of the same database."
   },
   {
    "name": "Federal IT Dashboard: agency analysis",
    "url": "https://www.itdashboard.gov/agency-analysis",
    "note": "Public federal dashboard showing cost and schedule variance of IT projects."
   },
   {
    "name": "U.S. GAO: High Risk List",
    "url": "https://www.gao.gov/high-risk-list",
    "note": "Government watchdog's list of federal programs at risk of waste or failure."
   }
  ],
  "priorArt": "Bent Flyvbjerg's megaproject database (16,000+ projects), the Federal IT Dashboard and GAO's High Risk List.",
  "feasibility": 3,
  "feasibilityWhy": "Researchers hold the best megaproject data but it isn't published as a public scoreboard; government dashboards cover only parts.",
  "lever": "Compile ten past public megaprojects with public cost figures into an open table and invite corrections.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-091": {
  "realWorld": [
   {
    "name": "Los Angeles Times: new sea level rise bill proposes buyouts",
    "url": "https://www.latimes.com/environment/story/2026-12-07/el-nino-sea-level-rise-buyout-rentback-new-bill-california-legislature",
    "note": "Reports a bill to fund buyouts and rent-back for threatened coastal homes in California, a reintroduction after an earlier proposal was vetoed."
   },
   {
    "name": "Georgetown Climate Center: Oakwood Beach buyout case study",
    "url": "https://www.georgetownclimate.org/files/MRT/GCC_20_Oakwood-4web.pdf",
    "note": "Describes the Staten Island neighbourhood where most homeowners joined a state buyout and the land became open space."
   },
   {
    "name": "Stanford Ocean Solutions: buyout programs policy brief",
    "url": "https://oceansolutions.stanford.edu/sites/g/files/sbiybj25061/files/media/file/buyout_programs_web.pdf",
    "note": "Policy brief on how buyout programs work and where California's tools fall short."
   }
  ],
  "priorArt": "The Oakwood Beach buyout and California's buy-and-rent-back bill, vetoed in 2022 and reintroduced.",
  "feasibility": 3,
  "feasibilityWhy": "Compensation programs exist but are uneven; the compact idea adds guaranteed services and fairness rules that current programs lack.",
  "lever": "Draft the minimum services a compact would guarantee and compare it to the FEMA 75 percent cost-share rules.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-092": {
  "realWorld": [
   {
    "name": "Congressional Research Service: reclamation of coal mining operations",
    "url": "https://www.congress.gov/crs-product/R46610",
    "note": "Explains that coal mine operators must post bonds or equivalent security for reclamation."
   },
   {
    "name": "Texas Law Review: a cautionary tale out of West Virginia on financial assurance",
    "url": "https://texaslawreview.org/a-cautionary-tale-out-of-west-virginia-a-call-for-robust-federal-financial-assurance-requirements-for-hardrock-mining/",
    "note": "Argues that bonds for mine cleanup fell short and calls for stronger federal requirements."
   },
   {
    "name": "EPA: final action on CERCLA section 108(b) financial responsibility for hardrock mining",
    "url": "https://www.epa.gov/superfund/final-action-financial-responsibility-requirements-under-cercla-section-108b-classes",
    "note": "The agency's decision not to require new federal financial-assurance rules for those industries."
   }
  ],
  "priorArt": "Coal mine reclamation bonds required under the federal surface mining law (SMCRA).",
  "feasibility": 4,
  "feasibilityWhy": "Bonding for cleanup already exists in mining, but it often falls short; extending it to other polluters with health costs is not done.",
  "lever": "Review the mining bond shortfalls in the Texas Law Review article and sketch the same rule for one other industry.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-093": {
  "realWorld": [
   {
    "name": "U.S. GAO: Science and Tech Spotlight on solar geoengineering",
    "url": "https://www.gao.gov/assets/gao-26-108837.pdf",
    "note": "2026 federal overview of solar geoengineering technologies, risks and governance gaps."
   },
   {
    "name": "Geoengineering Monitor: stratospheric aerosol injection",
    "url": "https://www.geoengineeringmonitor.org/technologies/stratospheric-aerosol-injection",
    "note": "Advocacy tracker saying the SCoPEx balloon trial was cancelled in 2024 and that private launches continue without a treaty."
   },
   {
    "name": "The Atlantic: A private company wants to block the sun, responsibly",
    "url": "https://www.theatlantic.com/science/2026/04/stardust-solar-radiation-management/686664/",
    "note": "April 2026 profile of Stardust Solutions and its plans to build regulation before outdoor tests."
   }
  ],
  "priorArt": "No dedicated international treaty exists for stratospheric aerosols; SCoPEx's cancellation in 2024 and some US state bans are the nearest rules.",
  "feasibility": 2,
  "feasibilityWhy": "Law with a kill switch is still unwritten; the GAO and advocacy groups both point to the governance gap.",
  "lever": "Write a model state statute with automatic suspension triggers and send it to a state legislator working on weather modification.",
  "open": true,
  "researched": "2026-12-07"
 },
 "top-094": {
  "realWorld": [
   {
    "name": "CDC National Wastewater Surveillance System: about the data",
    "url": "https://www.cdc.gov/nwss/about-data.html",
    "note": "Explains how community-level wastewater data is protected, for example with population thresholds."
   },
   {
    "name": "NSF: encrypted data sharing for privacy in wastewater-based epidemiology",
    "url": "https://par.nsf.gov/biblio/10524732-encrypted-data-sharing-preserving-privacy-wastewater-based-epidemiology",
    "note": "Research showing encrypted computation can share sewage data safely."
   },
   {
    "name": "CDC NWSS code repository",
    "url": "https://github.com/CDCgov/NWSS",
    "note": "Public code the CDC and states use for wastewater surveillance data."
   }
  ],
  "priorArt": "CDC's National Wastewater Surveillance System, which aggregates community-level signals; encrypted sharing shown in research.",
  "feasibility": 4,
  "feasibilityWhy": "Aggregate health signals without identities already work through sewage data; stronger privacy tools are still research.",
  "lever": "Test differential-privacy noise on a public wastewater dataset to see how much accuracy is lost.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-095": {
  "realWorld": [
   {
    "name": "SIPRI: regulating transfers of AI algorithms, data and models",
    "url": "https://www.sipri.org/commentary/topical-backgrounder/2026/regulating-transfers-ai-algorithms-training-data-and-models-potential-and-limitations-export",
    "note": "2026 analysis of how export controls could cover AI used in military systems and their limits."
   },
   {
    "name": "Arms Control Association: autonomous weapons deliberations reach a turning point",
    "url": "https://www.armscontrol.org/act/2026-12/news/autonomous-weapons-deliberations-reach-turning-point",
    "note": "December 2026 report that most states back treaty talks but the US and Russia limited the mandate to consensus drafting in 2027 and 2028."
   },
   {
    "name": "Congressional Research Service: U.S. Policy on Lethal Autonomous Weapon Systems",
    "url": "https://www.congress.gov/crs-product/IF11150",
    "note": "Explains the Pentagon directive that requires appropriate human judgment over the use of force and senior review for autonomous weapons."
   }
  ],
  "priorArt": "The 2026 UN talks under the Convention on Certain Conventional Weapons on autonomous weapons, with SIPRI's export-control proposals.",
  "feasibility": 2,
  "feasibilityWhy": "Export controls could cover AI models, but verifiable audits of autonomy are unsolved and treaty talks only reached a drafting mandate.",
  "lever": "Send a short comment on the SIPRI proposals describing what an audit of an exported model would actually need to check.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-096": {
  "realWorld": [
   {
    "name": "Utah Office of Regulatory Relief",
    "url": "https://business.utah.gov/regulatory-relief/",
    "note": "Utah's state sandbox lets businesses test products under a temporary regulatory waiver."
   },
   {
    "name": "Senator Mike Lee: PIONEER Act",
    "url": "https://www.lee.senate.gov/news/press-releases/lee-introduces-pioneer-act-to-deregulate-innovation-nationwide/",
    "note": "Bill that would create a federal version of a regulatory sandbox with multi-year waivers."
   },
   {
    "name": "Journal of Special Jurisdictions: creating the first Honduran ZEDE",
    "url": "https://journalofspecialjurisdictions.com/index.php/jsj/article/download/27/14/108",
    "note": "Paper on Próspera, a charter-city zone with its own governance rules."
   },
   {
    "name": "Charter Cities Institute: Freedom Cities paper",
    "url": "https://chartercitiesinstitute.org/wp-content/uploads/2025/02/FreedomCity_Paper_V2.pdf",
    "note": "Proposal for US zones with relaxed rules for experimentation; a proposal, not enacted."
   }
  ],
  "priorArt": "Utah's Office of Regulatory Relief sandbox and Próspera in Honduras.",
  "feasibility": 4,
  "feasibilityWhy": "A working state sandbox and a charter city exist; whole towns designated for regulated experimentation remain proposals in the US.",
  "lever": "Ask a small town to pilot a narrow sandbox for one rule (for example a drone corridor) with a clear exit review.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-097": {
  "realWorld": [
   {
    "name": "Indian Nuclear Forum: industry concerns and policy recommendations 2026",
    "url": "https://indianuclearforum.in/documents/reports/inef-2026-industry-concerns-policy-recommendations.pdf",
    "note": "Industry paper that describes the US NRC's new Part 53 framework for advanced reactors, effective April 2026."
   },
   {
    "name": "Council on Global Competition and Innovation: the nuclear investment thesis",
    "url": "https://cgci.org/resources/the-nuclear-investment-thesis/",
    "note": "Explains how the ADVANCE Act and related law push the NRC toward faster licensing."
   },
   {
    "name": "California Air Resources Board: multi-agency roles and oversight for carbon capture",
    "url": "https://ww2.arb.ca.gov/resources/documents/multi-agency-roles-and-oversight",
    "note": "Describes how many agencies must approve carbon capture and removal projects in the state."
   },
   {
    "name": "OECD: how are countries trying to accelerate infrastructure permitting?",
    "url": "https://www.oecd.org/en/publications/accelerating-infrastructure-permitting_956037bd-en/full-report/how-are-countries-trying-to-accelerate-infrastructure-permitting_6291982f.html",
    "note": "Review of single-window and deadline approaches across countries."
   }
  ],
  "priorArt": "The ADVANCE Act and the NRC's Part 53 licensing rule (effective April 2026); California's planned single-window portal for carbon capture permits.",
  "feasibility": 4,
  "feasibilityWhy": "Faster nuclear licensing is already law and a one-stop permit portal for carbon removal is being built; time-boxed approvals across all agencies are still partial.",
  "lever": "Compare California's portal plan to the OECD's single-window lessons and list which agencies are missing.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-098": {
  "realWorld": [
   {
    "name": "Beijing Yizhuang: 'sandbox approval' pilot work plan for new productive forces (2026)",
    "url": "https://www.beijing.gov.cn/zhengce/zhengcefagui/202607/t20260702_4744271.html",
    "note": "Chinese-language government plan introducing controlled trial approvals with risk controls and exit review."
   }
  ],
  "priorArt": "Beijing's Yizhuang 'sandbox approval' system and Shenzhen Longgang's AI and robotics reform zone (both 2026), plus lights-out factories in China.",
  "feasibility": 3,
  "feasibilityWhy": "China is already building regulated zones for AI and robotics; none found are described as AI-governed or fully automated factory zones in the US.",
  "lever": "Draft the entry and exit rules of a US industrial sandbox using the Beijing plan as a template.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-099": {
  "realWorld": [
   {
    "name": "California Department of General Services: Buy Clean California Act EPD compliance guide (2026)",
    "url": "https://www.dgs.ca.gov/-/media/Divisions/PD/Engineering/EPP/Buy-Clean-California-Act/BCCA-EPD-compliance-guide_2026Final.pdf",
    "note": "State guide requiring product-specific environmental declarations and carbon limits for eligible public-works materials."
   },
   {
    "name": "California Public Contract Code section 3503",
    "url": "https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?lawCode=PCC&sectionNum=3503.",
    "note": "The law text behind Buy Clean California's carbon limits."
   },
   {
    "name": "One Click LCA: CALGreen guide to Title 24 regulations",
    "url": "https://oneclicklca.com/en/resources/articles/calgreen-a-comprehensive-guide-to-title-24-regulations",
    "note": "Explains whole-building life-cycle assessment requirements for large California buildings."
   }
  ],
  "priorArt": "Buy Clean California Act (2026 compliance guide) and CALGreen's life-cycle assessment rule.",
  "feasibility": 4,
  "feasibilityWhy": "Carbon-verified material rules exist for steel, glass and large buildings; a mandate for local preference is a different step.",
  "lever": "Check whether a local-sourcing credit could fit inside the Buy Clean EPD scoring rules.",
  "open": false,
  "researched": "2026-12-07"
 },
 "top-100": {
  "realWorld": [
   {
    "name": "Operação Serenata de Amor",
    "url": "https://serenata.ai/en/about/",
    "note": "Brazilian volunteer project that used software to audit legislators' reimbursements."
   },
   {
    "name": "CitizenAudits.ai: how it works",
    "url": "https://citizenaudits.ai/how-it-works",
    "note": "Tool that compares state spending data and lets citizens ask plain-language questions."
   },
   {
    "name": "Fiscal Digital",
    "url": "https://fiscaldigital.org/en-us/",
    "note": "AI agents flagging risks in municipal spending and procurement in Brazil."
   },
   {
    "name": "AuditIQ government budget scanner",
    "url": "https://iq-audit.com/budget-scanner",
    "note": "Scans local budgets for risk indicators."
   }
  ],
  "priorArt": "Operation Serenata de Amor in Brazil and newer AI-based tools such as CitizenAudits.ai and Fiscal Digital.",
  "feasibility": 5,
  "feasibilityWhy": "Several tools already let the public audit spending with AI; the gap is trusted, widely used ones tied to outcomes.",
  "lever": "Pick one tool and replicate an audit of a local budget line to test whether it finds anything real.",
  "open": false,
  "researched": "2026-12-07"
 }
};
