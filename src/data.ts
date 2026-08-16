import type {
  BoroughId,
  Category,
  CategoryId,
  ConstructionTracks,
  CrisisTemplate,
  DeptDef,
  DeptId,
  Issue,
  MidYearEventDef,
  ProgramDef,
  ProjectTemplate,
} from './types'

export const YEARS = [2020, 2021, 2022, 2023, 2024, 2025]

export const BASE_REVENUE: Record<number, number> = {
  2020: 93,
  2021: 99,
  2022: 101,
  2023: 107,
  2024: 112,
  2025: 118,
}

export const DEPARTMENTS: DeptDef[] = [
  {
    id: 'education',
    name: 'Education',
    short: 'DOE',
    description: 'Public schools: teachers, classrooms, programs for 1M+ students.',
    why: 'NYC spends more per student than most big districts, yet scores lag — a perpetual budget debate.',
    baseline: 34,
    min: 20,
    max: 42,
    realShare2025: 32,
    realContext: "Real NYC ~$38B to the DOE in FY2025 — the city's single largest expense, roughly a third of the budget.",
  },
  {
    id: 'police',
    name: 'Police',
    short: 'NYPD',
    description: 'Patrol, investigations, and public safety across 77 precincts.',
    why: "After 2020, NYPD's $6B+ budget became a lightning rod — debates about cuts, reallocation, and hiring.",
    baseline: 12.5,
    min: 7,
    max: 16,
    realShare2025: 5.5,
    realContext: 'Real FY2025 NYPD spending ~$6.5B, about 5.5% of the budget. Per-capita policing cost is a national debate.',
  },
  {
    id: 'health',
    name: 'Health + Hospitals',
    short: 'H+H',
    description: 'Public hospital system, clinics, and mental health services.',
    why: 'NYC Health + Hospitals is the largest public hospital system in the US — the safety net for 1M+ uninsured.',
    baseline: 15,
    min: 9,
    max: 19,
    realShare2025: 11,
    realContext: 'Real FY2025 H+H ~$13B. COVID tested it hard; occupancy and ER wait times remain pressure points.',
  },
  {
    id: 'housing',
    name: 'Housing',
    short: 'HPD',
    description: 'Affordable housing, tenant protections, homelessness response.',
    why: 'A fifth of the city lives in rent-stabilized units; the wait for public housing is measured in years.',
    baseline: 5.5,
    min: 3.5,
    max: 8,
    realShare2025: 2.5,
    realContext: 'Real FY2025 HPD ~$3B against a shelter census that topped 60,000 people in 2023.',
  },
  {
    id: 'transport',
    name: 'Transportation',
    short: 'DOT/MTA',
    description: 'Streets, buses, and the subway system.',
    why: 'The subway moves ~3M riders a day; the MTA is a state authority, but the city co-funds it.',
    baseline: 10,
    min: 6,
    max: 13,
    realShare2025: 1.5,
    realContext: 'Real DOT is ~$1.5B; the much bigger MTA capital needs are funded separately by state, city, and riders.',
  },
  {
    id: 'sanitation',
    name: 'Sanitation',
    short: 'DSNY',
    description: 'Trash pickup, street cleaning, and coastal resilience.',
    why: 'DSNY handles ~10,500 tons of refuse a day; coastal floods and rats make it the citys frontline climate agency.',
    baseline: 3,
    min: 1.5,
    max: 4,
    realShare2025: 2,
    realContext: 'Real FY2025 DSNY ~$2.3B. It also fronts climate resilience work as storms get worse.',
  },
]

