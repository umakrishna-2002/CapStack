export type LayerId = 'chip' | 'infrastructure' | 'software' | 'application';

export type HorizonYear = '2023' | '2024' | '2025' | '2026E' | '2027P';

export type InvestorClass = 'PE' | 'Financial' | 'VC';

export type EntityType = 'company';

export interface LayerYearMetric {
  annualSpendB: number; // Estimated annual global spend in $ billions
  progressPct: number; // Estimated infrastructure/commercial maturity % (0-100)
  headline: string;
}

export interface EconomyLayer {
  id: LayerId;
  order: 1 | 2 | 3 | 4;
  shortName: string;
  name: string;
  subtitle: string;
  accentHex: string;
  softBgHex: string;
  borderHex: string;
  description: string;
  cumulativeSpend2023_2026: string;
  primaryCapitalSources: string;
  dominantBottleneck: string;
  unitEconomics: string;
  milestones: string[];
  yearly: Record<HorizonYear, LayerYearMetric>;
}

export interface EconomyEntity {
  id: string;
  name: string;
  type: EntityType;
  category: string;
  hqOrAffiliation: string;
  layers: LayerId[];
  layerRoles: Partial<Record<LayerId, string>>;
  estimatedScale: string;
  flagshipProducts: string[];
  backers: string[]; // Investor IDs
  summary: string;
  isCustom?: boolean;
}

export interface Investor {
  id: string;
  name: string;
  investorClass: InvestorClass;
  subType: string;
  hq: string;
  layers: LayerId[];
  estimatedAiCapital: string;
  instrument: string;
  thesis: string;
  headlineDeals: string[];
  portfolioIds: string[];
}

export interface WorkdayBlock {
  label: string;
  hours: number;
  kind: 'manual' | 'ai-assisted' | 'strategic';
}

export interface StackExecutionStep {
  layerId: LayerId;
  actor: string;
  action: string;
  detail: string;
}

export interface EnterpriseDeployment {
  company: string;
  industry: string;
  useCase: string;
  measuredOutcome: string;
}

export interface DepartmentWorkflow {
  id: string;
  name: string;
  shortName: string;
  adoptionRate: string;
  dailyTaskTitle: string;
  taskSummary: string;
  humanCheckpoint: string;
  primaryTools: string[];
  metrics: { label: string; value: string; context: string }[];
  stackExecution: StackExecutionStep[];
  workdayBefore: WorkdayBlock[];
  workdayAfter: WorkdayBlock[];
  deployments: EnterpriseDeployment[];
}

export const HORIZON_YEARS: HorizonYear[] = ['2023', '2024', '2025', '2026E', '2027P'];

export const LAYERS: EconomyLayer[] = [
  {
    id: 'chip',
    order: 1,
    shortName: 'Chip & Silicon',
    name: 'Layer 1 · Chip & Silicon',
    subtitle: 'GPUs, custom ASICs, HBM memory, EUV lithography & advanced packaging',
    accentHex: '#9F1239',
    softBgHex: '#FFF1F2',
    borderHex: '#FECDD3',
    description:
      'The physical foundation of the AI economy. Encompasses semiconductor lithography, leading-edge wafer fabrication (3nm/2nm), CoWoS advanced packaging, High Bandwidth Memory (HBM3e/HBM4), AI accelerators (GPUs/TPUs/Trainium), and high-speed optical interconnects.',
    cumulativeSpend2023_2026: '~$540B–$630B est. (2023–2026E)',
    primaryCapitalSources: 'Public balance sheets, Sovereign Fab Subsidies, PE Joint Ventures (Apollo/Brookfield), Deep-Tech VC',
    dominantBottleneck: 'CoWoS packaging capacity, HBM wafer allocation, EUV scanner lead times',
    unitEconomics: '65%–75% gross margins for leading GPU designers; $20B+ capex per leading-edge fab',
    milestones: [
      'Transition from Hopper (H100/H200) to rack-scale Blackwell & Rubin architectures',
      'Hyperscaler custom silicon (Google TPU v6/v7, AWS Trainium2/3, Meta MTIA) exceeds 25% of internal compute',
      'HBM3e and HBM4 supply chains operate near full global utilization',
    ],
    yearly: {
      '2023': { annualSpendB: 72, progressPct: 48, headline: 'H100 shortage sparks global GPU race' },
      '2024': { annualSpendB: 138, progressPct: 64, headline: 'CoWoS capacity doubles; custom ASICs scale' },
      '2025': { annualSpendB: 195, progressPct: 75, headline: 'Blackwell rack-scale ramp & HBM3e surge' },
      '2026E': { annualSpendB: 235, progressPct: 83, headline: '2nm GAA nodes, Rubin preview & inference ASICs' },
      '2027P': { annualSpendB: 268, progressPct: 89, headline: 'Co-packaged optics & specialized edge silicon' },
    },
  },
  {
    id: 'infrastructure',
    order: 2,
    shortName: 'Infrastructure & Datacenters',
    name: 'Layer 2 · Infrastructure & Datacenters',
    subtitle: 'Hyperscale clouds, GPU neoclouds, liquid cooling, power generation & fiber',
    accentHex: '#B45309',
    softBgHex: '#FFFBEB',
    borderHex: '#FDE68A',
    description:
      'The capital-intensive real-asset layer turning silicon into reliable compute clusters. Includes hyperscale cloud regions, GPU-specialized neoclouds, gigawatt-scale datacenter campuses, direct-to-chip liquid cooling, InfiniBand/Ethernet fabrics, and dedicated nuclear or gas power generation.',
    cumulativeSpend2023_2026: '~$1.1T+ est. AI-attributable infra (2023–2026E)',
    primaryCapitalSources: 'Hyperscaler CapEx, Mega-PE Infra Funds (Blackstone, Brookfield, KKR), Sovereign Wealth (MGX), Private Credit',
    dominantBottleneck: 'Utility grid interconnections (5–7 yr queues), transformers, liquid-cooling retrofits',
    unitEconomics: 'Heavy upfront capex ($30B–$50B per 1GW cluster); 10–15 year power & lease horizons',
    milestones: [
      '100,000+ GPU single-site training clusters enter production',
      'Multi-gigawatt nuclear & behind-the-meter power purchase agreements signed with utilities',
      'Direct-to-chip liquid cooling becomes standard for 100kW+ racks',
    ],
    yearly: {
      '2023': { annualSpendB: 145, progressPct: 30, headline: 'Initial AI cluster retrofits inside existing clouds' },
      '2024': { annualSpendB: 230, progressPct: 44, headline: 'Hyperscaler capex tops $200B; neoclouds raise billions' },
      '2025': { annualSpendB: 335, progressPct: 56, headline: 'Gigawatt campuses, Stargate & nuclear PPAs accelerate' },
      '2026E': { annualSpendB: 410, progressPct: 68, headline: 'Liquid-cooled megaclusters & sovereign AI clouds' },
      '2027P': { annualSpendB: 455, progressPct: 78, headline: 'Distributed inference edge & dedicated power grids online' },
    },
  },
  {
    id: 'software',
    order: 3,
    shortName: 'Software & Models',
    name: 'Layer 3 · Software, Models & Orchestration',
    subtitle: 'Foundation models, CUDA/compilers, data pipelines, evals & agent runtimes',
    accentHex: '#1D4ED8',
    softBgHex: '#EFF6FF',
    borderHex: '#BFDBFE',
    description:
      'The intelligence and developer control plane bridging raw compute to business workflows. Encompasses frontier proprietary and open-weight models, GPU software stacks (CUDA/ROCm/Triton), enterprise data lakes, vector retrieval, fine-tuning, observability, and agentic orchestration frameworks.',
    cumulativeSpend2023_2026: '~$225B–$290B est. (2023–2026E)',
    primaryCapitalSources: 'Late-Stage Venture Capital (Thrive, Sequoia, a16z, Lightspeed), Strategic Hyperscaler Equity, Crossover Growth Funds',
    dominantBottleneck: 'High-quality proprietary training data, inference cost per reasoning token, enterprise governance',
    unitEconomics: 'Rapidly falling inference token prices (-80% YoY) offset by rising test-time reasoning volume',
    milestones: [
      'Test-time compute & multi-step reasoning models expand reliability on complex tasks',
      'Open-weight models narrow the gap with closed frontier labs for enterprise self-hosting',
      'Standardized tool-use protocols (MCP, structured outputs) connect models to internal databases',
    ],
    yearly: {
      '2023': { annualSpendB: 28, progressPct: 35, headline: 'LLM APIs & RAG prototypes ignite developer wave' },
      '2024': { annualSpendB: 54, progressPct: 50, headline: 'Multimodal models, long context & open-weight surge' },
      '2025': { annualSpendB: 88, progressPct: 64, headline: 'Reasoning models, agent protocols & enterprise data hubs' },
      '2026E': { annualSpendB: 124, progressPct: 75, headline: 'Autonomous multi-agent orchestration & specialized SLMs' },
      '2027P': { annualSpendB: 162, progressPct: 84, headline: 'Self-improving enterprise memory & continuous verification' },
    },
  },
  {
    id: 'application',
    order: 4,
    shortName: 'Application & Agents',
    name: 'Layer 4 · Application & Enterprise AI',
    subtitle: 'Vertical SaaS, coding & finance copilots, autonomous agents & consumer AI',
    accentHex: '#166534',
    softBgHex: '#ECFDF5',
    borderHex: '#A7F3D0',
    description:
      'The value-capture surface where end-users and enterprises realize ROI. Includes AI-native vertical workflows (coding, legal, healthcare, customer operations), embedded copilots inside incumbent SaaS suites, autonomous physical systems, and mass-market consumer AI assistants.',
    cumulativeSpend2023_2026: '~$165B–$220B est. (2023–2026E)',
    primaryCapitalSources: 'Early & Growth VC (Benchmark, Accel, Index, Thrive), Software PE Rollups (Thoma Bravo, Vista), Enterprise IT Budgets',
    dominantBottleneck: 'Legacy ERP/CRM integration, change management, auditability & outcome-based pricing transition',
    unitEconomics: 'Shifting from per-seat SaaS licenses toward outcome-based & per-resolution pricing (60%–80% gross margin)',
    milestones: [
      'AI coding & customer resolution cross multi-billion dollar recurring revenue milestones',
      'Outcome-based enterprise agents replace static dashboards across finance, legal, and support',
      'Incumbent SaaS leaders embed native agents across CRM, ITSM, and productivity suites',
    ],
    yearly: {
      '2023': { annualSpendB: 14, progressPct: 14, headline: 'Consumer chatbots & pilot copilot experiments' },
      '2024': { annualSpendB: 32, progressPct: 24, headline: 'Coding, marketing & support agents prove measurable ROI' },
      '2025': { annualSpendB: 62, progressPct: 37, headline: 'Enterprise agent rollouts scale in Fortune 500 workflows' },
      '2026E': { annualSpendB: 108, progressPct: 52, headline: 'Vertical AI suites & outcome-priced autonomous workflows' },
      '2027P': { annualSpendB: 168, progressPct: 68, headline: 'Deep ERP/supply-chain autonomy & mass commercial payback' },
    },
  },
];

