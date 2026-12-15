import { LayerId } from './aiEconomyData';

export type MegaprojectStage =
  | 'Permitting & Site Prep'
  | 'Under Construction'
  | 'Energizing & Scaling'
  | 'Live & Expanding';

export type MegaprojectCategory = 'cluster' | 'power' | 'fab';

export interface AiMegaproject {
  id: string;
  name: string;
  location: string;
  gridOrRegulator: string;
  category: MegaprojectCategory;
  primaryLayer: LayerId;
  stage: MegaprojectStage;
  progressPct: number;
  powerScale: string;
  computeOrOutput: string;
  estimatedCapex: string;
  targetTimeline: string;
  leadOperatorIds: string[];
  leadOperatorLabels: string[];
  backerIds: string[];
  backerLabels: string[];
  bottleneck: string;
  summary: string;
  /** Keywords used to match live articles from DCD, Utility Dive, and CapStack wire */
  wireKeywords: string[];
  trackingLinks: { label: string; url: string }[];
}

export const AI_MEGAPROJECTS: AiMegaproject[] = [
  {
    id: 'stargate-abilene',
    name: 'Stargate Abilene Campus (Lancium Clean Campus)',
    location: 'Abilene, Texas',
    gridOrRegulator: 'ERCOT',
    category: 'cluster',
    primaryLayer: 'infrastructure',
    stage: 'Energizing & Scaling',
    progressPct: 62,
    powerScale: '1.2 GW planned (8 buildings)',
    computeOrOutput: '400k+ NVIDIA GB200/GB300 GPU target',
    estimatedCapex: '$50B+ site · $500B program ambition',
    targetTimeline: 'Phase 1 energized 2025–2026 · Full 1.2 GW 2026–2027P',
    leadOperatorIds: ['openai', 'oracle'],
    leadOperatorLabels: ['OpenAI', 'Oracle OCI', 'Crusoe'],
    backerIds: ['softbank', 'mgx', 'jpmorgan', 'blue-owl'],
    backerLabels: ['SoftBank', 'MGX', 'Blue Owl', 'JPMorgan'],
    bottleneck: 'Behind-the-meter natural gas bridging turbines & liquid cooling CDU delivery',
    summary:
      'Flagship US Stargate training campus built by Crusoe and operated on Oracle Cloud Infrastructure for OpenAI, pairing ERCOT grid interconnects with on-site gas turbines.',
    wireKeywords: ['stargate', 'abilene', 'crusoe', 'lancium', 'oracle', 'ercot'],
    trackingLinks: [
      { label: 'Epoch AI Clusters', url: 'https://epoch.ai/data/data-centers' },
      { label: 'Data Center Dynamics', url: 'https://www.datacenterdynamics.com/' },
    ],
  },
  {
    id: 'xai-colossus',
    name: 'xAI Colossus & Colossus 2 Supercluster',
    location: 'Memphis, Tennessee',
    gridOrRegulator: 'TVA · MLGW',
    category: 'cluster',
    primaryLayer: 'infrastructure',
    stage: 'Live & Expanding',
    progressPct: 74,
    powerScale: '300 MW live → 1+ GW expansion',
    computeOrOutput: '200,000+ NVIDIA Hopper/Blackwell GPUs',
    estimatedCapex: '$12B–$30B+ multi-phase GPU & substation build',
    targetTimeline: 'Phase 1 live 2024 · Substation & Colossus 2 ramp 2025–2027P',
    leadOperatorIds: ['xai', 'nvidia'],
    leadOperatorLabels: ['xAI', 'NVIDIA'],
    backerIds: ['sequoia', 'a16z', 'lightspeed', 'apollo'],
    backerLabels: ['Sequoia', 'a16z', 'Lightspeed', 'Apollo'],
    bottleneck: 'TVA permanent substation upgrades, Megapack grid buffering & Shelby County air permits',
    summary:
      'Fastest mega-cluster assembly in industry history—initially brought online in 122 days using mobile gas turbines before transitioning to permanent TVA substation feeds.',
    wireKeywords: ['colossus', 'memphis', 'xai', 'tva', 'grok'],
    trackingLinks: [
      { label: 'Epoch AI Clusters', url: 'https://epoch.ai/data/data-centers' },
      { label: 'Utility Dive', url: 'https://www.utilitydive.com/' },
    ],
  },
  {
    id: 'aws-project-rainier',
    name: 'AWS Project Rainier (Indiana AI Campus)',
    location: 'New Carlisle, Indiana',
    gridOrRegulator: 'PJM · Indiana Michigan Power',
    category: 'cluster',
    primaryLayer: 'infrastructure',
    stage: 'Energizing & Scaling',
    progressPct: 68,
    powerScale: '2.2 GW campus target (30 buildings)',
    computeOrOutput: '500,000+ AWS Trainium2 custom chips',
    estimatedCapex: '$11B+ announced Indiana buildout',
    targetTimeline: 'Initial halls active 2025–2026 · Multi-year ramp through 2028',
    leadOperatorIds: ['amazon', 'anthropic'],
    leadOperatorLabels: ['Amazon / AWS', 'Anthropic'],
    backerIds: ['blackrock-gip', 'jpmorgan'],
    backerLabels: ['Amazon Balance Sheet', 'BlackRock', 'JPMorgan'],
    bottleneck: 'PJM high-voltage transmission upgrades & closed-loop thermal water management',
    summary:
      'Purpose-built custom silicon supercluster constructed by AWS for Anthropic’s frontier Claude training runs—proving hyperscale non-NVIDIA training economics at gigawatt scale.',
    wireKeywords: ['rainier', 'new carlisle', 'trainium', 'indiana', 'anthropic', 'aws'],
    trackingLinks: [
      { label: 'Data Center Dynamics', url: 'https://www.datacenterdynamics.com/' },
      { label: 'AWS SEC EDGAR', url: 'https://www.sec.gov/edgar/browse/?CIK=0001018724' },
    ],
  },
  {
    id: 'meta-louisiana-hyperion',
    name: 'Meta Richland Parish AI Campus ("Hyperion")',
    location: 'Richland Parish, Louisiana',
    gridOrRegulator: 'MISO · Entergy Louisiana',
    category: 'cluster',
    primaryLayer: 'infrastructure',
    stage: 'Under Construction',
    progressPct: 44,
    powerScale: '2.0 GW+ campus (3 new gas plants)',
    computeOrOutput: '4M sq. ft. Llama frontier training complex',
    estimatedCapex: '$10B+ campus · $3.2B+ Entergy generation',
    targetTimeline: 'Groundbroken late 2024 · Phased energization 2026–2030',
    leadOperatorIds: ['meta'],
    leadOperatorLabels: ['Meta Platforms', 'Entergy'],
    backerIds: ['blue-owl', 'pimco', 'jpmorgan'],
    backerLabels: ['Meta CapEx', 'Blue Owl / Private Credit'],
    bottleneck: 'Louisiana Public Service Commission approval of 2.26 GW combined-cycle gas turbines',
    summary:
      'Meta’s largest datacenter campus to date, engineered around dedicated utility-scale combined-cycle gas generation paired with matching clean energy commitments.',
    wireKeywords: ['louisiana', 'richland', 'hyperion', 'entergy', 'meta', 'miso'],
    trackingLinks: [
      { label: 'Data Center Dynamics', url: 'https://www.datacenterdynamics.com/' },
      { label: 'Meta SEC EDGAR', url: 'https://www.sec.gov/edgar/browse/?CIK=0001326801' },
    ],
  },
  {
    id: 'crane-tmi-nuclear',
    name: 'Crane Clean Energy Center (Three Mile Island Unit 1)',
    location: 'Londonderry Township, Pennsylvania',
    gridOrRegulator: 'NRC · PJM Interconnection',
    category: 'power',
    primaryLayer: 'infrastructure',
    stage: 'Under Construction',
    progressPct: 51,
    powerScale: '835 MW carbon-free baseload nuclear',
    computeOrOutput: '20-year dedicated Microsoft AI cloud PPA',
    estimatedCapex: '$1.6B restart capex (Constellation)',
    targetTimeline: 'NRC review & turbine overhaul 2025–2027 · Target online 2027–2028',
    leadOperatorIds: ['constellation-vistra', 'microsoft'],
    leadOperatorLabels: ['Constellation Energy', 'Microsoft'],
    backerIds: ['blackrock-gip', 'kkr', 'jpmorgan'],
    backerLabels: ['Constellation CapEx', 'Microsoft 20-Yr PPA'],
    bottleneck: 'NRC relicensing milestones, main power transformer lead times & PJM queue priority',
    summary:
      'Landmark nuclear plant restart dedicated to supplying 24/7 carbon-free baseload power for Microsoft’s PJM datacenter footprint across Virginia, Pennsylvania, and Ohio.',
    wireKeywords: ['three mile island', 'crane clean energy', 'constellation', 'nuclear', 'pjm', 'nrc'],
    trackingLinks: [
      { label: 'Utility Dive', url: 'https://www.utilitydive.com/' },
      { label: 'Constellation SEC EDGAR', url: 'https://www.sec.gov/edgar/browse/?CIK=0001868275' },
    ],
  },
  {
    id: 'tsmc-arizona-fab21',
    name: 'TSMC Arizona Fab 21 (Phases 1–3)',
    location: 'Phoenix, Arizona',
    gridOrRegulator: 'US CHIPS Act · APS Grid',
    category: 'fab',
    primaryLayer: 'chip',
    stage: 'Live & Expanding',
    progressPct: 72,
    powerScale: 'High-voltage semiconductor fab complex',
    computeOrOutput: '4nm live → 3nm (Fab 2) → 2nm/A16 (Fab 3)',
    estimatedCapex: '$65B+ announced (plus $100B US expansion pledge)',
    targetTimeline: 'Fab 1 4nm volume live · Fab 2 3nm 2027–2028 · Fab 3 ~2030',
    leadOperatorIds: ['tsmc', 'nvidia', 'amd', 'apple'],
    leadOperatorLabels: ['TSMC', 'ASML Tools', 'NVIDIA / Apple / AMD Anchor Demand'],
    backerIds: ['jpmorgan', 'blackrock-gip'],
    backerLabels: ['TSMC Balance Sheet', '$6.6B US CHIPS Grant + $5B Loans'],
    bottleneck: 'Onshore CoWoS advanced packaging capacity & EUV lithography technician supply',
    summary:
      'Anchor of US domestic leading-edge AI silicon manufacturing, now producing NVIDIA Blackwell and Apple wafers in Arizona while constructing 3nm/2nm expansion fabs.',
    wireKeywords: ['tsmc', 'arizona', 'fab 21', 'cowos', 'chips act', '2nm', '3nm'],
    trackingLinks: [
      { label: 'Data Center Dynamics', url: 'https://www.datacenterdynamics.com/' },
      { label: 'Epoch AI Clusters', url: 'https://epoch.ai/data/data-centers' },
    ],
  },
  {
    id: 'microsoft-fairwater-wi',
    name: 'Microsoft Fairwater / Mount Pleasant AI Superfactory',
    location: 'Mount Pleasant, Wisconsin',
    gridOrRegulator: 'MISO · We Energies',
    category: 'cluster',
    primaryLayer: 'infrastructure',
    stage: 'Energizing & Scaling',
    progressPct: 66,
    powerScale: 'Multi-hundred MW → 1+ GW corridor',
    computeOrOutput: 'Dense liquid-cooled GB200/GB300 AI supercomputer',
    estimatedCapex: '$3.3B Phase 1 · $7B+ expanded Wisconsin buildout',
    targetTimeline: 'Phase 1 completing 2026 · Phase 2 expansion 2027P',
    leadOperatorIds: ['microsoft', 'openai'],
    leadOperatorLabels: ['Microsoft Azure', 'OpenAI'],
    backerIds: ['blackrock-gip', 'jpmorgan'],
    backerLabels: ['Microsoft CapEx', 'BlackRock AIP'],
    bottleneck: 'Zero-water-evaporation closed-loop liquid cooling & MISO transmission buildout',
    summary:
      'Microsoft’s next-generation AI superfactory built on the former Foxconn site in Racine County, designed specifically for dense NVL72 liquid-cooled rack architectures.',
    wireKeywords: ['mount pleasant', 'wisconsin', 'fairwater', 'microsoft', 'azure', 'liquid cooling'],
    trackingLinks: [
      { label: 'Data Center Dynamics', url: 'https://www.datacenterdynamics.com/' },
      { label: 'Microsoft SEC EDGAR', url: 'https://www.sec.gov/edgar/browse/?CIK=0000789019' },
    ],
  },
  {
    id: 'coreweave-ellendale-qts',
    name: 'CoreWeave & Blackstone Hyperscale Neocloud Footprint',
    location: 'Ellendale ND · Plano TX · New Jersey · UK',
    gridOrRegulator: 'MISO · ERCOT · PJM',
    category: 'cluster',
    primaryLayer: 'infrastructure',
    stage: 'Live & Expanding',
    progressPct: 70,
    powerScale: '1.3 GW+ contracted power pipeline',
    computeOrOutput: '250,000+ NVIDIA Hopper/Blackwell GPU fleet',
    estimatedCapex: '$15B+ GPU-backed debt & colocation leases',
    targetTimeline: 'Active scaling 2025–2027P across 32+ datacenters',
    leadOperatorIds: ['coreweave', 'nvidia', 'vertiv'],
    leadOperatorLabels: ['CoreWeave', 'Applied Digital', 'Digital Realty'],
    backerIds: ['blackstone', 'magnetar', 'coatue', 'jpmorgan', 'morgan-stanley'],
    backerLabels: ['Blackstone', 'Magnetar', 'Coatue', 'Morgan Stanley'],
    bottleneck: 'High-density power shelf delivery (Vertiv) & multi-year hyperscaler take-or-pay backlog',
    summary:
      'Archetype of private-credit financed neocloud buildouts, turning long-term Microsoft and OpenAI compute contracts into structured GPU-collateralized debt facilities.',
    wireKeywords: ['coreweave', 'ellendale', 'applied digital', 'blackstone', 'qts', 'neocloud'],
    trackingLinks: [
      { label: 'Data Center Dynamics', url: 'https://www.datacenterdynamics.com/' },
      { label: 'Vertiv SEC EDGAR', url: 'https://www.sec.gov/edgar/browse/?CIK=0001674101' },
    ],
  },
];