export const ISSUES_BY_BOROUGH: Record<string, Issue[]> = {
  manhattan: [
    { id: 'mh-transit', label: 'Subway delays', dept: 'transport', severity: 52, description: 'Signal failures slow the 1/2/3 corridor through Midtown.' },
    { id: 'mh-hosp', label: 'Hospital strain', dept: 'health', severity: 58, description: 'Public hospital ERs overflow; bed waits climb.' },
    { id: 'mh-homeless', label: 'Homelessness pressure', dept: 'housing', severity: 64, description: 'Shelter demand outpaces housing and services.' },
  ],
  brooklyn: [
    { id: 'bk-flood', label: 'Flooding risk', dept: 'sanitation', severity: 55, description: 'Storm surges and sewage overflows hit low-lying blocks.' },
    { id: 'bk-schools', label: 'School overcrowding', dept: 'education', severity: 60, description: 'Classrooms overflow; trailers in playgrounds.' },
    { id: 'bk-transit', label: 'Subway delays', dept: 'transport', severity: 48, description: 'Crowded L and A/C lines break down at peak.' },
  ],
  queens: [
    { id: 'qn-flood', label: 'Flooding risk', dept: 'sanitation', severity: 62, description: 'Basement apartments flood during heavy rain.' },
    { id: 'qn-housing', label: 'Housing shortage', dept: 'housing', severity: 68, description: 'Fastest-growing borough, fewest new units.' },
    { id: 'qn-transit', label: 'Airport transit squeeze', dept: 'transport', severity: 45, description: 'JFK and LGA connections strain local lines.' },
  ],
  bronx: [
    { id: 'bx-schools', label: 'School overcrowding', dept: 'education', severity: 66, description: 'Among the most crowded classrooms in the city.' },
    { id: 'bx-housing', label: 'Housing shortage', dept: 'housing', severity: 70, description: 'Eviction rates and rent burden run highest here.' },
    { id: 'bx-hosp', label: 'Hospital strain', dept: 'health', severity: 61, description: 'Poorest health outcomes; hospitals under pressure.' },
  ],
  statenisland: [
    { id: 'si-flood', label: 'Coastal flood risk', dept: 'sanitation', severity: 67, description: 'Hurricane Sandy memories; shoreline erosion continues.' },
    { id: 'si-safety', label: 'Public safety', dept: 'police', severity: 50, description: 'Residents report uneven patrol coverage.' },
    { id: 'si-transit', label: 'Ferry and bus gaps', dept: 'transport', severity: 58, description: 'Limited transit options outside the ferry.' },
  ],
}

export const BOROUGH_IDS = Object.keys(ISSUES_BY_BOROUGH) as BoroughId[]

export const BOROUGH_APPROVAL_INIT: Record<BoroughId, number> = {
  manhattan: 58,
  brooklyn: 55,
  queens: 55,
  bronx: 48,
  statenisland: 52,
}