export const INITIAL_ENTITIES: EconomyEntity[] = [
  // === 4-LAYER FULL-STACK GIANTS ===
  {
    id: 'alphabet',
    name: 'Alphabet / Google',
    type: 'company',
    category: 'Full-Stack Hyperscaler',
    hqOrAffiliation: 'Mountain View, CA',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    layerRoles: {
      chip: 'Designs custom TPU v5p / Trillium / Ironwood AI accelerators (with Broadcom) & Axion CPUs.',
      infrastructure: 'Operates global Google Cloud AI Hypercomputer datacenters & subsea fiber backbone.',
      software: 'Builds Gemini frontier models, Vertex AI, JAX, DeepMind AlphaFold & Gemma open models.',
      application: 'Deploys AI Overviews in Search, Workspace Gemini, YouTube recommendations & Waymo autonomous fleet.',
    },
    estimatedScale: '$159.8B TTM Corp. CapEx · $402.8B FY Rev',
    flagshipProducts: ['Cloud TPU', 'Google Cloud AI', 'Gemini & Vertex AI', 'Search AI & Waymo'],
    backers: ['jpmorgan', 'goldman', 'blackrock-gip', 'sequoia'],
    summary: 'Only hyperscaler operating proprietary silicon, global cloud, frontier research lab (DeepMind), and billion-user applications at full vertical integration.',
  },
  {
    id: 'amazon',
    name: 'Amazon / AWS',
    type: 'company',
    category: 'Full-Stack Hyperscaler',
    hqOrAffiliation: 'Seattle, WA',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    layerRoles: {
      chip: 'Annapurna Labs designs Trainium2/3 training chips and Inferentia2 inference accelerators.',
      infrastructure: 'World’s largest cloud infrastructure footprint (AWS), Project Rainier clusters & nuclear power deals.',
      software: 'Operates Amazon Bedrock model marketplace, SageMaker, and Nova foundation models.',
      application: 'Runs Rufus shopping assistant, Alexa+, autonomous fulfillment robotics, and AWS Q developer agents.',
    },
    estimatedScale: '$215.2B TTM Corp. CapEx · $716.9B FY Rev',
    flagshipProducts: ['Trainium2/3', 'AWS EC2 UltraClusters', 'Amazon Bedrock', 'Rufus & Warehouse Robotics'],
    backers: ['jpmorgan', 'morgan-stanley', 'blackrock-gip', 'kleiner'],
    summary: 'Combines custom Annapurna silicon with dominant enterprise cloud distribution and massive internal retail/logistics AI deployment.',
  },
  {
    id: 'meta',
    name: 'Meta',
    type: 'company',
    category: 'Full-Stack Consumer & Open AI',
    hqOrAffiliation: 'Menlo Park, CA',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    layerRoles: {
      chip: 'Builds MTIA (Meta Training & Inference Accelerator) custom ASICs for ranking & inference.',
      infrastructure: 'Constructs multi-gigawatt GPU datacenters (600k+ H100-equivalents) & Open Compute hardware.',
      software: 'Maintains PyTorch ecosystem and releases Llama open-weight foundation models globally.',
      application: 'Monetizes AI directly via Advantage+ ad targeting, Reels ranking, Meta AI assistant, and Ray-Ban smart glasses.',
    },
    estimatedScale: '$104.4B TTM Corp. CapEx · $201.0B FY Rev',
    flagshipProducts: ['MTIA ASICs', 'Grand Teton Clusters', 'PyTorch & Llama', 'Advantage+ & Meta AI'],
    backers: ['accel', 'founders-fund', 'jpmorgan', 'morgan-stanley'],
    summary: 'Uses massive internal infrastructure and open-weight Llama models to drive immediate advertising ROI while commoditizing the model layer.',
  },
  {
    id: 'tesla',
    name: 'Tesla',
    type: 'company',
    category: 'Physical AI & Robotics',
    hqOrAffiliation: 'Austin, TX',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    layerRoles: {
      chip: 'Designs AI4/AI5 inference chips for vehicles and Dojo custom training silicon.',
      infrastructure: 'Operates Cortex 50,000+ GPU liquid-cooled training supercluster in Texas.',
      software: 'Develops end-to-end vision neural networks and real-world video simulation engines.',
      application: 'Delivers Full Self-Driving (FSD), Cybercab autonomy, and Optimus humanoid factory robots.',
    },
    estimatedScale: '$10B+/yr AI CapEx · 6M+ Connected Fleet',
    flagshipProducts: ['AI4 / Dojo Silicon', 'Cortex Supercluster', 'End-to-End Vision Stack', 'FSD & Optimus'],
    backers: ['jpmorgan', 'goldman', 'morgan-stanley'],
    summary: 'Vertically integrates vehicle silicon, dedicated training clusters, and real-world fleet video data to pursue embodied physical AI.',
  },

  // === 3-LAYER GIANTS ===
  {
    id: 'nvidia',
    name: 'NVIDIA',
    type: 'company',
    category: 'Compute Platform Architect',
    hqOrAffiliation: 'Santa Clara, CA',
    layers: ['chip', 'infrastructure', 'software'],
    layerRoles: {
      chip: 'Designs Blackwell, Hopper, and Rubin GPUs (~80%+ AI training share) plus Grace CPUs & NVLink switches.',
      infrastructure: 'Supplies full-rack GB200 NVL72 systems, Spectrum-X Ethernet, InfiniBand fabrics & DGX Cloud blueprints.',
      software: 'Controls CUDA parallel computing moat, TensorRT-LLM, NIM inference microservices, and Omniverse.',
    },
    estimatedScale: '$215.9B FY26 SEC Rev · CUDA & Blackwell Leader',
    flagshipProducts: ['Blackwell GB200', 'InfiniBand / Spectrum-X', 'CUDA & NIM'],
    backers: ['sequoia', 'blackrock-gip', 'nventures'],
    summary: 'The defining chokepoint of the AI boom—combining dominant silicon with full-rack networking and the industry-standard CUDA software ecosystem.',
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    type: 'company',
    category: 'Enterprise Cloud & Copilot Giant',
    hqOrAffiliation: 'Redmond, WA',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    layerRoles: {
      chip: 'Develops Maia 100/200 custom AI accelerators and Cobalt ARM server CPUs for Azure.',
      infrastructure: 'Invests $135B+ TTM corporate CapEx into global Azure AI datacenter buildouts and nuclear restarts (Three Mile Island PPA).',
      software: 'Operates Azure AI Foundry, Phi small language models, and holds strategic OpenAI commercial partnership.',
      application: 'Distributes Microsoft 365 Copilot, GitHub Copilot, and Dynamics 365 autonomous enterprise agents.',
    },
    estimatedScale: '$135.9B TTM Corp. CapEx · $331.8B FY Rev',
    flagshipProducts: ['Azure Maia', 'Azure AI Supercomputers', 'Azure AI Foundry', 'M365 & GitHub Copilot'],
    backers: ['blackrock-gip', 'jpmorgan', 'goldman', 'mgx'],
    summary: 'Anchors enterprise AI distribution by pairing massive Azure datacenter expansion with seat-level Copilot integration across Fortune 500 workflows.',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    type: 'company',
    category: 'Frontier AI Lab & Consumer Leader',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['infrastructure', 'software', 'application'],
    layerRoles: {
      infrastructure: 'Co-leads the multi-hundred-billion Stargate US datacenter JV with SoftBank, Oracle & MGX.',
      software: 'Develops GPT & o-series reasoning models, Realtime API, and developer agent SDKs.',
      application: 'Operates ChatGPT (400M+ weekly active users), ChatGPT Enterprise, Operator, Deep Research & Sora.',
    },
    estimatedScale: '$20B–$40B+ ARR Trajectory · Frontier Leader',
    flagshipProducts: ['Stargate JV Clusters', 'GPT / o-Series API', 'ChatGPT & Sora'],
    backers: ['thrive', 'softbank', 'khosla', 'sequoia', 'a16z', 'mgx', 'coatue', 'jpmorgan'],
    summary: 'Catalyzed the generative AI wave; now expanding downward into dedicated Stargate datacenter infrastructure while defending consumer and API leadership.',
  },
  {
    id: 'apple',
    name: 'Apple',
    type: 'company',
    category: 'Edge Silicon & Consumer Ecosystem',
    hqOrAffiliation: 'Cupertino, CA',
    layers: ['chip', 'software', 'application'],
    layerRoles: {
      chip: 'Designs unified-memory M-series and A-series SoCs with high-efficiency Neural Engines + Private Cloud Compute silicon.',
      software: 'Builds CoreML, MLX open framework, and on-device Foundation Models optimized for privacy.',
      application: 'Embeds Apple Intelligence across 2.2B+ active iPhone, iPad, and Mac devices.',
    },
    estimatedScale: '2.2B+ Edge AI Devices · Unified Memory Leader',
    flagshipProducts: ['Apple Silicon M4/A18', 'Private Cloud Compute & MLX', 'Apple Intelligence'],
    backers: ['goldman', 'jpmorgan', 'sequoia'],
    summary: 'Pioneers privacy-first hybrid edge inference using unified-memory Apple Silicon across the world’s largest premium device base.',
  },
  {
    id: 'xai',
    name: 'xAI',
    type: 'company',
    category: 'Frontier Lab & Mega-Cluster Builder',
    hqOrAffiliation: 'Palo Alto, CA / Memphis, TN',
    layers: ['infrastructure', 'software', 'application'],
    layerRoles: {
      infrastructure: 'Built Colossus in Memphis—scaling from 100k to 200k+ liquid-cooled NVIDIA GPUs in record time.',
      software: 'Trains Grok frontier reasoning models and enterprise API endpoints.',
      application: 'Integrates Grok assistant across X real-time social data, standalone apps, and Tesla vehicles.',
    },
    estimatedScale: '$12B+ Equity Raised · 200k+ GPU Colossus',
    flagshipProducts: ['Colossus Supercluster', 'Grok Frontier Models', 'Grok Consumer & X App'],
    backers: ['sequoia', 'a16z', 'lightspeed', 'apollo', 'mgx', 'morgan-stanley'],
    summary: 'Demonstrated unprecedented datacenter deployment speed with Colossus to rapidly close the frontier model gap.',
  },
  {
    id: 'oracle',
    name: 'Oracle',
    type: 'company',
    category: 'AI Cloud & Enterprise ERP',
    hqOrAffiliation: 'Austin, TX',
    layers: ['infrastructure', 'software', 'application'],
    layerRoles: {
      infrastructure: 'Operates OCI Superclusters with RDMA bare-metal networking; key Stargate infrastructure partner.',
      software: 'Embeds vector search directly into Oracle Autonomous Database 23ai.',
      application: 'Deploys AI agents across Fusion Cloud ERP, supply chain, and Cerner healthcare records.',
    },
    estimatedScale: '$94.5B TTM Corp. CapEx · $67.4B FY Rev',
    flagshipProducts: ['OCI Bare-Metal GPU Clusters', 'Oracle 23ai Vector DB', 'Fusion AI Agents'],
    backers: ['blue-owl', 'jpmorgan', 'goldman', 'softbank'],
    summary: 'Re-emerged as a premier hyperscale GPU landlord for OpenAI, xAI, and NVIDIA while embedding AI into mission-critical ERP software.',
  },

  // === LAYER 1 PURE-PLAY & CHIP + INFRA SPECIALISTS ===
  {
    id: 'tsmc',
    name: 'TSMC',
    type: 'company',
    category: 'Semiconductor Foundry',
    hqOrAffiliation: 'Hsinchu, Taiwan',
    layers: ['chip'],
    layerRoles: {
      chip: 'Manufactures 90%+ of the world’s leading-edge AI accelerators (NVIDIA, AMD, Apple, Google, Broadcom) and owns CoWoS advanced packaging.',
    },
    estimatedScale: '$38B–$42B/yr Fab CapEx · ~62% Foundry Share',
    flagshipProducts: ['N3 / N2 Process Nodes', 'CoWoS-L Packaging'],
    backers: ['gic-temasek', 'jpmorgan'],
    summary: 'The indispensable manufacturing bottleneck of global AI silicon, expanding leading-edge fabs across Taiwan, Arizona, Japan, and Germany.',
  },
  {
    id: 'asml',
    name: 'ASML',
    type: 'company',
    category: 'Lithography Monopoly',
    hqOrAffiliation: 'Veldhoven, Netherlands',
    layers: ['chip'],
    layerRoles: {
      chip: 'Sole global producer of Extreme Ultraviolet (EUV) and High-NA EUV lithography machines ($380M+ per system) needed for sub-5nm AI chips.',
    },
    estimatedScale: '100% EUV Monopoly · $30B+ Annual Rev',
    flagshipProducts: ['Twinscan NXE EUV', 'EXE:5000 High-NA EUV'],
    backers: ['gic-temasek', 'blackrock-gip'],
    summary: 'Holds one of the deepest technological monopolies in industrial history—every cutting-edge AI transistor is printed with ASML optics.',
  },
  {
    id: 'sk-hynix',
    name: 'SK Hynix',
    type: 'company',
    category: 'AI Memory Leader',
    hqOrAffiliation: 'Icheon, South Korea',
    layers: ['chip'],
    layerRoles: {
      chip: 'Dominant supplier of HBM3 and HBM3e stacked DRAM memory chips essential for feeding data to NVIDIA Blackwell & Hopper GPUs.',
    },
    estimatedScale: '~55%+ HBM Market Share · Sold Out Through 2026',
    flagshipProducts: ['12-Hi HBM3e', 'HBM4 Next-Gen Stacks'],
    backers: ['bain-credit', 'jpmorgan'],
    summary: 'Pioneered MR-MUF stacking to capture primary supplier status for high-bandwidth AI memory.',
  },
  {
    id: 'broadcom',
    name: 'Broadcom',
    type: 'company',
    category: 'Custom ASICs & AI Networking',
    hqOrAffiliation: 'Palo Alto, CA',
    layers: ['chip', 'infrastructure'],
    layerRoles: {
      chip: 'Co-designs custom XPU/ASIC accelerators for Google (TPU), Meta (MTIA), ByteDance, and OpenAI.',
      infrastructure: 'Supplies Tomahawk/Jericho Ethernet switching silicon & optical DSPs linking 100k+ GPU clusters.',
    },
    estimatedScale: '$106.5B FY26 SEC Rev · Custom XPU & Ethernet',
    flagshipProducts: ['Custom Hyperscaler XPUs', 'Tomahawk 5 Ethernet Switches'],
    backers: ['silver-lake', 'jpmorgan', 'goldman'],
    summary: 'The quiet kingmaker of custom hyperscaler silicon and open Ethernet AI cluster networking.',
  },
  {
    id: 'amd',
    name: 'AMD',
    type: 'company',
    category: 'Merchant GPUs & Server CPUs',
    hqOrAffiliation: 'Santa Clara, CA',
    layers: ['chip', 'software'],
    layerRoles: {
      chip: 'Builds Instinct MI300X/MI325X/MI350 AI GPUs with massive HBM capacity and EPYC datacenter CPUs.',
      software: 'Develops ROCm open-source GPU compute stack as an alternative to NVIDIA CUDA.',
    },
    estimatedScale: '$34.6B FY SEC Rev · Instinct GPU & EPYC Ramp',
    flagshipProducts: ['Instinct MI325X / MI350', 'EPYC Turin CPUs', 'ROCm Stack'],
    backers: ['silver-lake', 'mubadala-ref', 'blackrock-gip'],
    summary: 'NVIDIA’s primary merchant GPU challenger, winning major inference deployments at Meta, Microsoft, and Oracle.',
  },
  {
    id: 'arm',
    name: 'Arm Holdings',
    type: 'company',
    category: 'CPU Architecture Licensor',
    hqOrAffiliation: 'Cambridge, UK',
    layers: ['chip'],
    layerRoles: {
      chip: 'Licenses v9 CPU architectures powering NVIDIA Grace CPUs, AWS Graviton, Google Axion, Microsoft Cobalt, and billions of edge AI devices.',
    },
    estimatedScale: '99% Mobile · Rapidly Growing Cloud CPU Share',
    flagshipProducts: ['Arm Neoverse V3', 'Armv9 Ethos NPU IP'],
    backers: ['softbank', 'nventures'],
    summary: 'Majority-owned by SoftBank; collects royalties across both hyperscale AI host CPUs and power-constrained edge AI endpoints.',
  },
  {
    id: 'micron',
    name: 'Micron Technology',
    type: 'company',
    category: 'US HBM & AI Memory Manufacturer',
    hqOrAffiliation: 'Boise, ID',
    layers: ['chip'],
    layerRoles: {
      chip: 'Supplies power-efficient HBM3e stacked DRAM for NVIDIA Blackwell GPUs and high-capacity enterprise DDR5/SSD storage.',
    },
    estimatedScale: '$133.2B FY26 SEC Rev · $38.5B TTM CapEx',
    flagshipProducts: ['HBM3e 12-High', 'Data Center LPDDR5X & SSDs'],
    backers: ['blackrock-gip', 'jpmorgan', 'fidelity'],
    summary: 'America’s leading memory manufacturer scaling HBM3e production to relieve one of the tightest bottlenecks in AI accelerators.',
  },
  {
    id: 'marvell',
    name: 'Marvell Technology',
    type: 'company',
    category: 'Custom AI ASICs & Optical Interconnects',
    hqOrAffiliation: 'Wilmington, DE',
    layers: ['chip', 'infrastructure'],
    layerRoles: {
      chip: 'Co-designs custom cloud AI accelerators (including AWS Trainium & Microsoft Maia silicon partnerships).',
      infrastructure: 'Dominates 800G/1.6T PAM4 optical DSPs and electro-optics linking hyperscale GPU clusters.',
    },
    estimatedScale: '$2.5B–$4B+ Custom AI & Optical Run-Rate',
    flagshipProducts: ['Custom Cloud XPU ASICs', 'Nova 1.6T Optical DSPs'],
    backers: ['blackrock-gip', 'fidelity', 'jpmorgan'],
    summary: 'Key custom-silicon and optical-networking enabler allowing hyperscalers to scale massive AI clusters efficiently.',
  },
  {
    id: 'intel',
    name: 'Intel',
    type: 'company',
    category: 'Foundry, Server CPUs & Accelerators',
    hqOrAffiliation: 'Santa Clara, CA',
    layers: ['chip', 'infrastructure'],
    layerRoles: {
      chip: 'Builds Xeon host CPUs, Gaudi AI accelerators, and Intel 18A domestic foundry nodes backed by PE fab JVs.',
      infrastructure: 'Supplies enterprise server CPUs and US/EU sovereign wafer manufacturing capacity.',
    },
    estimatedScale: '$52.9B FY SEC Rev · $13.7B TTM CapEx · 18A',
    flagshipProducts: ['Intel 18A Foundry', 'Xeon 6 Host CPUs', 'Gaudi 3'],
    backers: ['apollo', 'brookfield', 'silver-lake', 'blackrock-gip'],
    summary: 'Undergoing a historic foundry turnaround financed with multi-billion Apollo and Brookfield joint ventures to rebuild Western leading-edge manufacturing.',
  },
  {
    id: 'cerebras-groq',
    name: 'Cerebras & Groq',
    type: 'company',
    category: 'Specialized Inference Silicon',
    hqOrAffiliation: 'Sunnyvale / Mountain View, CA',
    layers: ['chip', 'infrastructure'],
    layerRoles: {
      chip: 'Build radical non-GPU architectures: Cerebras Wafer-Scale Engines (WSE-3) and Groq deterministic LPU SRAM chips.',
      infrastructure: 'Operate ultra-low-latency hosted inference clouds serving 1,000+ tokens/sec for real-time agents.',
    },
    estimatedScale: '1,000+ tok/s Ultra-Fast Inference Clouds',
    flagshipProducts: ['Cerebras WSE-3', 'Groq LPU Inference Cloud'],
    backers: ['benchmark', 'coatue', 'blackrock-gip', 'mgx'],
    summary: 'Next-generation challenger silicon proving that SRAM-heavy and wafer-scale designs can shatter GPU latency limits for real-time agentic inference.',
  },

  // === LAYER 2 INFRASTRUCTURE, NEOCLOUDS & POWER ===
  {
    id: 'coreweave',
    name: 'CoreWeave',
    type: 'company',
    category: 'GPU Neocloud Specialist',
    hqOrAffiliation: 'Livingston, NJ',
    layers: ['infrastructure'],
    layerRoles: {
      infrastructure: 'Operates purpose-built bare-metal NVIDIA GPU datacenters across the US & Europe backed by multi-billion Microsoft & OpenAI compute contracts.',
    },
    estimatedScale: '$9.89B TTM Rev (Late ’26) · Public GPU Cloud',
    flagshipProducts: ['Kubernetes-Native GPU Clusters', 'NVIDIA GB200 Cloud'],
    backers: ['blackstone', 'magnetar', 'coatue', 'nventures', 'jpmorgan', 'morgan-stanley'],
    summary: 'Pioneered GPU-collateralized private credit financing to scale faster than traditional enterprise clouds for frontier training workloads.',
  },
  {
    id: 'equinix-dlr',
    name: 'Equinix & Digital Realty',
    type: 'company',
    category: 'Global Datacenter REITs',
    hqOrAffiliation: 'Redwood City / Austin',
    layers: ['infrastructure'],
    layerRoles: {
      infrastructure: 'Build and lease colocation facilities, hyperscale campuses, and high-density enterprise interconnection hubs globally.',
    },
    estimatedScale: '550+ Global Datacenters · $15B+ Joint Ventures',
    flagshipProducts: ['xScale Hyperscale Campuses', 'Liquid-Cooled Colocation'],
    backers: ['blackstone', 'gic-temasek', 'brookfield'],
    summary: 'Real estate and interconnection landlords supplying turnkey powered shells for hyperscalers and enterprise private AI deployments.',
  },
  {
    id: 'vertiv',
    name: 'Vertiv & Schneider',
    type: 'company',
    category: 'Thermal & Power Hardware',
    hqOrAffiliation: 'Westerville, OH / Paris',
    layers: ['infrastructure'],
    layerRoles: {
      infrastructure: 'Manufacture coolant distribution units (CDUs), chillers, switchgear, and UPS systems essential to cool 100kW+ liquid-cooled AI racks.',
    },
    estimatedScale: '$10.2B Vertiv FY Rev · Liquid Cooling Leader',
    flagshipProducts: ['CoolChip Liquid Cooling', 'High-Density Busways & UPS'],
    backers: ['kkr', 'blackrock-gip'],
    summary: 'Picks-and-shovels thermal and electrical backbone making Blackwell-density datacenter racks physically operable.',
  },
  {
    id: 'constellation-vistra',
    name: 'Constellation & Vistra',
    type: 'company',
    category: 'Baseload Nuclear & Grid Power',
    hqOrAffiliation: 'Baltimore / Irving, TX',
    layers: ['infrastructure'],
    layerRoles: {
      infrastructure: 'Supply 24/7 carbon-free nuclear and natural-gas baseload power directly to gigawatt-scale hyperscaler AI campuses.',
    },
    estimatedScale: '32GW+ Combined Nuclear & Dispatchable Fleet',
    flagshipProducts: ['20-Year Nuclear PPAs', 'Behind-the-Meter Grid Ties'],
    backers: ['brookfield', 'kkr', 'apollo'],
    summary: 'Power availability has become the ultimate constraint in Layer 2, re-rating independent nuclear and dispatchable power generators.',
  },

  // === LAYER 3 SOFTWARE, FRONTIER MODELS & DATA ===
  {
    id: 'anthropic',
    name: 'Anthropic',
    type: 'company',
    category: 'Frontier AI Safety & Coding Lab',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['software', 'application'],
    layerRoles: {
      software: 'Trains Claude frontier model family, Model Context Protocol (MCP) standard, and Constitutional AI alignment methods.',
      application: 'Delivers Claude.ai Enterprise, Claude Code autonomous developer agent, and financial/legal workflow integrations.',
    },
    estimatedScale: '$81B ARR (Oct ’26) · $33.2B 9M ’26 GAAP',
    flagshipProducts: ['Claude Frontier Models', 'Model Context Protocol (MCP)', 'Claude Code'],
    backers: ['lightspeed', 'menlo', 'spark-vc', 'goldman', 'jpmorgan'],
    summary: 'Dominant favorite for enterprise software engineering and safety-critical agent workflows, deeply distributed through AWS Bedrock and Google Cloud.',
  },
  {
    id: 'databricks',
    name: 'Databricks',
    type: 'company',
    category: 'Data Intelligence & Model Platform',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['infrastructure', 'software'],
    layerRoles: {
      infrastructure: 'Runs serverless lakehouse compute and Mosaic AI GPU training/serving pipelines across clouds.',
      software: 'Provides Unity Catalog governance, Mosaic AI fine-tuning/RAG, and enterprise compound AI orchestration.',
    },
    estimatedScale: '$8.0B Run-Rate (Dec ’26) · $236B Valuation',
    flagshipProducts: ['Data Intelligence Platform', 'Mosaic AI', 'Unity Catalog'],
    backers: ['thrive', 'a16z', 'coatue', 'gic-temasek', 'nventures'],
    summary: 'Controls the unstructured proprietary enterprise data required to make generic foundation models actually useful in production.',
  },
  {
    id: 'snowflake',
    name: 'Snowflake',
    type: 'company',
    category: 'Enterprise AI Data Cloud',
    hqOrAffiliation: 'Bozeman, MT',
    layers: ['infrastructure', 'software'],
    layerRoles: {
      infrastructure: 'Hosts multi-cloud governed enterprise structured data warehouses.',
      software: 'Offers Snowflake Cortex AI for serverless LLM inference, SQL-native document extraction, and Arctic models.',
    },
    estimatedScale: '$3.8B+ Annual Rev · 10,000+ Enterprises',
    flagshipProducts: ['AI Data Cloud', 'Snowflake Cortex', 'Document AI'],
    backers: ['sequoia', 'iconiq-ref', 'coatue'],
    summary: 'Brings foundation models directly inside Fortune 2000 security perimeters so companies avoid moving sensitive tables.',
  },
  {
    id: 'mistral',
    name: 'Mistral AI',
    type: 'company',
    category: 'European Open & Frontier Lab',
    hqOrAffiliation: 'Paris, France',
    layers: ['software', 'application'],
    layerRoles: {
      software: 'Builds parameter-efficient open-weight and commercial models (Mistral Large, Codestral, Pixtral) for sovereign/on-prem deployment.',
      application: 'Offers Le Chat enterprise assistant and custom European industrial AI deployments.',
    },
    estimatedScale: '$400M–$1B ’26 ARR Track · Sovereign AI',
    flagshipProducts: ['Mistral Large & Codestral', 'La Plateforme', 'Le Chat'],
    backers: ['lightspeed', 'a16z', 'general-catalyst-ref', 'nventures'],
    summary: 'Europe’s flagship AI champion specializing in high-efficiency models deployable in sovereign and regulated private clouds.',
  },
  {
    id: 'scale-ai',
    name: 'Scale AI',
    type: 'company',
    category: 'AI Data Foundry & Evaluations',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['software', 'application'],
    layerRoles: {
      software: 'Supplies RLHF expert human reasoning data, synthetic data generation, and safety red-teaming benchmarks to frontier labs.',
      application: 'Deploys Donovan decision-intelligence platform for US defense and Fortune 500 enterprises.',
    },
    estimatedScale: '$1.2B+ Est. Rev · Enterprise & Defense AI',
    flagshipProducts: ['RLHF Expert Data Engine', 'SEAL Leaderboards', 'Donovan Defense AI'],
    backers: ['accel', 'founders-fund', 'index', 'coatue', 'nventures'],
    summary: 'Supplies the specialized human-expert post-training data that turns base models into PhD-level reasoners.',
  },
  {
    id: 'huggingface',
    name: 'Hugging Face',
    type: 'company',
    category: 'Open-Source AI Hub',
    hqOrAffiliation: 'New York / Paris',
    layers: ['software'],
    layerRoles: {
      software: 'Operates the GitHub of AI—hosting 1M+ open models, datasets, Transformers library, and inference endpoints.',
    },
    estimatedScale: '1M+ Models Hosted · 5M+ Developers',
    flagshipProducts: ['Model Hub', 'Transformers Library', 'Inference Endpoints'],
    backers: ['sequoia', 'coatue', 'nventures', 'lux-ref'],
    summary: 'The central collaborative nervous system of open-weight AI research and enterprise model distribution.',
  },

  // === LAYER 4 APPLICATION & VERTICAL AI LEADERS ===
  {
    id: 'palantir',
    name: 'Palantir',
    type: 'company',
    category: 'Enterprise Ontology & AI Ops',
    hqOrAffiliation: 'Denver, CO',
    layers: ['software', 'application'],
    layerRoles: {
      software: 'Builds the Foundry Ontology layer binding LLMs safely to real-time ERP, factory, and defense databases.',
      application: 'Deploys AIP (Artificial Intelligence Platform) bootcamps automating supply chains, insurance claims, and defense targeting.',
    },
    estimatedScale: '$4.48B FY25 / ~$7.3B TTM Rev · Enterprise AIP',
    flagshipProducts: ['Palantir AIP', 'Foundry Ontology', 'Gotham'],
    backers: ['founders-fund', 'morgan-stanley'],
    summary: 'Bridges the gap between LLM chat demos and auditable, high-stakes operational decision execution.',
  },
  {
    id: 'salesforce',
    name: 'Salesforce',
    type: 'company',
    category: 'CRM & Enterprise Agents',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['application'],
    layerRoles: {
      application: 'Deploys Agentforce autonomous sales, service, and marketing agents directly atop customer CRM records.',
    },
    estimatedScale: '$41.5B FY SEC Rev · Agentforce Transition',
    flagshipProducts: ['Agentforce', 'Data Cloud', 'Einstein Copilot'],
    backers: ['jpmorgan', 'goldman'],
    summary: 'Leading incumbent SaaS test case for pivoting from per-seat licenses to consumption-priced autonomous enterprise agents.',
  },
  {
    id: 'servicenow',
    name: 'ServiceNow',
    type: 'company',
    category: 'IT & Workflow Automation',
    hqOrAffiliation: 'Santa Clara, CA',
    layers: ['application'],
    layerRoles: {
      application: 'Embeds Now Assist generative agents across IT service desks, HR workflows, security operations, and procurement.',
    },
    estimatedScale: '$11B+ Sub Rev · Fastest Growing Pro Plus AI Tier',
    flagshipProducts: ['Now Assist', 'AI Agent Orchestrator'],
    backers: ['jpmorgan', 'blackrock-gip'],
    summary: 'Monetizing enterprise AI through premium SKU uplifts that deflect internal IT, HR, and finance tickets automatically.',
  },
  {
    id: 'cursor',
    name: 'Cursor (Anysphere)',
    type: 'company',
    category: 'AI-Native Code Editor',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['application'],
    layerRoles: {
      application: 'AI-native IDE with multi-file composer agents and custom fast-apply tab models transforming daily software engineering.',
    },
    estimatedScale: '$4.0B+ ARR (Mid-’26) · 75% Enterprise',
    flagshipProducts: ['Cursor IDE', 'Tab Autocomplete Model', 'Composer Agent'],
    backers: ['thrive', 'a16z', 'benchmark', 'index'],
    summary: 'Became one of the fastest-growing SaaS products in history by turning developers into high-leverage reviewers of AI-written code.',
  },
  {
    id: 'harvey',
    name: 'Harvey',
    type: 'company',
    category: 'Vertical Legal AI',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['application'],
    layerRoles: {
      application: 'Domain-specific legal AI workspace used by AmLaw 100 firms & corporate counsel for contract redlining, diligence, and litigation research.',
    },
    estimatedScale: '$400M+ ARR (Late ’26) · 235+ Major Law Firms',
    flagshipProducts: ['Harvey Assistant', 'Vault Due Diligence', 'Workflows'],
    backers: ['sequoia', 'kleiner', 'coatue'],
    summary: 'Flagship blueprint for vertical AI: pairing frontier models with proprietary legal workflows, citation guarantees, and zero-retention security.',
  },
  {
    id: 'sierra',
    name: 'Sierra',
    type: 'company',
    category: 'Autonomous Customer Agents',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['application'],
    layerRoles: {
      application: 'Builds brand-aligned autonomous customer service agents priced purely on resolved customer outcomes (WeightWatchers, Sonos, ADT, SiriusXM).',
    },
    estimatedScale: '$400M ARR (Late ’26) · Outcome-Based Pricing',
    flagshipProducts: ['Sierra Agent OS', 'Voice & Chat Resolution'],
    backers: ['sequoia', 'benchmark', 'thrive'],
    summary: 'Proving that enterprises will pay handsomely for AI when software takes end-to-end accountability for resolved customer issues.',
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    type: 'company',
    category: 'AI Answer Engine',
    hqOrAffiliation: 'San Francisco, CA',
    layers: ['application'],
    layerRoles: {
      application: 'Real-time cited research and search engine combining live web retrieval with multi-model synthesis for consumers and enterprise knowledge workers.',
    },
    estimatedScale: '$1.0B ARR (Nov ’26) · Answer Engine',
    flagshipProducts: ['Perplexity Pro', 'Deep Research', 'Enterprise Pro'],
    backers: ['nventures', 'softbank', 'accel'],
    summary: 'Re-imagining web discovery as cited answer synthesis rather than ten blue links.',
  },
  {
    id: 'glean',
    name: 'Glean',
    type: 'company',
    category: 'Enterprise Work AI Search',
    hqOrAffiliation: 'Palo Alto, CA',
    layers: ['application'],
    layerRoles: {
      application: 'Connects to 100+ internal SaaS apps (Slack, Jira, Drive, Salesforce) with permission-aware search and custom internal AI agents.',
    },
    estimatedScale: '$380M+ ARR (’26) · Enterprise Work AI',
    flagshipProducts: ['Work AI Platform', 'Glean Agents', 'Permission-Aware RAG'],
    backers: ['kleiner', 'sequoia', 'lightspeed', 'coatue'],
    summary: 'Solves the enterprise knowledge fragmentation problem so employees can query internal institutional memory securely.',
  },
];

