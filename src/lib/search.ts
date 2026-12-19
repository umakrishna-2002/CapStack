/**
 * Shared multi-word, punctuation-tolerant search helper for CapStack Atlas.
 * Ensures queries like "nvidia blackwell", "8k", "8-k", or "nvda gpu"
 * return accurate results across Stack Explorer, Live Wire, and Capital Backers.
 */

export function matchesSearchQuery(haystack: string, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;

  const raw = haystack.toLowerCase();
  const compact = raw.replace(/[-_./]/g, '');

  return tokens.every((tok) => {
    if (raw.includes(tok)) return true;
    const compactTok = tok.replace(/[-_./]/g, '');
    return compactTok.length > 0 && compact.includes(compactTok);
  });
}

/**
 * Common stock tickers, flagship products, and shorthand terms mapped to
 * Stack Explorer entity IDs so user searches like "NVDA", "ChatGPT", "Claude",
 * or "TSM" always surface the right companies.
 */
export const ENTITY_SEARCH_ALIASES: Record<string, string> = {
  alphabet: 'goog googl google gemini deepmind tpu gcp google cloud',
  amazon: 'amzn aws bedrock trainium inferentia anthropic cloud',
  meta: 'meta facebook instagram llama mtia open source',
  tesla: 'tsla dojo fsd optimus xai',
  nvidia: 'nvda gpu cuda hopper h100 h200 blackwell b200 gb200 rubin nvlink',
  microsoft: 'msft azure copilot github openai cloud',
  openai: 'chatgpt gpt gpt-4 gpt-5 o1 o3 sora stargate',
  apple: 'aapl apple intelligence m4 silicon iphone',
  xai: 'grok colossus elon musk memphis',
  oracle: 'orcl oci stargate database cloud',
  tsmc: 'tsm cowos foundry wafer fab 2nm 3nm taiwan',
  asml: 'asml euv lithography scanner netherlands',
  'sk-hynix': 'sk hynix hbm hbm3e hbm4 dram memory korea',
  broadcom: 'avgo custom asic xpu networking ethernet tomahawk',
  amd: 'amd instinct mi300 mi325 mi350 rocm epyc gpu cpu',
  arm: 'arm cpu architecture grace mobile',
  micron: 'mu hbm hbm3e dram memory',
  marvell: 'mrvl custom asic optics interconnects',
  intel: 'intc foundry gaudi xeon x86',
  'cerebras-groq': 'cerebras groq lpu wafer scale fast inference asic',
  coreweave: 'crwv neocloud gpu cloud bare metal',
  'equinix-dlr': 'eqix dlr equinix digital realty colocation reit datacenter',
  vertiv: 'vrt vertiv schneider liquid cooling thermal power ups',
  'constellation-vistra': 'ceg vst constellation vistra nuclear power energy grid',
  anthropic: 'claude sonnet opus haiku safety coding',
  databricks: 'databricks lakehouse mosaic spark data platform',
  snowflake: 'snow snowflake cortex data cloud warehouse',
  mistral: 'mistral le chat open weights europe france',
  'scale-ai': 'scale ai rlhf data labeling evaluation',
  huggingface: 'hf hugging face transformers open source models hub',
  palantir: 'pltr aip foundry gotham defense enterprise',
  salesforce: 'crm agentforce einstein saas',
  servicenow: 'now workflow enterprise it automation',
  cursor: 'anysphere cursor coding ide editor developer',
  harvey: 'harvey legal law firm ai',
  sierra: 'sierra customer support voice agent',
  perplexity: 'perplexity ai search answer engine',
};