export const CATEGORIES: Category[] = [
  { id: 'schools', name: 'Schools', dept: 'education', blurb: 'New classrooms, modernization, and teacher capacity.' },
  { id: 'subways', name: 'Subways & Transit', dept: 'transport', blurb: 'Signal upgrades, station repairs, and reliability.' },
  { id: 'housing', name: 'Affordable Housing', dept: 'housing', blurb: 'New units, preservation, and tenant supports.' },
  { id: 'parks', name: 'Parks & Sanitation', dept: 'sanitation', blurb: 'Green space, flood resilience, and street cleaning.' },
  { id: 'hospitals', name: 'Hospitals & Health', dept: 'health', blurb: 'ER capacity, clinics, and public hospital upgrades.' },
  { id: 'publicSafety', name: 'Public Safety', dept: 'police', blurb: 'Precincts, community safety, and response.' },
]

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  {
    id: 'p-subway-eastbronx', category: 'subways', name: 'East Bronx subway extension', borough: 'bronx',
    description: 'Extend service into a transit desert in the eastern Bronx.', benefit: 'Transport service reaches a transit desert in the eastern Bronx.', dept: 'transport',
    baseCost: [3.6, 5.4], baseBuildTurns: [3, 4], controls: ['scale', 'phase', 'pause', 'fastTrack'],
    issueBoost: 'bx-housing', subwayMetrics: { ridership: 180, reliabilityTarget: 96, stations: 6 },
  },
  {
    id: 'p-subway-signals', category: 'subways', name: 'CBTC signal modernization', borough: 'manhattan',
    description: 'Communications-based train control on the busiest corridor.', benefit: 'Commute times drop on the busiest subway corridor.', dept: 'transport',
    baseCost: [2.0, 3.0], baseBuildTurns: [3, 4], controls: ['scale', 'pause', 'fastTrack'],
    issueBoost: 'mh-transit', subwayMetrics: { ridership: 900, reliabilityTarget: 99, stations: 40 },
  },
  {
    id: 'p-subway-stations', category: 'subways', name: 'Station accessibility program', borough: 'queens',
    description: 'Elevators and platform repairs across Queens stations.', benefit: 'Key Queens stations become wheelchair-accessible.', dept: 'transport',
    baseCost: [1.2, 2.0], baseBuildTurns: [2, 3], controls: ['scale', 'expand', 'pause'],
    issueBoost: 'qn-transit', subwayMetrics: { ridership: 300, reliabilityTarget: 98, stations: 22 },
  },
  {
    id: 'p-schools-modern', category: 'schools', name: 'School modernization', borough: 'queens',
    description: 'Rebuild crowded Queens campuses with new capacity.', benefit: 'Crowded Queens campuses get modern capacity.', dept: 'education',
    baseCost: [1.2, 1.8], baseBuildTurns: [2, 3], controls: ['scale', 'phase', 'pause', 'fastTrack'],
    issueBoost: 'bk-schools',
  },
  {
    id: 'p-schools-bronx', category: 'schools', name: 'Bronx classroom expansion', borough: 'bronx',
    description: 'New classrooms to end trailer usage in the Bronx.', benefit: 'Bronx classrooms expand so no kid learns in a trailer.', dept: 'education',
    baseCost: [1.0, 1.6], baseBuildTurns: [2, 3], controls: ['scale', 'expand', 'pause'],
    issueBoost: 'bx-schools',
  },
  {
    id: 'p-housing-dev', category: 'housing', name: 'Affordable housing development', borough: 'brooklyn',
    description: 'Build 5,000 income-targeted apartments across Brooklyn.', benefit: 'Thousands of income-targeted apartments open in Brooklyn.', dept: 'housing',
    baseCost: [2.0, 3.0], baseBuildTurns: [3, 4], controls: ['scale', 'phase', 'expand', 'pause'],
    issueBoost: 'qn-housing',
  },
  {
    id: 'p-housing-preserve', category: 'housing', name: 'Rent-stabilized preservation fund', borough: 'manhattan',
    description: 'Repairs and anti-harassment programs in stabilized stock.', benefit: 'Rent-stabilized tenants get repairs and protections.', dept: 'housing',
    baseCost: [0.8, 1.4], baseBuildTurns: [2, 3], controls: ['scale', 'expand', 'cut'],
    issueBoost: 'mh-homeless',
  },
  {
    id: 'p-flood-barrier', category: 'parks', name: 'Coastal flood barrier', borough: 'statenisland',
    description: 'Seawalls and drainage upgrades on exposed shorelines.', benefit: 'Shorelines harden against the next big storm.', dept: 'sanitation',
    baseCost: [1.6, 2.4], baseBuildTurns: [3, 4], controls: ['scale', 'phase', 'pause', 'fastTrack'],
    issueBoost: 'si-flood',
  },
  {
    id: 'p-flood-queens', category: 'parks', name: 'Queens drainage upgrades', borough: 'queens',
    description: 'Stormwater infrastructure for basement-flood neighborhoods.', benefit: 'Basement flooding drops after heavy rains.', dept: 'sanitation',
    baseCost: [1.0, 1.6], baseBuildTurns: [2, 3], controls: ['scale', 'expand', 'pause'],
    issueBoost: 'qn-flood',
  },
  {
    id: 'p-hospital-er', category: 'hospitals', name: 'Public hospital ER expansion', borough: 'bronx',
    description: 'Expand ER and urgent-care capacity at Bronx public hospitals.', benefit: 'ER waits shorten at Bronx public hospitals.', dept: 'health',
    baseCost: [2.4, 3.6], baseBuildTurns: [3, 4], controls: ['scale', 'phase', 'pause', 'fastTrack'],
    issueBoost: 'bx-hosp',
  },
  {
    id: 'p-hospital-clinics', category: 'hospitals', name: 'Community mental health clinics', borough: 'brooklyn',
    description: 'Neighborhood clinics to ease hospital pressure.', benefit: 'Neighborhood clinics take pressure off hospitals.', dept: 'health',
    baseCost: [0.8, 1.4], baseBuildTurns: [2, 3], controls: ['scale', 'expand', 'cut'],
    issueBoost: 'bk-schools',
  },
  {
    id: 'p-precinct', category: 'publicSafety', name: 'Community safety program', borough: 'manhattan',
    description: 'Pilot precinct with social workers riding with officers.', benefit: 'Social workers ride along; calls de-escalate safely.', dept: 'police',
    baseCost: [0.8, 1.4], baseBuildTurns: [2, 3], controls: ['scale', 'expand', 'cut'],
    issueBoost: 'si-safety',
  },
  {
    id: 'p-precinct-staten', category: 'publicSafety', name: 'Staten Island precinct expansion', borough: 'statenisland',
    description: 'More patrol coverage on the South Shore.', benefit: 'South Shore neighborhoods get more patrol coverage.', dept: 'police',
    baseCost: [0.6, 1.0], baseBuildTurns: [2, 2], controls: ['scale', 'pause', 'fastTrack'],
    issueBoost: 'si-safety',
  },
]