export const INVESTORS: Investor[] = [
  // === PRIVATE EQUITY & INFRASTRUCTURE FUNDS ===
  {
    id: 'blackstone',
    name: 'Blackstone',
    investorClass: 'PE',
    subType: 'Mega-Cap Private Equity & Real Assets',
    hq: 'New York, NY',
    layers: ['infrastructure'],
    estimatedAiCapital: '$70B+ Data Center Pipeline & Portfolio',
    instrument: 'Datacenter Buyouts, Land & Power Development, GPU-Backed Debt',
    thesis: 'Largest private datacenter owner globally—capturing long-duration hyperscaler leases without betting on which single LLM wins.',
    headlineDeals: ['QTS Data Centers ($10B buyout, scaled 7x)', 'AirTrunk Asia-Pacific ($16B acquisition)', 'CoreWeave $7.5B private debt lead'],
    portfolioIds: ['coreweave', 'equinix-dlr'],
  },
  {
    id: 'blackrock-gip',
    name: 'BlackRock & GIP (AIP)',
    investorClass: 'PE',
    subType: 'Infrastructure Equity & Institutional Asset Mgmt',
    hq: 'New York, NY',
    layers: ['chip', 'infrastructure', 'application'],
    estimatedAiCapital: '$30B Equity / Up to $100B w/ Leverage (AIP)',
    instrument: 'AI Infrastructure Partnership (w/ Microsoft, NVIDIA, MGX) & Public Core Holdings',
    thesis: 'Mobilizing institutional pension & sovereign capital to finance next-generation US/global datacenter and power infrastructure.',
    headlineDeals: ['AI Infrastructure Partnership ($30B–$100B target)', 'Global Infrastructure Partners ($12.5B acquisition)', 'Aligned & energy grid financing'],
    portfolioIds: ['microsoft', 'nvidia', 'alphabet', 'amazon', 'vertiv', 'servicenow'],
  },
  {
    id: 'brookfield',
    name: 'Brookfield Infrastructure',
    investorClass: 'PE',
    subType: 'Real Assets, Power & Semiconductor JVs',
    hq: 'Toronto, Canada',
    layers: ['chip', 'infrastructure'],
    estimatedAiCapital: '$45B+ Power, Fab & Datacenter Commitments',
    instrument: 'Semiconductor Fab Co-Investment, Renewable PPAs & Hyperscale Campuses',
    thesis: 'Pairs massive renewable/hydro power generation directly with datacenter real estate and semiconductor fab joint ventures.',
    headlineDeals: ['Intel Arizona Fab $15B JV co-investment', 'Microsoft 10.5GW global renewable power deal', 'Compass Datacenters & Data4 Europe'],
    portfolioIds: ['equinix-dlr', 'constellation-vistra'],
  },
  {
    id: 'kkr',
    name: 'KKR',
    investorClass: 'PE',
    subType: 'Global Infrastructure & Tech Buyout PE',
    hq: 'New York, NY',
    layers: ['infrastructure', 'application'],
    estimatedAiCapital: '$50B+ Power & Digital Infra Alliance',
    instrument: 'Control Buyouts of Datacenter Operators, Power Developers & Vertical Software',
    thesis: 'Solving the AI power wall through a $50B strategic partnership with Energy Capital Partners alongside global datacenter platforms.',
    headlineDeals: ['CyrusOne ($15B buyout w/ GIP)', 'ECP $50B AI Power & Datacenter Partnership', 'Global Technical Realty (Europe)'],
    portfolioIds: ['vertiv', 'constellation-vistra'],
  },
  {
    id: 'apollo',
    name: 'Apollo Global Management',
    investorClass: 'PE',
    subType: 'Alternative Credit & Hybrid Capital',
    hq: 'New York, NY',
    layers: ['chip', 'infrastructure'],
    estimatedAiCapital: '$35B+ Structured Fab & Cluster Credit',
    instrument: 'High-Grade Hybrid Equity, Fab Joint Ventures & Equipment Financing',
    thesis: 'Provides structured non-dilutive capital to semiconductor manufacturers and hyperscale GPU cluster builders.',
    headlineDeals: ['Intel Ireland Fab 34 ($11B 49% JV stake)', 'xAI / Valor compute infrastructure financing', 'Clean energy transition credit'],
    portfolioIds: ['xai', 'constellation-vistra'],
  },
  {
    id: 'silver-lake',
    name: 'Silver Lake',
    investorClass: 'PE',
    subType: 'Technology Private Equity',
    hq: 'Menlo Park, CA',
    layers: ['chip', 'infrastructure', 'software'],
    estimatedAiCapital: '$20B+ Tech Hardware, Silicon & Cloud Stakes',
    instrument: 'Control Stakes, Carve-Outs & Growth Buyouts',
    thesis: 'Backs foundational compute hardware, silicon carve-outs, and enterprise data infrastructure platforms.',
    headlineDeals: ['Altera (Intel programmable chip carve-out majority stake)', 'Vantage Data Centers ($9.2B equity round co-lead)', 'Dell / Broadcom legacy backing'],
    portfolioIds: ['broadcom', 'amd'],
  },
  {
    id: 'thoma-bravo',
    name: 'Thoma Bravo & Vista',
    investorClass: 'PE',
    subType: 'Enterprise Software Buyout PE',
    hq: 'Chicago / Austin',
    layers: ['software', 'application'],
    estimatedAiCapital: '$100B+ Enterprise SaaS Portfolio Retrofitting AI',
    instrument: 'Enterprise Software Buyouts & AI Feature Monetization',
    thesis: 'Acquiring mission-critical vertical software incumbents (cybersecurity, ERP, fintech) and embedding generative AI copilots to expand margins.',
    headlineDeals: ['Darktrace ($5.3B AI cybersecurity buyout)', 'Coupa, Proofpoint & Anaplan AI modernization', 'Enterprise vertical SaaS rollups'],
    portfolioIds: ['salesforce', 'servicenow'],
  },

  // === FINANCIAL INSTITUTIONS, SOVEREIGN & PRIVATE CREDIT ===
  {
    id: 'jpmorgan',
    name: 'JPMorgan Chase',
    investorClass: 'Financial',
    subType: 'Global Investment Bank & Corporate Lender',
    hq: 'New York, NY',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    estimatedAiCapital: '$100B+ Underwritten Debt, Credit Lines & Advisory',
    instrument: 'Revolving Credit Facilities, Investment-Grade Bonds, M&A Advisory & Project Finance',
    thesis: 'Finances every stratum via hyperscaler bond issuances, OpenAI’s $4B+ revolving credit line, and datacenter project debt—while deploying AI internally to 200k+ staff.',
    headlineDeals: ['OpenAI $4B revolving credit facility co-lead', 'Hyperscaler & semiconductor IG bond underwriting', 'CoreWeave IPO & credit syndication'],
    portfolioIds: ['openai', 'microsoft', 'alphabet', 'amazon', 'coreweave', 'anthropic', 'oracle'],
  },
  {
    id: 'goldman',
    name: 'Goldman Sachs',
    investorClass: 'Financial',
    subType: 'Investment Bank & Private Credit',
    hq: 'New York, NY',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    estimatedAiCapital: '$60B+ Advisory, Syndicated Debt & Alternatives',
    instrument: 'Structured Credit, Datacenter ABS, Late-Stage Equity Placement & M&A',
    thesis: 'Leading arranger of AI infrastructure securitizations, frontier lab credit lines, and enterprise AI M&A.',
    headlineDeals: ['OpenAI $4B credit line & capital markets advisory', 'Anthropic & CoreWeave institutional debt/equity placement', 'Datacenter asset-backed securities (ABS)'],
    portfolioIds: ['alphabet', 'microsoft', 'anthropic', 'oracle', 'apple', 'salesforce'],
  },
  {
    id: 'morgan-stanley',
    name: 'Morgan Stanley',
    investorClass: 'Financial',
    subType: 'Investment Bank & Tech Underwriter',
    hq: 'New York, NY',
    layers: ['infrastructure', 'software', 'application'],
    estimatedAiCapital: '$55B+ Tech Debt, IPOs & Compute Finance',
    instrument: 'Lead IPO Underwriting, Leveraged Finance & Datacenter Real Estate Debt',
    thesis: 'Premier tech capital markets bookrunner structuring multi-billion compute financings for neoclouds and frontier labs.',
    headlineDeals: ['CoreWeave lead IPO bookrunner', 'xAI capital raise & debt structuring', 'Amazon & Meta bond syndications'],
    portfolioIds: ['amazon', 'meta', 'coreweave', 'xai', 'tesla', 'palantir'],
  },
  {
    id: 'blue-owl',
    name: 'Blue Owl Capital',
    investorClass: 'Financial',
    subType: 'Direct Lending & Digital Infra Real Estate',
    hq: 'New York, NY',
    layers: ['infrastructure'],
    estimatedAiCapital: '$30B+ Triple-Net Hyperscale Campus Financing',
    instrument: 'Build-to-Suit Datacenter Real Estate & Direct Credit',
    thesis: 'Acquiring IPI Partners to dominate turnkey triple-net lease datacenter campuses for Oracle, OpenAI (Abilene Stargate site), and Meta.',
    headlineDeals: ['Abilene, TX Stargate / Crusoe $3.4B+ campus JV', 'IPI Partners $1B digital infra acquisition', 'Hyperscale build-to-suit leases'],
    portfolioIds: ['oracle', 'openai'],
  },
  {
    id: 'magnetar',
    name: 'Magnetar Capital',
    investorClass: 'Financial',
    subType: 'Structured Private Credit',
    hq: 'Evanston, IL',
    layers: ['infrastructure'],
    estimatedAiCapital: '$10B+ GPU-Collateralized Credit Facilities',
    instrument: 'Asset-Backed GPU Debt & Structured Equity',
    thesis: 'Pioneered using NVIDIA GPU fleets and long-term hyperscaler compute contracts as institutional debt collateral.',
    headlineDeals: ['CoreWeave early equity & $2.3B / $7.5B GPU-backed credit facilities', 'Specialized neocloud structured finance'],
    portfolioIds: ['coreweave'],
  },
  {
    id: 'mgx',
    name: 'MGX (Abu Dhabi)',
    investorClass: 'Financial',
    subType: 'Sovereign AI Investment Vehicle',
    hq: 'Abu Dhabi, UAE',
    layers: ['chip', 'infrastructure', 'software'],
    estimatedAiCapital: '$100B Target AUM Dedicated to AI',
    instrument: 'Sovereign Anchor Equity across Stargate, AIP & Frontier Labs',
    thesis: 'UAE’s dedicated AI investment powerhouse co-anchoring global compute infrastructure, custom silicon, and top frontier labs.',
    headlineDeals: ['Stargate $500B JV founding equity partner', 'BlackRock/Microsoft AIP founding partner', 'OpenAI $6.6B round & xAI co-investor'],
    portfolioIds: ['openai', 'microsoft', 'xai', 'cerebras-groq'],
  },
  {
    id: 'softbank',
    name: 'SoftBank Group',
    investorClass: 'Financial',
    subType: 'Strategic Tech Conglomerate & Vision Fund',
    hq: 'Tokyo, Japan',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    estimatedAiCapital: '$100B+ Committed Across Arm, Stargate & OpenAI',
    instrument: 'Controlling Silicon Ownership (Arm), Project Debt/Equity & Mega-Rounds',
    thesis: 'Betting its balance sheet on Artificial Superintelligence via Arm silicon control, Stargate financial leadership, and direct OpenAI ownership.',
    headlineDeals: ['~90% ownership of Arm Holdings', 'Stargate Project financial lead', 'Multi-billion direct OpenAI & Perplexity investments'],
    portfolioIds: ['arm', 'openai', 'oracle', 'perplexity'],
  },
  {
    id: 'gic-temasek',
    name: 'GIC & Temasek',
    investorClass: 'Financial',
    subType: 'Singapore Sovereign Wealth Funds',
    hq: 'Singapore',
    layers: ['chip', 'infrastructure', 'software'],
    estimatedAiCapital: '$25B+ Global Datacenters, Foundry & Data Platforms',
    instrument: 'Long-Duration Sovereign Equity & Co-Investments',
    thesis: 'Deploy patient multi-decade sovereign capital into APAC/global datacenter joint ventures and enterprise data software.',
    headlineDeals: ['Equinix xScale & Digital Realty multi-billion JVs', 'Databricks $10B growth round', 'TSMC & ASML core public positions'],
    portfolioIds: ['tsmc', 'asml', 'equinix-dlr', 'databricks'],
  },
  {
    id: 'fidelity',
    name: 'Fidelity Investments',
    investorClass: 'Financial',
    subType: 'Global Asset Manager & Crossover Investor',
    hq: 'Boston, MA',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    estimatedAiCapital: '$50B+ Public & Late-Stage Private AI Holdings',
    instrument: 'Public Institutional Equity & Late-Stage Private Crossover Rounds',
    thesis: 'Major institutional shareholder across semiconductor leaders and hyperscalers while selectively backing late-stage private AI infrastructure and data platforms.',
    headlineDeals: ['Core public holdings across NVIDIA, Micron, Marvell & Microsoft', 'Late-stage private growth stakes across AI data & enterprise platforms', 'Institutional AI market research'],
    portfolioIds: ['nvidia', 'micron', 'marvell', 'microsoft', 'alphabet', 'databricks', 'xai'],
  },

  // === VENTURE CAPITAL & GROWTH EQUITY ===
  {
    id: 'sequoia',
    name: 'Sequoia Capital',
    investorClass: 'VC',
    subType: 'Multi-Stage Venture Capital',
    hq: 'Menlo Park, CA',
    layers: ['chip', 'software', 'application'],
    estimatedAiCapital: '$15B+ Across Historical & Modern AI Stack',
    instrument: 'Seed through Late-Stage Venture Equity',
    thesis: 'Backed NVIDIA at seed and now anchors both frontier labs (OpenAI, xAI) and breakout vertical AI applications (Harvey, Sierra, Glean).',
    headlineDeals: ['NVIDIA (1993 seed)', 'OpenAI, xAI & Hugging Face', 'Harvey, Sierra & Glean lead rounds'],
    portfolioIds: ['nvidia', 'openai', 'xai', 'huggingface', 'harvey', 'sierra', 'glean', 'snowflake'],
  },
  {
    id: 'thrive',
    name: 'Thrive Capital',
    investorClass: 'VC',
    subType: 'Concentrated Growth Venture',
    hq: 'New York, NY',
    layers: ['software', 'application'],
    estimatedAiCapital: '$8B+ Concentrated Frontier & App Bets',
    instrument: 'Lead Growth Rounds & Tender Offers',
    thesis: 'High-conviction, massive-check concentration in category-defining AI winners across foundation labs, data infrastructure, and coding.',
    headlineDeals: ['OpenAI $6.6B round lead ($1.3B check)', 'Databricks $10B round co-lead', 'Cursor (Anysphere) & Sierra'],
    portfolioIds: ['openai', 'databricks', 'cursor', 'sierra'],
  },
  {
    id: 'a16z',
    name: 'Andreessen Horowitz (a16z)',
    investorClass: 'VC',
    subType: 'Full-Stack Venture Capital',
    hq: 'Menlo Park, CA',
    layers: ['infrastructure', 'software', 'application'],
    estimatedAiCapital: '$10B+ AI Infrastructure & Application Funds',
    instrument: 'Seed to Growth VC + Dedicated Internal GPU Cluster for Founders',
    thesis: 'Invests aggressively across open-source models, developer infrastructure, defense AI, and AI-native consumer/enterprise apps.',
    headlineDeals: ['Databricks, Mistral AI, OpenAI & xAI', 'Cursor (Anysphere) & Character.ai', 'Dedicated "Oxygen" GPU cluster for portfolio'],
    portfolioIds: ['openai', 'xai', 'databricks', 'mistral', 'cursor'],
  },
  {
    id: 'lightspeed',
    name: 'Lightspeed Venture Partners',
    investorClass: 'VC',
    subType: 'Global Multi-Stage VC',
    hq: 'Menlo Park, CA',
    layers: ['software', 'application'],
    estimatedAiCapital: '$6B+ Frontier Lab & Enterprise AI Equity',
    instrument: 'Early & Late-Stage Venture Equity',
    thesis: 'Co-leads premier frontier labs (Anthropic, Mistral, xAI) while scaling enterprise search and autonomous workflow applications.',
    headlineDeals: ['Anthropic $3.5B round lead ($61.5B val)', 'Mistral AI Series A/B lead', 'xAI & Glean growth rounds'],
    portfolioIds: ['anthropic', 'mistral', 'xai', 'glean'],
  },
  {
    id: 'benchmark',
    name: 'Benchmark',
    investorClass: 'VC',
    subType: 'Early-Stage Venture Partnership',
    hq: 'San Francisco, CA',
    layers: ['chip', 'application'],
    estimatedAiCapital: '$1.5B+ High-Ownership Early Stage',
    instrument: 'Series A Lead Equity',
    thesis: 'Small, concentrated partnership backing contrarian silicon (Cerebras) and high-velocity application winners (Sierra, Cursor).',
    headlineDeals: ['Cerebras Systems early lead', 'Sierra Series A/B', 'Cursor & LangChain'],
    portfolioIds: ['cerebras-groq', 'sierra', 'cursor'],
  },
  {
    id: 'khosla',
    name: 'Khosla Ventures',
    investorClass: 'VC',
    subType: 'Deep-Tech & Frontier Venture',
    hq: 'Menlo Park, CA',
    layers: ['chip', 'software', 'application'],
    estimatedAiCapital: '$3B+ Early Frontier, Silicon & Bio AI',
    instrument: 'Seed & Early-Stage High-Conviction Equity',
    thesis: 'First institutional VC in OpenAI (2019); specializes in high-risk technical breakthroughs across AI models, robotics, and energy.',
    headlineDeals: ['OpenAI first VC ($50M in 2019)', 'Replit & AI healthcare startups', 'Clean energy & fusion for AI power'],
    portfolioIds: ['openai'],
  },
  {
    id: 'founders-fund',
    name: 'Founders Fund',
    investorClass: 'VC',
    subType: 'Deep-Tech & Defense Venture',
    hq: 'San Francisco, CA',
    layers: ['software', 'application'],
    estimatedAiCapital: '$4B+ Defense, Data & Frontier AI',
    instrument: 'Multi-Stage Venture Equity',
    thesis: 'Backs sovereign-grade defense AI, mission-critical enterprise data platforms, and contrarian founder-led companies.',
    headlineDeals: ['Palantir founding investor', 'Scale AI & Anduril Industries', 'Cognition (Devin) AI coding'],
    portfolioIds: ['palantir', 'scale-ai', 'meta'],
  },
  {
    id: 'coatue',
    name: 'Coatue Management',
    investorClass: 'VC',
    subType: 'Crossover Growth Equity & Hedge Fund',
    hq: 'New York, NY',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    estimatedAiCapital: '$12B+ Public & Private AI Stack Crossover',
    instrument: 'Late-Stage Private Equity & Public Tech Equities',
    thesis: 'Invests seamlessly across public chip/cloud leaders and private breakouts across all four layers of the AI economy.',
    headlineDeals: ['CoreWeave & OpenAI growth stakes', 'Databricks, Scale AI & Hugging Face', 'Glean & Harvey'],
    portfolioIds: ['openai', 'coreweave', 'databricks', 'scale-ai', 'huggingface', 'cerebras-groq', 'harvey', 'glean'],
  },
  {
    id: 'menlo',
    name: 'Menlo Ventures',
    investorClass: 'VC',
    subType: 'Enterprise & Frontier VC',
    hq: 'Menlo Park, CA',
    layers: ['software', 'application'],
    estimatedAiCapital: '$2.5B+ Dedicated Anthology AI Ecosystem',
    instrument: 'Venture Equity & Strategic Anthropic Co-Fund',
    thesis: 'Early major backer of Anthropic; partnered directly with Anthropic on the $100M Anthology Fund for application-layer builders.',
    headlineDeals: ['Anthropic early & follow-on investor', 'Anthology Fund ($100M w/ Anthropic)', 'Pinecone vector database'],
    portfolioIds: ['anthropic'],
  },
  {
    id: 'nventures',
    name: 'NVentures (NVIDIA)',
    investorClass: 'VC',
    subType: 'Strategic Corporate Venture Capital',
    hq: 'Santa Clara, CA',
    layers: ['chip', 'infrastructure', 'software', 'application'],
    estimatedAiCapital: '$3B+ Strategic Ecosystem Investments',
    instrument: 'Strategic Minority Equity & Compute Partnerships',
    thesis: 'Seeds high-growth GPU consumers (neoclouds, frontier labs, autonomous robots, bio-AI) that expand demand for CUDA and NVIDIA systems.',
    headlineDeals: ['CoreWeave, OpenAI & xAI', 'Databricks, Mistral, Hugging Face & Scale AI', 'Perplexity & Figure AI robotics'],
    portfolioIds: ['coreweave', 'databricks', 'mistral', 'scale-ai', 'huggingface', 'perplexity', 'arm'],
  },
  {
    id: 'accel',
    name: 'Accel',
    investorClass: 'VC',
    subType: 'Global Venture Capital',
    hq: 'Palo Alto / London',
    layers: ['software', 'application'],
    estimatedAiCapital: '$3B+ Developer, Data & Applied AI',
    instrument: 'Seed to Growth Venture Equity',
    thesis: 'Focuses on developer tooling, AI data foundries, and European/US enterprise automation platforms.',
    headlineDeals: ['Scale AI Series A lead', 'Perplexity & Synthesia', 'Meta historical early backer'],
    portfolioIds: ['scale-ai', 'perplexity', 'meta'],
  },
  {
    id: 'index',
    name: 'Index Ventures',
    investorClass: 'VC',
    subType: 'Transatlantic Venture Capital',
    hq: 'London / San Francisco',
    layers: ['software', 'application'],
    estimatedAiCapital: '$2.5B+ Enterprise & Developer AI',
    instrument: 'Early & Growth Venture Equity',
    thesis: 'Backs developer-first AI products, enterprise security, and vertical automation across the US and Europe.',
    headlineDeals: ['Scale AI, Cohere & Mistral ecosystem', 'Cursor (Anysphere) & Hebbia'],
    portfolioIds: ['scale-ai', 'cursor'],
  },
  {
    id: 'kleiner',
    name: 'Kleiner Perkins',
    investorClass: 'VC',
    subType: 'Enterprise Venture Capital',
    hq: 'Menlo Park, CA',
    layers: ['application'],
    estimatedAiCapital: '$2B+ Enterprise Application AI',
    instrument: 'Early & Growth Venture Equity',
    thesis: 'Concentrating on high-retention enterprise knowledge and legal workspaces that sit directly inside daily employee workflows.',
    headlineDeals: ['Glean Series A lead', 'Harvey legal AI', 'Amazon historical early backer'],
    portfolioIds: ['glean', 'harvey', 'amazon'],
  },
  {
    id: 'spark-vc',
    name: 'Spark Capital',
    investorClass: 'VC',
    subType: 'Venture & Growth Capital',
    hq: 'Boston / San Francisco',
    layers: ['software', 'application'],
    estimatedAiCapital: '$1.8B+ Frontier & Creative AI',
    instrument: 'Lead Series B–D Equity',
    thesis: 'Early lead investor in Anthropic and next-generation creative & enterprise software workflows.',
    headlineDeals: ['Anthropic Series C lead ($450M)', 'Adept & enterprise workflow startups'],
    portfolioIds: ['anthropic'],
  },
];