const track = (progress: number, overrunChance: number, qualityDelta: number): ConstructionTracks => ({
  underfunded: { progress, overrunChance, qualityDelta },
  normal: { progress: 1, overrunChance: 0, qualityDelta: 0 },
  wellFunded: { progress: 1.15, overrunChance: 0, qualityDelta: 15 },
})

export const CONSTRUCTION_TRACKS: Record<CategoryId, ConstructionTracks> = {
  schools: track(0.6, 0.2, -25),
  subways: track(0.55, 0.25, -30),
  housing: track(0.6, 0.2, -25),
  parks: track(0.7, 0.15, -20),
  hospitals: track(0.6, 0.2, -25),
  publicSafety: track(0.7, 0.15, -20),
}


export const CRISIS_TEMPLATES: CrisisTemplate[] = [
  {
    id: 'crisis-2020', year: 2020,
    title: 'COVID revenue collapse',
    blurb: (rng) => `Tax revenue plunges as the economy locks down. The gap is roughly $${rng.int(6, 8)}B and growing each month.`,
    realContext: 'In 2020 NYC tax revenue dropped sharply due to COVID — the city had to close a multi-billion-dollar hole.',
    choices: [
      {
        label: 'Deep budget cuts',
        description: 'Cut services hard across departments. Painful but honest.',
        effects: { approval: [-7, -4], deptSat: { education: [-5, -3], transport: [-4, -2], housing: [-5, -3], sanitation: [-4, -2] }, revenue: [-1.5, -0.5] },
      },
      {
        label: 'Borrow to bridge',
        description: 'Issue bonds to cover the gap. Keeps services running, grows debt.',
        effects: { debt: [12, 20], approval: [-3, -1] },
      },
      {
        label: 'Bet on federal stimulus',
        description: 'Hold the line and count on Washington money arriving.',
        effects: { revenue: [1, 2], approval: [-4, -2] },
      },
      {
        label: 'Targeted furloughs',
        description: 'Temporary, citywide pay freezes for non-essential staff.',
        effects: { revenue: [0.5, 1], approval: [-5, -3], deptSat: { education: [-3, -1], transport: [-3, -1] } },
      },
      {
        label: 'Raise the income surcharge',
        description: 'A progressive income surcharge to backfill the hole.',
        effects: { revenue: [2, 3], approval: [-5, -3] },
      },
    ],
  },
  {
    id: 'crisis-2021', year: 2021,
    title: 'Recovery and stimulus windfall',
    blurb: (rng) => `Federal stimulus plus reopening revenue give the city $${rng.int(4, 7)}B of breathing room — and a choice.`,
    realContext: 'In 2021 federal COVID stimulus and reopening fueled a faster-than-expected recovery.',
    choices: [
      {
        label: 'Reinvest in services',
        description: 'Restore cuts and add capacity where COVID hit hardest.',
        effects: { revenue: [-2, -1], approval: [3, 6], deptSat: { health: [4, 7], education: [3, 6], housing: [2, 5] } },
      },
      {
        label: 'Tax relief for families',
        description: 'Hand some of the windfall back to taxpayers.',
        effects: { revenue: [-3, -2], approval: [3, 6] },
      },
      {
        label: 'Pay down debt',
        description: 'Use the windfall to shrink what you owe.',
        effects: { debt: [-10, -5], approval: [-1, 0] },
      },
      {
        label: 'Seed a rainy-day fund',
        description: 'Bank it against the next downturn.',
        effects: { revenue: [-1, 0], debt: [-4, -2], approval: [-1, 1] },
      },
    ],
  },
  {
    id: 'crisis-2022', year: 2022,
    title: 'Inflation and union negotiations',
    blurb: (rng) => `Labor unions want raises to keep up with ${rng.int(7, 9)}% inflation. A strike would paralyze the city.`,
    realContext: 'In 2022, double-digit inflation drove the biggest contract fights in a decade.',
    choices: [
      {
        label: 'Meet their demands',
        description: 'Full raises now. Expensive, but keeps everyone working.',
        effects: { revenue: [-3, -2], debt: [5, 10], approval: [2, 5] },
      },
      {
        label: 'Hold the line',
        description: 'Refuse. Save money, sour morale, invite job actions.',
        effects: { approval: [-6, -4], deptSat: { transport: [-6, -4], education: [-5, -3], police: [-4, -2] } },
      },
      {
        label: 'Partial deal',
        description: 'Modest raises, deferred increases.',
        effects: { revenue: [-1.5, -0.5], approval: [-3, -1] },
      },
      {
        label: 'One-time bonuses',
        description: 'Bonuses instead of permanent raises.',
        effects: { revenue: [-2, -1], approval: [-2, 1], deptSat: { transport: [-2, -1], education: [-2, -1] } },
      },
    ],
  },
  {
    id: 'crisis-2023', year: 2023,
    title: 'Subway crime spike',
    blurb: (rng) => `A string of ${rng.int(8, 14)} high-profile incidents sends ridership and confidence down. The mayor is under pressure.`,
    realContext: 'In 2023 subway crime fears peaked, even as overall crime stayed below pre-pandemic levels.',
    choices: [
      {
        label: 'Fund transit safety',
        description: 'More outreach and patrols on the system.',
        effects: { revenue: [-1.5, -0.5], approval: [1, 3], deptSat: { transport: [2, 5] } },
      },
      {
        label: 'Add police patrols',
        description: 'Extra officers in stations. Works, at a civil-liberties cost.',
        effects: { revenue: [-2, -1], approval: [-3, -1], deptSat: { police: [3, 6] } },
      },
      {
        label: 'Community programs',
        description: 'Invest in the root causes instead.',
        effects: { revenue: [-2, -1], approval: [1, 4], deptSat: { housing: [2, 4], health: [1, 3] } },
      },
      {
        label: 'Surge mental-health response',
        description: 'Crisis teams on platforms to de-escalate.',
        effects: { revenue: [-1, -0.5], approval: [0, 3], deptSat: { health: [2, 4], transport: [1, 3] } },
      },
    ],
  },
  {
    id: 'crisis-2024', year: 2024,
    title: 'Extreme weather strikes',
    blurb: (rng) => `A named storm floods ${rng.int(1, 3)} subway lines and hundreds of basements. Climate bills are coming due.`,
    realContext: 'In 2024 severe storms repeatedly shut down subways and flooded homes across the boroughs.',
    choices: [
      {
        label: 'Fund resilience now',
        description: 'Real money for drains, seawalls, and backup power.',
        effects: { revenue: [-2, -1], approval: [2, 4], issueShift: [{ issueId: 'qn-flood', delta: [-18, -12] }, { issueId: 'bk-flood', delta: [-18, -12] }] },
      },
      {
        label: 'Emergency response only',
        description: 'Patch it up after the fact. Cheaper this year.',
        effects: { revenue: [-1, -0.5], approval: [-3, -1], issueShift: [{ issueId: 'qn-flood', delta: [3, 7] }, { issueId: 'si-flood', delta: [3, 7] }] },
      },
      {
        label: 'Skip it',
        description: 'Other priorities. Take the political hit.',
        effects: { approval: [-5, -3], issueShift: [{ issueId: 'qn-flood', delta: [8, 12] }, { issueId: 'bk-flood', delta: [8, 12] }] },
      },
      {
        label: 'Insurance-backed bonds',
        description: 'Borrow against future federal disaster aid.',
        effects: { debt: [8, 15], approval: [-2, 1], issueShift: [{ issueId: 'qn-flood', delta: [-8, -4] }, { issueId: 'bk-flood', delta: [-8, -4] }] },
      },
    ],
  },
  {
    id: 'crisis-2025', year: 2025,
    title: 'Rent spike and housing crisis',
    blurb: (rng) => `Median rents hit a record $${rng.int(3100, 3800)}; the shelter census tops ${rng.int(58, 64)}000.`,
    realContext: 'Through 2025 the rent crisis dominated the mayoral race — a million units are rent-stabilized.',
    choices: [
      {
        label: 'Expand rent stabilization',
        description: 'Extend protections to more units. Owners howl; tenants cheer.',
        effects: { revenue: [-1.5, -0.5], approval: [2, 5], deptSat: { housing: [2, 6] } },
      },
      {
        label: 'Build housing at scale',
        description: 'Zoning and subsidies to add units fast. Slow payoff, big impact.',
        effects: { revenue: [-2.5, -1.5], approval: [1, 3], issueShift: [{ issueId: 'bx-housing', delta: [-24, -16] }, { issueId: 'qn-housing', delta: [-24, -16] }] },
      },
      {
        label: 'Housing vouchers',
        description: 'Help people pay rent now, without adding supply.',
        effects: { revenue: [-2, -1], approval: [0, 2], deptSat: { housing: [2, 5] } },
      },
      {
        label: 'Property tax break for landlords',
        description: 'Cut taxes on landlords who hold rents flat.',
        effects: { revenue: [-2, -1], approval: [-1, 2], deptSat: { housing: [1, 3] } },
      },
    ],
  },
]

export const MID_YEAR_EVENTS: MidYearEventDef[] = [
  {
    id: 'my-scandal',
    title: 'City hall corruption probe',
    blurb: () => 'An aide is caught taking kickbacks. The press wants heads to roll.',
    realContext: 'NYC politics have a long history of corruption probes rocking administrations.',
    choices: [
      { label: 'Clean house fast', description: 'Fire the aide and launch an independent review.', effects: { approval: [1, 4], revenue: [-1, 0] } },
      { label: 'Ride it out', description: 'Say the probe will clear everyone.', effects: { approval: [-3, -1] } },
      { label: 'Reform procurement', description: 'Tighten rules citywide — slow but honest.', effects: { approval: [2, 5], revenue: [-1, -0.5] } },
    ],
  },
  {
    id: 'my-techboom',
    title: 'Tech sector boom',
    blurb: (rng) => `A $${rng.int(10, 20)}B unicorn cluster moves downtown, spiking commercial revenue.`,
    choices: [
      { label: 'Bank the windfall', description: 'Add it to reserves.', effects: { revenue: [2, 4] } },
      { label: 'Fund a workforce program', description: 'Train locals for the new jobs.', effects: { revenue: [-0.5, 0.5], approval: [1, 3], deptSat: { education: [2, 5] } } },
      { label: 'Cut a tax break', description: 'Lure more firms with a temporary discount.', effects: { revenue: [-1, 0.5], approval: [2, 4] } },
    ],
  },
  {
    id: 'my-heatwave',
    title: 'Heat wave emergency',
    blurb: () => 'A dangerous heat wave strains the power grid and public health.',
    choices: [
      { label: 'Open cooling centers', description: 'Citywide cooling centers and AC vouchers.', effects: { revenue: [-1, -0.5], approval: [1, 4], deptSat: { health: [2, 5] } } },
      { label: 'Do the minimum', description: 'Just public advisories.', effects: { approval: [-3, -1], deptSat: { health: [-3, -1] } } },
    ],
  },
  {
    id: 'my-farehike',
    title: 'MTA fare hike proposal',
    blurb: () => 'The state authority proposes a fare hike. Riders are furious.',
    choices: [
      { label: 'Oppose it', description: 'Block the hike, eat the subsidy cost.', effects: { revenue: [-0.8, -0.3], approval: [1, 4], deptSat: { transport: [2, 4] } } },
      { label: 'Let it pass', description: 'No city subsidy; riders pay more.', effects: { approval: [-3, -1] } },
      { label: 'Negotiate a discount', description: 'Means-tested discount for low-income riders.', effects: { revenue: [-0.6, -0.3], approval: [0, 2] } },
    ],
  },
  {
    id: 'my-teachers',
    title: 'Teacher shortage spike',
    blurb: () => 'A wave of retirements leaves classrooms short-staffed.',
    choices: [
      { label: 'Hiring bonuses', description: 'Bonus pay for hard-to-staff schools.', effects: { revenue: [-1, -0.5], deptSat: { education: [3, 6] }, approval: [0, 2] } },
      { label: 'Overload classes', description: 'Larger class sizes, no extra cost.', effects: { approval: [-3, -1], deptSat: { education: [-4, -2] } } },
      { label: 'Recruit retired teachers', description: 'Short-term contracts for retirees.', effects: { revenue: [-0.5, 0], deptSat: { education: [2, 5] } } },
    ],
  },
  {
    id: 'my-rats',
    title: 'Rat surge',
    blurb: () => 'A record rat census is all over the news.',
    choices: [
      { label: 'Bulk-waste crackdown', description: 'Containerization push in the worst zones.', effects: { revenue: [-1, -0.3], approval: [1, 3], deptSat: { sanitation: [3, 6] } } },
      { label: 'Ignore it', description: 'The rats will be here when we get to it.', effects: { approval: [-3, -1], deptSat: { sanitation: [-3, -1] } } },
    ],
  },
  {
    id: 'my-payroll',
    title: 'Payroll system snafu',
    blurb: () => 'An upgrade to the city payroll system under- or over-pays thousands of workers.',
    choices: [
      { label: 'Fix it fast', description: 'Emergency contractor to stabilize pay.', effects: { revenue: [-1, -0.5], approval: [0, 2] } },
      { label: 'Patch it slowly', description: 'In-house fixes, weeks of chaos.', effects: { approval: [-2, 0], deptSat: { education: [-2, 0], transport: [-2, 0] } } },
    ],
  },
  {
    id: 'my-ferry',
    title: 'City ferry pilot',
    blurb: () => 'Community groups push a new cross-borough ferry route.',
    choices: [
      { label: 'Fund the pilot', description: 'A two-year pilot serving waterfront neighborhoods.', effects: { revenue: [-0.8, -0.4], approval: [1, 4], deptSat: { transport: [2, 4] } } },
      { label: 'Decline', description: 'Buses already cover most of it.', effects: { approval: [-2, 0] } },
    ],
  },
]