export const DEPARTMENT_WORKFLOWS: DepartmentWorkflow[] = [
  {
    id: 'engineering',
    name: 'Software Engineering & IT',
    shortName: 'Engineering',
    adoptionRate: '76% of enterprise dev teams using daily',
    dailyTaskTitle: 'Production Bug Triage → Multi-File Patch → Automated PR Review',
    taskSummary:
      'Instead of manually grepping logs and writing boilerplate unit tests, engineers assign scoped tickets to IDE agents (Cursor, GitHub Copilot, Claude Code) that trace stack frames, propose multi-file diffs, and run CI verification before human architectural review.',
    humanCheckpoint: 'Senior engineer reviews architectural trade-offs, security boundaries, and merges final PR.',
    primaryTools: ['Cursor IDE', 'GitHub Copilot', 'Claude Code', 'Datadog AI', 'ServiceNow Now Assist'],
    metrics: [
      { label: 'PR Cycle Velocity', value: '+32% to +55%', context: 'Faster median commit-to-merge time across enterprise studies (2025)' },
      { label: 'Code Written by AI', value: '25% – 40%', context: 'Share of new production lines generated at Google, Microsoft & Shopify' },
      { label: 'Incident MTTR', value: '-41% Reduction', context: 'Automated root-cause log clustering & runbook drafting' },
    ],
    stackExecution: [
      {
        layerId: 'application',
        actor: 'Cursor / GitHub Copilot / Jira',
        action: 'Captures ticket context, git history & local IDE files',
        detail: 'Developer triggers agentic edit or automated PR review inside existing workflow (~150ms UI trigger).',
      },
      {
        layerId: 'software',
        actor: 'Claude / GPT / Custom Tab Models + RAG',
        action: 'Reasons across repo AST, generates multi-file diff & unit tests',
        detail: 'Retrieves relevant symbols via codebase embeddings and runs multi-step tool calls to check type errors.',
      },
      {
        layerId: 'infrastructure',
        actor: 'AWS Bedrock / Azure / Dedicated Inference Cloud',
        action: 'Streams low-latency tokens & executes sandboxed test container',
        detail: 'Autoscaled multi-region GPU clusters maintain <400ms time-to-first-token during peak workday hours.',
      },
      {
        layerId: 'chip',
        actor: 'NVIDIA H200 / Blackwell / Trainium2',
        action: 'Executes FP8 quantized matrix multiplications & KV-cache attention',
        detail: 'High-bandwidth HBM3e memory streams 100k+ token repository context in milliseconds.',
      },
    ],
    workdayBefore: [
      { label: 'Boilerplate, Tests & Refactoring', hours: 3.2, kind: 'manual' },
      { label: 'Log Hunting & Bug Triage', hours: 1.8, kind: 'manual' },
      { label: 'PR Reviews & Docs', hours: 1.5, kind: 'manual' },
      { label: 'System Architecture & Design', hours: 1.5, kind: 'strategic' },
    ],
    workdayAfter: [
      { label: 'Manual Debugging', hours: 0.9, kind: 'manual' },
      { label: 'AI-Assisted Generation & Tests', hours: 2.3, kind: 'ai-assisted' },
      { label: 'Security & Diff Verification', hours: 1.8, kind: 'ai-assisted' },
      { label: 'System Architecture & Product Craft', hours: 3.0, kind: 'strategic' },
    ],
    deployments: [
      {
        company: 'Google',
        industry: 'Technology',
        useCase: 'Internal code authoring & review assistance',
        measuredOutcome: '>25% of new production code generated by AI and accepted by engineers (Q3 2024–2025).',
      },
      {
        company: 'Shopify',
        industry: 'E-Commerce',
        useCase: 'Mandatory AI-first development & prototyping workflow',
        measuredOutcome: 'Developers ship prototypes 2–3x faster using Cursor, Copilot & internal MCP tools.',
      },
      {
        company: 'Amazon',
        industry: 'Cloud & Retail',
        useCase: 'Amazon Q automated Java 8-to-17 runtime migrations',
        measuredOutcome: 'Saved an estimated 4,500 developer-years and $260M in annualized efficiency gains.',
      },
    ],
  },
  {
    id: 'finance-legal',
    name: 'Finance, Accounting & Legal',
    shortName: 'Finance & Legal',
    adoptionRate: '61% of large firms piloting or in production',
    dailyTaskTitle: '500-Page M&A Data Room Review → Variance & Clause Redline Matrix',
    taskSummary:
      'Legal and finance analysts upload hundreds of vendor contracts, 10-K filings, and invoices into permissioned AI vaults (Harvey, Hebbia, Ramp). Agents extract non-standard indemnity clauses, reconcile ledger anomalies, and draft citation-linked memos in minutes instead of days.',
    humanCheckpoint: 'Partner or CFO controller audits cited clause spans, approves risk exceptions, and signs off.',
    primaryTools: ['Harvey AI', 'Hebbia', 'JPMorgan LLM Suite', 'Ramp Intelligence', 'Thomson Reuters CoCounsel'],
    metrics: [
      { label: 'Contract Review Time', value: '-65% to -80%', context: 'First-pass NDA & vendor MSA redlining turnaround' },
      { label: 'Close & AP Reconciliation', value: '3.5x Faster', context: 'Automated receipt matching & variance flagging in monthly close' },
      { label: 'Citation Auditability', value: '100% Span-Linked', context: 'Every extracted financial figure links to exact source PDF page' },
    ],
    stackExecution: [
      {
        layerId: 'application',
        actor: 'Harvey Vault / Ramp / ERP Add-In',
        action: 'Ingests PDFs, spreadsheets & accounting ledgers under zero-retention policy',
        detail: 'Enforces strict client matter permissions and exports directly into Word redlines or Excel models.',
      },
      {
        layerId: 'software',
        actor: 'Frontier Reasoning Model + Document OCR Pipeline',
        action: 'Cross-references clauses against firm playbook & extracts tabular GAAP metrics',
        detail: 'Executes structured JSON extraction and verification passes to eliminate hallucinated numbers.',
      },
      {
        layerId: 'infrastructure',
        actor: 'Private VPC Cloud (Azure / AWS Gov & FinServ)',
        action: 'Runs isolated tenant inference with SOC2/ISO audit logging',
        detail: 'Zero customer data ever leaves regional encrypted enclaves or enters public training sets.',
      },
      {
        layerId: 'chip',
        actor: 'Confidential Compute GPUs (H100/Blackwell TEE)',
        action: 'Processes massive parallel batch document embeddings & long-context attention',
        detail: 'Hardware-level Trusted Execution Environments protect sensitive M&A payloads in memory.',
      },
    ],
    workdayBefore: [
      { label: 'Manual Contract & PDF Reading', hours: 3.5, kind: 'manual' },
      { label: 'Spreadsheet Data Entry & Recon', hours: 2.3, kind: 'manual' },
      { label: 'Drafting First-Pass Memos', hours: 1.0, kind: 'manual' },
      { label: 'Client Negotiation & Risk Strategy', hours: 1.2, kind: 'strategic' },
    ],
    workdayAfter: [
      { label: 'Manual Exception Handling', hours: 1.0, kind: 'manual' },
      { label: 'AI Bulk Extraction & Redline Audit', hours: 2.6, kind: 'ai-assisted' },
      { label: 'Citation Verification & Compliance', hours: 1.4, kind: 'ai-assisted' },
      { label: 'Negotiation, Deal Structuring & Advice', hours: 3.0, kind: 'strategic' },
    ],
    deployments: [
      {
        company: 'JPMorgan Chase',
        industry: 'Banking',
        useCase: 'Internal LLM Suite deployed across 200,000+ employees',
        measuredOutcome: 'Saves 2–4 hours/week per analyst on research synthesis, document drafting & compliance checks.',
      },
      {
        company: 'Morgan Stanley',
        industry: 'Wealth Management',
        useCase: 'AI @ Morgan Stanley Debrief & Research Assistant',
        measuredOutcome: '98% advisor team adoption; auto-summarizes client meetings and drafts follow-up action logs.',
      },
      {
        company: 'PwC & Allen & Overy',
        industry: 'Professional Services',
        useCase: 'Firm-wide Harvey deployment for tax & M&A diligence',
        measuredOutcome: 'Deployed to 100,000+ professionals for automated regulatory research and contract analysis.',
      },
    ],
  },
  {
    id: 'sales-marketing',
    name: 'Sales, Revenue & Marketing',
    shortName: 'Sales & Marketing',
    adoptionRate: '68% of B2B & consumer brands active',
    dailyTaskTitle: 'Account Research → Dynamic Creative Variants → Live CRM Hygiene',
    taskSummary:
      'Marketing teams use generative bidding and creative engines (Meta Advantage+, Google PMax) to tailor ad assets automatically, while B2B sales reps rely on agentic research and call intelligence to brief accounts, update Salesforce fields, and personalize follow-ups without manual admin.',
    humanCheckpoint: 'Account executive leads live customer discovery, pricing negotiation, and brand voice sign-off.',
    primaryTools: ['Meta Advantage+', 'Salesforce Agentforce', 'Clay', 'Gong AI', 'Adobe Firefly'],
    metrics: [
      { label: 'Return on Ad Spend', value: '+18% to +32%', context: 'Automated AI bidding & dynamic creative optimization (Meta/Google)' },
      { label: 'Admin Time Saved', value: '5.2 hrs / week', context: 'Eliminating manual CRM note entry & call wrap-ups per AE' },
      { label: 'Creative Localization', value: '10x Output', context: 'Same-day translation & format adaptation across 20+ markets' },
    ],
    stackExecution: [
      {
        layerId: 'application',
        actor: 'Salesforce Agentforce / Clay / Ad Managers',
        action: 'Detects buyer intent signals, call transcripts & campaign conversion rates',
        detail: 'Automatically enriches CRM fields and proposes tailored outreach or ad variations.',
      },
      {
        layerId: 'software',
        actor: 'Multimodal Diffusion + Ranking & LLM Models',
        action: 'Generates on-brand copy/imagery and predicts per-user conversion probability',
        detail: 'Combines real-time ad-ranking neural networks with generative text/image synthesis.',
      },
      {
        layerId: 'infrastructure',
        actor: 'Hyperscale Streaming Inference Clusters',
        action: 'Evaluates billions of ad auctions & CRM webhooks per minute',
        detail: 'Low-latency serving grids keep auction bid calculations under 20 milliseconds.',
      },
      {
        layerId: 'chip',
        actor: 'Meta MTIA / Google TPU / NVIDIA L40S & Blackwell',
        action: 'Runs massive recommendation embeddings & multimodal image generation',
        detail: 'Custom inference ASICs cut cost per million ad-ranking predictions by >40%.',
      },
    ],
    workdayBefore: [
      { label: 'CRM Logging & Lead Research', hours: 2.8, kind: 'manual' },
      { label: 'Manual Creative Resize & Copy', hours: 2.2, kind: 'manual' },
      { label: 'Pipeline Reporting', hours: 1.0, kind: 'manual' },
      { label: 'Live Customer Conversations & Strategy', hours: 2.0, kind: 'strategic' },
    ],
    workdayAfter: [
      { label: 'Manual CRM Edits', hours: 0.6, kind: 'manual' },
      { label: 'AI Account Briefs & Campaign Tuning', hours: 2.4, kind: 'ai-assisted' },
      { label: 'Brand QA & Deal Desk Review', hours: 1.2, kind: 'ai-assisted' },
      { label: 'Live Customer Selling & Positioning', hours: 3.8, kind: 'strategic' },
    ],
    deployments: [
      {
        company: 'Meta Advertisers',
        industry: 'Digital Commerce',
        useCase: 'Advantage+ Shopping Campaigns & Generative Creative',
        measuredOutcome: '$20B+ annualized ad run-rate; advertisers report ~22% higher ROAS vs. manual targeting.',
      },
      {
        company: 'Walmart',
        industry: 'Retail',
        useCase: 'Generative AI product catalog enrichment across 850M+ items',
        measuredOutcome: 'Completed data cleanup 100x faster than manual headcount could achieve.',
      },
      {
        company: 'Coca-Cola & WPP',
        industry: 'Consumer Brands',
        useCase: 'Multimodal localized campaign production via NVIDIA & Adobe',
        measuredOutcome: 'Cut regional campaign adaptation cycles from 6 weeks to under 5 days.',
      },
    ],
  },
  {
    id: 'support-ops',
    name: 'Customer Support & Operations',
    shortName: 'Customer Ops',
    adoptionRate: '72% of high-volume B2C/B2B service teams',
    dailyTaskTitle: 'Inbound Voice/Chat Ticket → Autonomous Action Execution → Escalation Handoff',
    taskSummary:
      'Modern service agents (Sierra, Intercom Fin, Zendesk AI) go far beyond FAQ chatbots: they authenticate users, query live order/billing APIs, process refunds or subscription changes autonomously, and hand complex emotional escalations to human specialists with a structured summary.',
    humanCheckpoint: 'Human specialist handles high-empathy disputes, VIP accounts, and policy edge cases.',
    primaryTools: ['Sierra', 'Intercom Fin', 'Zendesk AI', 'Salesforce Service Agent', 'Decagon'],
    metrics: [
      { label: 'Autonomous Resolution', value: '50% – 70%', context: 'Tier-1 & Tier-2 chats resolved end-to-end without human handoff' },
      { label: 'Average Wait Time', value: '< 5 seconds', context: 'Instant 24/7 multilingual response across 35+ languages' },
      { label: 'Cost per Resolution', value: '-55% to -70%', context: 'Shift from $6–$12 live ticket cost to ~$0.99–$2.50 AI resolution' },
    ],
    stackExecution: [
      {
        layerId: 'application',
        actor: 'Sierra / Intercom / Zendesk Interface',
        action: 'Engages customer via voice or chat & calls live billing/shipping APIs',
        detail: 'Executes guarded actions (cancel order, issue credit, rebook flight) within strict policy rules.',
      },
      {
        layerId: 'software',
        actor: 'Tool-Calling LLM + Policy Guardrail Supervisor',
        action: 'Plans resolution steps & verifies every response against brand/legal guardrails',
        detail: 'Dual-model supervisor checks tone, refund limits, and hallucination risk before replying.',
      },
      {
        layerId: 'infrastructure',
        actor: 'Real-Time Voice/WebRTC & Multi-Cloud Inference',
        action: 'Maintains natural conversational turn-taking under 600ms latency',
        detail: 'Combines streaming speech-to-text, LLM reasoning, and neural voice synthesis seamlessly.',
      },
      {
        layerId: 'chip',
        actor: 'Low-Latency Inference Silicon (Groq / H200 / TPU)',
        action: 'Delivers ultra-fast token streaming for lifelike voice conversations',
        detail: 'Eliminates awkward conversational pauses during high-concurrency call spikes.',
      },
    ],
    workdayBefore: [
      { label: 'Repetitive Password/Refund Tickets', hours: 4.2, kind: 'manual' },
      { label: 'Searching Internal Knowledge Bases', hours: 1.6, kind: 'manual' },
      { label: 'After-Call Disposition Tagging', hours: 1.0, kind: 'manual' },
      { label: 'Complex Escalations & Retention', hours: 1.2, kind: 'strategic' },
    ],
    workdayAfter: [
      { label: 'Manual Ticket Triage', hours: 0.7, kind: 'manual' },
      { label: 'AI-Assisted Complex Case Handling', hours: 2.5, kind: 'ai-assisted' },
      { label: 'Agent Policy & QA Coaching', hours: 1.5, kind: 'ai-assisted' },
      { label: 'VIP Retention & Root-Cause Fixes', hours: 3.3, kind: 'strategic' },
    ],
    deployments: [
      {
        company: 'Klarna',
        industry: 'Fintech',
        useCase: 'AI customer service assistant across 23 markets & 35 languages',
        measuredOutcome: 'Handled 2.3M conversations in month one (~2/3 of all chats); cut resolution time from 11 min to <2 min.',
      },
      {
        company: 'ADT & Sonos',
        industry: 'Consumer Hardware',
        useCase: 'Sierra autonomous troubleshooting & account management agents',
        measuredOutcome: 'Resolving majority of technical setup and subscription inquiries 24/7 with higher CSAT.',
      },
      {
        company: 'AT&T & Verizon',
        industry: 'Telecom',
        useCase: 'Real-time agent assist copilot for 40,000+ call center reps',
        measuredOutcome: 'Reduced average handle time and lifted sales conversion by >15% during support calls.',
      },
    ],
  },
  {
    id: 'supply-rd',
    name: 'Supply Chain, Manufacturing & R&D',
    shortName: 'Supply Chain & R&D',
    adoptionRate: '48% of industrial & pharma leaders scaling',
    dailyTaskTitle: 'Disruption Telemetry → Digital Twin Simulation → Automated Re-Routing',
    taskSummary:
      'Industrial planners and R&D scientists combine enterprise ontologies (Palantir AIP), vision inspection, and scientific foundation models (AlphaFold, NVIDIA Omniverse) to predict equipment failures, dynamically reroute global shipments around port delays, and screen candidate drug molecules in silico.',
    humanCheckpoint: 'Plant director or principal scientist approves physical factory changeovers and wet-lab synthesis.',
    primaryTools: ['Palantir AIP', 'NVIDIA Omniverse', 'Siemens Industrial Copilot', 'AlphaFold 3', 'Synopsys.ai'],
    metrics: [
      { label: 'Unplanned Downtime', value: '-25% to -40%', context: 'Predictive vibration & thermal anomaly detection on factory floors' },
      { label: 'Inventory Carrying Cost', value: '-15% Reduction', context: 'Dynamic demand forecasting & automated supplier rebalancing' },
      { label: 'R&D Candidate Screening', value: '5x – 10x Faster', context: 'In-silico protein folding & chip floorplan optimization' },
    ],
    stackExecution: [
      {
        layerId: 'application',
        actor: 'Palantir AIP / Siemens Copilot / Lab Portals',
        action: 'Alerts operators to supplier delays, machine faults, or molecular binding hits',
        detail: 'Presents ranked mitigation plans with projected margin impact directly on the floor.',
      },
      {
        layerId: 'software',
        actor: 'Enterprise Ontology + Physics/Bio Foundation Models',
        action: 'Simulates 10,000+ supply scenarios or 3D molecular structures simultaneously',
        detail: 'Couples LLM operational reasoning with deterministic ERP constraints and physics engines.',
      },
      {
        layerId: 'infrastructure',
        actor: 'Hybrid HPC Clusters + Edge Factory Servers',
        action: 'Runs heavy simulation workloads in cloud & real-time vision on-premise',
        detail: 'Factory edge racks run sub-10ms defect detection even if external internet drops.',
      },
      {
        layerId: 'chip',
        actor: 'NVIDIA Blackwell / Jetson Edge / Google TPU',
        action: 'Accelerates 3D digital-twin ray tracing, scientific FP64/FP8 math & robotics vision',
        detail: 'Bridges datacenter training clusters with ruggedized edge inference silicon on assembly lines.',
      },
    ],
    workdayBefore: [
      { label: 'Spreadsheet ERP Reconciliation', hours: 3.0, kind: 'manual' },
      { label: 'Reactive Fire-Fighting & Calls', hours: 2.5, kind: 'manual' },
      { label: 'Manual Defect / Lab Screening', hours: 1.5, kind: 'manual' },
      { label: 'Network & Experimental Design', hours: 1.0, kind: 'strategic' },
    ],
    workdayAfter: [
      { label: 'Manual Floor Checks', hours: 1.0, kind: 'manual' },
      { label: 'AI Scenario Simulation & Re-Routing', hours: 2.3, kind: 'ai-assisted' },
      { label: 'Supplier & Quality Exception Review', hours: 1.5, kind: 'ai-assisted' },
      { label: 'Strategic Resilience & R&D Innovation', hours: 3.2, kind: 'strategic' },
    ],
    deployments: [
      {
        company: 'Moderna',
        industry: 'Biotech / Pharma',
        useCase: 'Enterprise-wide AI clinical trial & mRNA sequence optimization',
        measuredOutcome: 'Over 750 custom internal GPTs deployed; accelerated dose-selection & regulatory drafting timelines.',
      },
      {
        company: 'Siemens & Schaeffler',
        industry: 'Manufacturing',
        useCase: 'Industrial Copilot generating PLC machine code & shop-floor diagnostics',
        measuredOutcome: 'Cut PLC automation code generation and fault troubleshooting time by up to 50%.',
      },
      {
        company: 'Wendy’s & Tyson (Palantir AIP)',
        industry: 'Food & Logistics',
        useCase: 'Real-time supply chain disruption response & demand allocation',
        measuredOutcome: 'Reduced shortage resolution workflows from days of manual spreadsheets to minutes.',
      },
    ],
  },
];

export const LAYER_MAP: Record<LayerId, EconomyLayer> = LAYERS.reduce((acc, layer) => {
  acc[layer.id] = layer;
  return acc;
}, {} as Record<LayerId, EconomyLayer>);