export const LEVER_INFO = {
  property: {
    label: 'Property tax rate',
    range: [0.5, 1.5] as [number, number],
    step: 0.05,
    default: 1,
    why: "Property tax is NYC's biggest own-source revenue — about $33B a year, keyed off assessed values.",
    impact: 'Hits homeowners hardest. Staten Island feels it most; renters in Manhattan least.',
  },
  income: {
    label: 'Income tax surcharge',
    range: [0.5, 1.5] as [number, number],
    step: 0.05,
    default: 1,
    why: 'NYC levies its own income tax on top of state and federal — progressive, but a drag in bad years.',
    impact: 'Falls hardest on high earners in Manhattan; barely touches the Bronx.',
  },
  sales: {
    label: 'Sales tax',
    range: [0.5, 1.5] as [number, number],
    step: 0.05,
    default: 1,
    why: 'NYC sales tax is ~4.5% of the 8.875% combined rate — regressive: everyone pays it, rich and poor alike.',
    impact: 'Regressive — hits lower-income boroughs (Bronx, Queens, Brooklyn) hardest on approval.',
  },
  rentStabilization: {
    label: 'Rent stabilization policy',
    why: 'About 1M NYC apartments are rent-stabilized. Protects tenants, complicates new development.',
    impact: 'Tenants in the outer boroughs approve; Manhattan landlords and developers do not.',
  },
  congestionPricing: {
    label: 'Congestion pricing',
    why: 'Tolls for driving into Manhattan below 60th St. Raises ~$1.5B/yr for the MTA. In effect since 2025.',
    impact: 'Funds transit and cuts subway delays, but commuters from Staten Island and the Bronx are furious.',
  },
  cityEitc: {
    label: 'City EITC expansion',
    why: 'Expands NYC’s earned income tax credit for low-wage workers — money back to the working poor.',
    impact: 'Costs revenue, but the Bronx and Brooklyn approve — and homelessness pressure eases.',
  },
  vacancyTax: {
    label: 'Commercial vacancy tax',
    why: 'A tax on empty storefronts and office space — pushes landlords to lease or convert.',
    impact: 'Raises revenue and eases the housing shortage, but Manhattan business owners grumble.',
  },
}

export const REAL_NYC = {
  debt2025: 154,
  debtNote: 'Real NYC total outstanding debt is roughly $154B (FY2024) — bond service eats ~7% of the budget.',
  propertyNote: 'Real property tax collections ≈ $33B/yr, roughly 30% of all revenue.',
  sources: [
    { label: 'NYC OMB — Executive & Adopted Budgets', url: 'https://www.nyc.gov/site/omb/index.page' },
    { label: 'NYC Open Data — Expense Budget dataset', url: 'https://data.cityofnewyork.us/City-Government/Expense-Budget/dvk7-dfs2' },
    { label: 'NYC Council — Budget & Finance', url: 'https://council.nyc.gov/budget/' },
  ],
}

export const REAL_SPEND_BY_YEAR: Record<number, Record<DeptId, number>> = {
  2020: { education: 76.8, police: 16.8, health: 7.2, housing: 9.6, transport: 3.1, sanitation: 5.2 },
  2021: { education: 81.7, police: 16.8, health: 7.6, housing: 9.4, transport: 3.3, sanitation: 5.3 },
  2022: { education: 82.7, police: 15.7, health: 8.7, housing: 9.3, transport: 3.3, sanitation: 5.3 },
  2023: { education: 94.7, police: 16.3, health: 10.1, housing: 10.1, transport: 3.8, sanitation: 5.5 },
  2024: { education: 93.1, police: 16.6, health: 10.1, housing: 11.0, transport: 4.3, sanitation: 5.6 },
  2025: { education: 94.5, police: 17.4, health: 12.1, housing: 16.6, transport: 4.2, sanitation: 5.7 },
}

export const PROGRAM_TYPES: ProgramDef[] = [
  {
    id: 'schools', dept: 'education', name: 'Schools',
    unitCost: 0.6, operatingPerYear: 0.3,
    approvalDelta: -2, deptSatDelta: 3, issueSeverityDelta: -12,
    issueMatch: ['bk-schools', 'bx-schools'],
    blurb: 'New classrooms, modernization, and teacher capacity.',
  },
  {
    id: 'hospitals', dept: 'health', name: 'Hospitals & clinics',
    unitCost: 0.9, operatingPerYear: 0.45,
    approvalDelta: -2, deptSatDelta: 3, issueSeverityDelta: -12,
    issueMatch: ['mh-hosp', 'bx-hosp'],
    blurb: 'ER capacity, clinics, and public hospital upgrades.',
  },
  {
    id: 'transit', dept: 'transport', name: 'Transit & roads',
    unitCost: 0.8, operatingPerYear: 0.4,
    approvalDelta: 0, deptSatDelta: 3, issueSeverityDelta: -10,
    issueMatch: ['mh-transit', 'bk-transit', 'qn-transit', 'si-transit'],
    blurb: 'Reliability upgrades and connection fixes.',
  },
  {
    id: 'water', dept: 'sanitation', name: 'Water & flood systems',
    unitCost: 0.7, operatingPerYear: 0.35,
    approvalDelta: 1, deptSatDelta: 3, issueSeverityDelta: -14,
    issueMatch: ['bk-flood', 'qn-flood', 'si-flood'],
    blurb: 'Drainage, sewage, and shoreline resilience.',
  },
  {
    id: 'housing', dept: 'housing', name: 'Affordable housing',
    unitCost: 1.1, operatingPerYear: 0.55,
    approvalDelta: -2, deptSatDelta: 3, issueSeverityDelta: -10,
    issueMatch: ['mh-homeless', 'qn-housing', 'bx-housing'],
    blurb: 'New units, preservation, and tenant supports.',
  },
  {
    id: 'safety', dept: 'police', name: 'Public safety',
    unitCost: 0.5, operatingPerYear: 0.25,
    approvalDelta: 0, deptSatDelta: 3, issueSeverityDelta: -10,
    issueMatch: ['si-safety'],
    blurb: 'Community patrols and precinct capacity.',
  },
]
