import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import Parser from "rss-parser";
import * as cheerio from "cheerio";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const OUTPUT_FILE = path.join(DATA_DIR, "articles.json");
const STATUS_FILE = path.join(DATA_DIR, "sync-status.json");
const CAPEX_FILE = path.join(DATA_DIR, "capex-metrics.json");
const CACHE_FILE = path.join(DATA_DIR, "summary-cache.json");
const ENV_FILE = path.join(ROOT_DIR, ".env");

const FETCH_TIMEOUT_MS = 25000;
const MAX_ITEMS_PER_SOURCE = 25;
const RETENTION_DAYS = 90;
const MIN_TOTAL_ITEMS = 20;
const ENABLE_SUMMARIZE = process.argv.includes("--summarize");

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const SEC_FALLBACK_IDENTITY = "AI-Economy-Wire/1.0 (set SEC_IDENTITY env)";
let secFallbackWarned = false;

/**
 * SEC EDGAR requires a real "Name email@domain" identity. Resolved at request time
 * (after .env is loaded) from SEC_IDENTITY, with a clean, clearly-labelled fallback.
 */
function getSecUserAgent(env = process.env) {
  const identity = String(env.SEC_IDENTITY || "").trim();
  if (identity) return identity;
  if (!secFallbackWarned && env === process.env) {
    secFallbackWarned = true;
    console.warn("[SEC] SEC_IDENTITY not set; using fallback identity (may be rate-limited).");
  }
  return SEC_FALLBACK_IDENTITY;
}

/**
 * Minimal zero-dependency .env loader (does not overwrite existing env vars).
 */
async function loadDotEnv() {
  try {
    const raw = await fs.readFile(ENV_FILE, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key && !(key in process.env)) {
        process.env[key] = val;
      }
    }
  } catch {
    // .env is optional
  }
}

/**
 * Official-only source registry (BlackRock, J.P. Morgan, Morgan Stanley, Blackstone).
 */
const SOURCES = [
  {
    id: "jpm-notes-rss",
    firm: "J.P. Morgan",
    firmType: "Asset Manager",
    series: "Notes on the Week Ahead",
    contentType: "podcast",
    type: "rss",
    url: "https://feed.podbean.com/notesontheweekahead/feed.xml",
    officialPageUrl:
      "https://am.jpmorgan.com/us/en/asset-management/adv/insights/market-insights/notes-on-the-week-ahead/",
  },
  {
    id: "jpm-weekly-recap-html",
    firm: "J.P. Morgan",
    firmType: "Asset Manager",
    series: "Weekly Market Recap",
    contentType: "briefing",
    type: "html",
    latestOnly: true,
    url: "https://am.jpmorgan.com/us/en/asset-management/adv/insights/market-insights/market-updates/weekly-market-recap/",
    parser: parseJpmWeeklyRecap,
  },
  {
    id: "ms-thoughts-rss",
    firm: "Morgan Stanley",
    firmType: "Investment Bank",
    series: "Thoughts on the Market",
    contentType: "podcast",
    type: "rss",
    url: "https://rss.art19.com/thoughts-on-the-market",
    officialPageUrl: "https://www.morganstanley.com/ideas/thoughts-on-the-market",
  },
  {
    id: "ms-ideas-html",
    firm: "Morgan Stanley",
    firmType: "Investment Bank",
    series: "Morgan Stanley Ideas",
    contentType: "article",
    type: "html",
    url: "https://www.morganstanley.com/ideas",
    parser: parseMorganStanleyIdeas,
  },
  {
    id: "blackrock-weekly-html",
    firm: "BlackRock",
    firmType: "Asset Manager",
    series: "Weekly Commentary",
    contentType: "briefing",
    type: "html",
    latestOnly: true,
    url: "https://www.blackrock.com/corporate/insights/blackrock-investment-institute/publications/weekly-commentary",
    parser: parseBlackRockWeekly,
  },
  {
    id: "blackrock-bii-html",
    firm: "BlackRock",
    firmType: "Asset Manager",
    series: "BlackRock Investment Institute",
    contentType: "article",
    type: "html",
    url: "https://www.blackrock.com/corporate/insights/blackrock-investment-institute",
    parser: parseBlackRockHub,
  },
  {
    id: "fidelity-outlook-2027-html",
    firm: "Fidelity",
    firmType: "Asset Manager",
    series: "Market Outlook & AI Insights",
    contentType: "article",
    type: "html",
    onlyAi: true,
    url: "https://www.fidelity.com/learning-center/trading-investing/2027-economic-market-outlook",
    officialPageUrl:
      "https://www.fidelity.com/learning-center/trading-investing/2027-economic-market-outlook",
    parser: parseFidelityArticle,
  },
  {
    id: "fidelity-ai-boom-html",
    firm: "Fidelity",
    firmType: "Asset Manager",
    series: "Market Outlook & AI Insights",
    contentType: "article",
    type: "html",
    onlyAi: true,
    url: "https://www.fidelity.com/learning-center/trading-investing/is-the-ai-stock-boom-over",
    officialPageUrl:
      "https://www.fidelity.com/learning-center/trading-investing/is-the-ai-stock-boom-over",
    parser: parseFidelityArticle,
  },
  {
    id: "fidelity-insights-hub-html",
    firm: "Fidelity",
    firmType: "Asset Manager",
    series: "Markets & Sectors Insights",
    contentType: "article",
    type: "html",
    onlyAi: true,
    url: "https://www.fidelity.com/learning-center/trading-investing/markets-sectors/overview",
    officialPageUrl:
      "https://www.fidelity.com/learning-center/trading-investing/markets-sectors/overview",
    parser: parseFidelityHub,
  },
  {
    id: "blackstone-podcast-rss",
    firm: "Blackstone",
    firmType: "Private Equity",
    series: "Inside Blackstone",
    contentType: "podcast",
    type: "rss",
    url: "https://feed.podbean.com/insideblackstone/feed.xml",
    officialPageUrl: "https://www.blackstone.com/insights/",
    filterRelevant: isRelevantBlackstoneEpisode,
  },
  {
    id: "blackstone-sec-edgar",
    firm: "Blackstone",
    firmType: "Private Equity",
    series: "SEC Filings (BX 8-K)",
    companyName: "Blackstone Inc.",
    ticker: "BX",
    contentType: "filing",
    type: "sec_json",
    url: "https://data.sec.gov/submissions/CIK0001393818.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001393818",
  },
  {
    id: "blackstone-insights-html",
    firm: "Blackstone",
    firmType: "Private Equity",
    series: "Blackstone Insights",
    contentType: "article",
    type: "html",
    url: "https://www.blackstone.com/insights/",
    parser: parseBlackstoneInsights,
  },
  {
    id: "blackstone-press-html",
    firm: "Blackstone",
    firmType: "Private Equity",
    series: "Blackstone Press Releases",
    contentType: "press",
    type: "html",
    url: "https://www.blackstone.com/news/press/",
    parser: parseBlackstonePress,
  },
  // --- Expanded Institutional Capital & Venture Research Feeds ---
  {
    id: "blackrock-the-bid-rss",
    firm: "BlackRock",
    firmType: "Asset Manager",
    series: "The Bid (Podcast)",
    contentType: "podcast",
    type: "rss",
    maxItems: 12,
    url: "https://rss.art19.com/the-bid",
    officialPageUrl: "https://www.blackrock.com/corporate/insights/the-bid",
  },
  {
    id: "blackrock-sec-edgar",
    firm: "BlackRock",
    firmType: "Asset Manager",
    series: "SEC Filings (BLK 8-K)",
    companyName: "BlackRock, Inc.",
    ticker: "BLK",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0002012383.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0002012383",
  },
  {
    id: "goldman-exchanges-rss",
    firm: "Goldman Sachs",
    firmType: "Investment Bank",
    series: "Exchanges at Goldman Sachs",
    contentType: "podcast",
    type: "rss",
    maxItems: 15,
    url: "https://feeds.megaphone.fm/GLD9218176758",
    officialPageUrl: "https://www.goldmansachs.com/insights/goldman-sachs-exchanges",
  },
  {
    id: "goldman-sec-edgar",
    firm: "Goldman Sachs",
    firmType: "Investment Bank",
    series: "SEC Filings (GS 8-K)",
    companyName: "The Goldman Sachs Group, Inc.",
    ticker: "GS",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0000886982.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0000886982",
  },
  {
    id: "apollo-daily-spark-html",
    firm: "Apollo Global",
    firmType: "Private Equity",
    series: "The Daily Spark",
    contentType: "briefing",
    type: "html",
    maxItems: 15,
    url: "https://www.apollo.com/wealth/insights-news/insights/daily-spark",
    officialPageUrl: "https://www.apollo.com/wealth/insights-news/insights/daily-spark",
    parser: parseApolloDailySpark,
  },
  {
    id: "apollo-sec-edgar",
    firm: "Apollo Global",
    firmType: "Private Equity",
    series: "SEC Filings (APO 8-K)",
    companyName: "Apollo Global Management, Inc.",
    ticker: "APO",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0001858681.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001858681",
  },
  {
    id: "kkr-sec-edgar",
    firm: "KKR",
    firmType: "Private Equity",
    series: "SEC Filings (KKR 8-K)",
    companyName: "KKR & Co. Inc.",
    ticker: "KKR",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0001404912.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001404912",
  },
  {
    id: "blue-owl-sec-edgar",
    firm: "Blue Owl Capital",
    firmType: "Private Equity",
    series: "SEC Filings (OWL 8-K)",
    companyName: "Blue Owl Capital Inc.",
    ticker: "OWL",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0001823945.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001823945",
  },
  {
    id: "brookfield-sec-edgar",
    firm: "Brookfield",
    firmType: "Asset Manager",
    series: "SEC Filings (BAM 8-K)",
    companyName: "Brookfield Asset Management Ltd.",
    ticker: "BAM",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0001937926.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001937926",
  },
  {
    id: "oaktree-marks-rss",
    firm: "Oaktree Capital",
    firmType: "Asset Manager",
    series: "The Memo by Howard Marks",
    contentType: "article",
    type: "rss",
    maxItems: 10,
    url: "https://rss.art19.com/the-memo-by-howard-marks",
    officialPageUrl: "https://www.oaktreecapital.com/insights/memos",
  },
  {
    id: "sequoia-training-data-rss",
    firm: "Sequoia Capital",
    firmType: "Venture Capital",
    series: "Training Data",
    contentType: "podcast",
    type: "rss",
    maxItems: 12,
    url: "https://feeds.megaphone.fm/trainingdata",
    officialPageUrl: "https://www.sequoiacap.com/podcast/",
  },
  {
    id: "sequoia-stories-rss",
    firm: "Sequoia Capital",
    firmType: "Venture Capital",
    series: "Sequoia Stories & Research",
    contentType: "article",
    type: "rss",
    maxItems: 15,
    url: "https://www.sequoiacap.com/feed/",
    officialPageUrl: "https://www.sequoiacap.com/stories/",
  },
  {
    id: "a16z-show-rss",
    firm: "Andreessen Horowitz",
    firmType: "Venture Capital",
    series: "The a16z Show",
    contentType: "podcast",
    type: "rss",
    maxItems: 15,
    url: "https://feeds.simplecast.com/JGE3yC0V",
    officialPageUrl: "https://a16z.com/podcasts/",
  },
  // --- Official Chip & Infra Builders (Chip Development Layer) ---
  {
    id: "nvidia-blog-rss",
    firm: "NVIDIA",
    firmType: "Chip & Infra Builders",
    series: "NVIDIA Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Chip Development"],
    url: "https://blogs.nvidia.com/feed/",
    officialPageUrl: "https://www.nvidia.com/en-us/about-nvidia/rss/",
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "nvidia-dev-rss",
    firm: "NVIDIA",
    firmType: "Chip & Infra Builders",
    series: "NVIDIA Technical & Research Blog",
    contentType: "article",
    type: "rss",
    maxItems: 10,
    defaultLayers: ["Chip Development"],
    url: "https://developer.nvidia.com/blog/feed/",
    officialPageUrl: "https://developer.nvidia.com/blog/",
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "amd-ir-rss",
    firm: "AMD",
    firmType: "Chip & Infra Builders",
    series: "AMD Newsroom & Releases",
    contentType: "press",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Chip Development"],
    url: "https://ir.amd.com/news-events/press-releases/rss",
    officialPageUrl: "https://www.amd.com/en/blogs.html",
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "amd-tech-articles-html",
    firm: "AMD",
    firmType: "Chip & Infra Builders",
    series: "AMD Technical Articles",
    contentType: "article",
    type: "html",
    maxItems: 10,
    defaultLayers: ["Chip Development"],
    url: "https://www.amd.com/en/developer/resources/technical-articles.html",
    officialPageUrl:
      "https://www.amd.com/en/developer/resources/technical-articles.html",
    parser: parseAmdArticles,
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "amd-blogs-html",
    firm: "AMD",
    firmType: "Chip & Infra Builders",
    series: "AMD Blogs",
    contentType: "article",
    type: "html",
    maxItems: 10,
    defaultLayers: ["Chip Development"],
    url: "https://www.amd.com/en/blogs.html",
    officialPageUrl: "https://www.amd.com/en/blogs.html",
    parser: parseAmdArticles,
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "broadcom-ir-rss",
    firm: "Broadcom",
    firmType: "Chip & Infra Builders",
    series: "Broadcom AI Infrastructure News",
    contentType: "press",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Chip Development"],
    url: "https://investors.broadcom.com/rss/news-releases.xml",
    officialPageUrl:
      "https://www.broadcom.com/company/news/articles/ai-infrastructure",
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "broadcom-ai-infra-html",
    firm: "Broadcom",
    firmType: "Chip & Infra Builders",
    series: "Broadcom AI Infrastructure Articles",
    contentType: "article",
    type: "html",
    maxItems: 10,
    defaultLayers: ["Chip Development"],
    url: "https://www.broadcom.com/company/news/articles/ai-infrastructure",
    officialPageUrl:
      "https://www.broadcom.com/company/news/articles/ai-infrastructure",
    parser: parseBroadcomAiInfra,
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "micron-ir-rss",
    firm: "Micron Technology",
    firmType: "Chip & Infra Builders",
    series: "Micron News & Memory Releases",
    contentType: "press",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Chip Development"],
    url: "https://micron.gcs-web.com/rss/news-releases.xml",
    officialPageUrl: "https://in.micron.com/about/blog",
    filterRelevant: isRelevantChipmakerItem,
  },
  {
    id: "micron-blog-html",
    firm: "Micron Technology",
    firmType: "Chip & Infra Builders",
    series: "Micron Blog",
    contentType: "article",
    type: "html",
    maxItems: 10,
    defaultLayers: ["Chip Development"],
    url: "https://in.micron.com/about/blog",
    officialPageUrl: "https://in.micron.com/about/blog",
    parser: parseMicronBlog,
  },
  {
    id: "arm-newsroom-rss",
    firm: "Arm",
    firmType: "Chip & Infra Builders",
    series: "Arm Newsroom",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    onlyAi: true,
    url: "https://newsroom.arm.com/feed",
    officialPageUrl: "https://newsroom.arm.com/",
  },
  {
    id: "marvell-ir-rss",
    firm: "Marvell Technology",
    firmType: "Chip & Infra Builders",
    series: "Marvell Press Releases",
    contentType: "press",
    type: "rss",
    maxItems: 12,
    onlyAi: true,
    url: "https://investor.marvell.com/news-events/press-releases/rss",
    officialPageUrl: "https://investor.marvell.com/news-events/press-releases",
  },
  {
    id: "intel-ir-rss",
    firm: "Intel",
    firmType: "Chip & Infra Builders",
    series: "Intel Press Releases",
    contentType: "press",
    type: "rss",
    maxItems: 12,
    onlyAi: true,
    url: "https://www.intc.com/news-events/press-releases/rss",
    officialPageUrl: "https://www.intc.com/news-events/press-releases",
  },
  // --- Official Cloud & AI Labs ---
  {
    id: "microsoft-research-rss",
    firm: "Microsoft",
    firmType: "Cloud & AI Labs",
    series: "Microsoft Research Blog",
    contentType: "article",
    type: "rss",
    maxItems: 15,
    url: "https://www.microsoft.com/en-us/research/feed/",
    officialPageUrl: "https://www.microsoft.com/en-us/research/blog/",
  },
  {
    id: "google-research-html",
    firm: "Google",
    firmType: "Cloud & AI Labs",
    series: "Google Research Blog",
    contentType: "article",
    type: "html",
    maxItems: 15,
    url: "https://research.google/blog/",
    officialPageUrl: "https://research.google/blog/",
    parser: parseGoogleResearchBlog,
  },
  {
    id: "aws-ml-rss",
    firm: "AWS",
    firmType: "Cloud & AI Labs",
    series: "AWS Machine Learning Blog",
    contentType: "article",
    type: "rss",
    maxItems: 15,
    url: "https://aws.amazon.com/blogs/machine-learning/feed/",
    officialPageUrl: "https://aws.amazon.com/blogs/machine-learning/",
  },
  {
    id: "meta-engineering-rss",
    firm: "Meta",
    firmType: "Cloud & AI Labs",
    series: "Engineering at Meta",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    url: "https://engineering.fb.com/feed/",
    officialPageUrl: "https://engineering.fb.com/",
  },
  {
    id: "meta-newsroom-rss",
    firm: "Meta",
    firmType: "Cloud & AI Labs",
    series: "Meta Newsroom",
    contentType: "press",
    type: "rss",
    maxItems: 12,
    url: "https://about.fb.com/news/feed/",
    officialPageUrl: "https://about.fb.com/news/",
  },
  {
    id: "meta-sec-edgar",
    firm: "Meta",
    firmType: "Cloud & AI Labs",
    series: "SEC Filings (META 8-K)",
    companyName: "Meta Platforms, Inc.",
    ticker: "META",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0001326801.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001326801",
  },
  // --- Layer 2: Infrastructure, Datacenters & Power ---
  {
    id: "aws-infra-rss",
    firm: "AWS",
    firmType: "Infrastructure & Datacenters",
    series: "AWS Infrastructure & Automation",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Datacenters"],
    url: "https://aws.amazon.com/blogs/infrastructure-and-automation/feed/",
    officialPageUrl:
      "https://aws.amazon.com/blogs/infrastructure-and-automation/",
  },
  {
    id: "azure-blog-rss",
    firm: "Microsoft Azure",
    firmType: "Infrastructure & Datacenters",
    series: "Microsoft Azure Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Datacenters"],
    url: "https://azure.microsoft.com/blog/feed/",
    officialPageUrl: "https://azure.microsoft.com/en-us/blog/",
  },
  {
    id: "google-cloud-rss",
    firm: "Google Cloud",
    firmType: "Infrastructure & Datacenters",
    series: "Google Cloud Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Datacenters"],
    url: "https://cloudblog.withgoogle.com/rss/",
    officialPageUrl: "https://cloud.google.com/blog/",
  },
  {
    id: "oracle-oci-rss",
    firm: "Oracle",
    firmType: "Infrastructure & Datacenters",
    series: "Oracle Cloud Infrastructure Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Datacenters"],
    url: "https://blogs.oracle.com/cloud-infrastructure/rss",
    officialPageUrl: "https://blogs.oracle.com/cloud-infrastructure/",
  },
  {
    id: "oracle-sec-edgar",
    firm: "Oracle",
    firmType: "Infrastructure & Datacenters",
    series: "SEC Filings (ORCL 8-K)",
    companyName: "Oracle Corporation",
    ticker: "ORCL",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    defaultLayers: ["Datacenters"],
    url: "https://data.sec.gov/submissions/CIK0001341439.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001341439",
  },
  {
    id: "equinix-blog-rss",
    firm: "Equinix",
    firmType: "Infrastructure & Datacenters",
    series: "Equinix InterConnections",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Datacenters"],
    url: "https://blog.equinix.com/feed/",
    officialPageUrl: "https://blog.equinix.com/",
  },
  {
    id: "digital-realty-sec-edgar",
    firm: "Digital Realty",
    firmType: "Infrastructure & Datacenters",
    series: "SEC Filings (DLR 8-K)",
    companyName: "Digital Realty Trust, Inc.",
    ticker: "DLR",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    defaultLayers: ["Datacenters"],
    url: "https://data.sec.gov/submissions/CIK0001297996.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001297996",
  },
  {
    id: "vertiv-sec-edgar",
    firm: "Vertiv",
    firmType: "Infrastructure & Datacenters",
    series: "SEC Filings (VRT 8-K)",
    companyName: "Vertiv Holdings Co",
    ticker: "VRT",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    defaultLayers: ["Datacenters", "Power"],
    url: "https://data.sec.gov/submissions/CIK0001674101.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001674101",
  },
  {
    id: "constellation-sec-edgar",
    firm: "Constellation Energy",
    firmType: "Infrastructure & Datacenters",
    series: "SEC Filings (CEG 8-K)",
    companyName: "Constellation Energy Corp.",
    ticker: "CEG",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    defaultLayers: ["Power"],
    url: "https://data.sec.gov/submissions/CIK0001868275.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001868275",
  },
  {
    id: "dcd-news-rss",
    firm: "Data Center Dynamics",
    firmType: "Infrastructure & Datacenters",
    series: "Data Center Dynamics Wire",
    contentType: "article",
    type: "rss",
    maxItems: 20,
    defaultLayers: ["Datacenters", "Power"],
    url: "https://www.datacenterdynamics.com/en/rss/",
    officialPageUrl: "https://www.datacenterdynamics.com/",
  },
  {
    id: "utility-dive-rss",
    firm: "Utility Dive",
    firmType: "Infrastructure & Datacenters",
    series: "Utility Dive Grid & Power",
    contentType: "article",
    type: "rss",
    maxItems: 15,
    defaultLayers: ["Power"],
    url: "https://www.utilitydive.com/feeds/news/",
    officialPageUrl: "https://www.utilitydive.com/",
  },
  // --- Layer 3: Software Design (Foundation Models & AI Platforms) ---
  {
    id: "openai-news-rss",
    firm: "OpenAI",
    firmType: "Cloud & AI Labs",
    series: "OpenAI News",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Compute"],
    url: "https://openai.com/news/rss.xml",
    officialPageUrl: "https://openai.com/news/",
  },
  {
    id: "deepmind-blog-rss",
    firm: "Google DeepMind",
    firmType: "Cloud & AI Labs",
    series: "Google DeepMind Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Compute"],
    url: "https://deepmind.google/blog/rss.xml",
    officialPageUrl: "https://deepmind.google/blog/",
  },
  {
    id: "huggingface-blog-rss",
    firm: "Hugging Face",
    firmType: "Cloud & AI Labs",
    series: "Hugging Face Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Compute"],
    url: "https://huggingface.co/blog/feed.xml",
    officialPageUrl: "https://huggingface.co/blog",
  },
  {
    id: "databricks-blog-rss",
    firm: "Databricks",
    firmType: "Cloud & AI Labs",
    series: "Databricks Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    defaultLayers: ["Compute"],
    url: "https://www.databricks.com/feed",
    officialPageUrl: "https://www.databricks.com/blog",
  },
  // --- Layer 4: Applications (Enterprise AI & Developer Apps) ---
  {
    id: "github-blog-rss",
    firm: "GitHub",
    firmType: "Applications",
    series: "The GitHub Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    url: "https://github.blog/feed/",
    officialPageUrl: "https://github.blog/",
  },
  {
    id: "salesforce-news-rss",
    firm: "Salesforce",
    firmType: "Applications",
    series: "Salesforce Newsroom",
    contentType: "press",
    type: "rss",
    maxItems: 12,
    url: "https://www.salesforce.com/news/feed/",
    officialPageUrl: "https://www.salesforce.com/news/",
  },
  {
    id: "palantir-blog-rss",
    firm: "Palantir",
    firmType: "Applications",
    series: "Palantir Blog",
    contentType: "article",
    type: "rss",
    maxItems: 12,
    url: "https://blog.palantir.com/feed",
    officialPageUrl: "https://blog.palantir.com/",
  },
  {
    id: "palantir-sec-edgar",
    firm: "Palantir",
    firmType: "Applications",
    series: "SEC Filings (PLTR 8-K)",
    companyName: "Palantir Technologies Inc.",
    ticker: "PLTR",
    contentType: "filing",
    type: "sec_json",
    maxItems: 10,
    url: "https://data.sec.gov/submissions/CIK0001321655.json",
    officialPageUrl: "https://www.sec.gov/edgar/browse/?CIK=0001321655",
  },
];

/**
 * Deterministic AI Infrastructure Layer Rules.
 */
const AI_LAYER_RULES = {
  Datacenters: [
    /\bdata\s*cent(?:er|re)s?\b/i,
    /\bhyperscal(?:e|ers?)\b/i,
    /\bcolocation\b/i,
    /\bdigital\s+infrastructure\b/i,
    /\bqts\b/i,
    /\bairtrunk\b/i,
    /\bserver\s+farms?\b/i,
    /\bliquid\s+cooling\b/i,
    /\bcloud\s+campus(?:es)?\b/i,
  ],
  "Chip Development": [
    /\bsemiconductors?\b/i,
    /\bchips?\b/i,
    /\bchipmakers?\b/i,
    /\bgpus?\b/i,
    /\basics?\b/i,
    /\bnvidia\b/i,
    /\btsmc\b/i,
    /\bbroadcom\b/i,
    /\bfoundr(?:y|ies)\b/i,
    /\bsilicon\b/i,
    /\bwafer(?:s)?\b/i,
    /\bblackwell\b/i,
    /\bhbm\b/i,
  ],
  Compute: [
    /\bcompute\b/i,
    /\bai\s+factor(?:y|ies)\b/i,
    /\bneoclouds?\b/i,
    /\bcloud\s+infrastructure\b/i,
    /\bgpu\s+clusters?\b/i,
    /\btraining\s+clusters?\b/i,
    /\binference\b/i,
    /\bsupercomput(?:er|ing)\b/i,
    /\bai\s+capex\b/i,
    /\bai\s+infrastructure\b/i,
    /\bcomputing\s+power\b/i,
  ],
  Power: [
    /\bpower\s+(?:grid|generation|demand|supply|infrastructure|plant|capacity|efficiency)\b/i,
    /\belectric(?:ity|al\s+grid)\b/i,
    /\bgrid\s+(?:interconnect|modernization|capacity|constraint|upgrade)\b/i,
    /\bnuclear\b/i,
    /\bsmr(?:s)?\b/i,
    /\benergy\s+transition\b/i,
    /\butilit(?:y|ies)\b/i,
    /\bmegawatts?\b/i,
    /\bgigawatts?\b/i,
    /\bbehind-the-meter\b/i,
    /\bbattery\s+storage\b/i,
    /\brenewable\s+(?:energy|power)\b/i,
    /\bnatural\s+gas\b/i,
    /\bpowering\s+ai\b/i,
  ],
};

const GENERAL_AI_PATTERNS = [
  /\bartificial\s+intelligence\b/i,
  /\bAI\b/,
  /\bgenerative\s+ai\b/i,
  /\bgen\s*ai\b/i,
  /\bllm(?:s)?\b/i,
  /\bagentic\b/i,
  /\bopenai\b/i,
  /\banthropic\b/i,
];

/**
 * Filter out non-market / non-AI lifestyle, sports, and trailer episodes
 * from Blackstone's Inside Blackstone podcast.
 */
function isRelevantBlackstoneEpisode(item, classification) {
  const title = item.title || "";
  const combined = `${title} ${item.summary || ""}`;

  // Exclude podcast trailers and clearly off-topic lifestyle/sports/entertainment episodes
  if (/^introducing\b/i.test(title)) return false;
  if (
    /\b(nfl|football|scrubs|entertainment|resale|luxury consumer|sleep science|simplifying your life|midterms)\b/i.test(
      title
    )
  ) {
    return false;
  }

  // Always keep if it touches any of the 4 AI infrastructure layers
  if (classification.aiLayers.length > 0) return true;

  // Otherwise require explicit market / investing / finance / AI-investing relevance
  const relevancePatterns = [
    /\b(private equity|investing|investment|capital|markets?|macro|credit|real estate|infrastructure)\b/i,
    /\b(energy|power|superintelligence|token spend|goldman sachs|economy|economic|interest rates?|inflation|ai adoption)\b/i,
  ];
  return relevancePatterns.some((re) => re.test(combined));
}

/**
 * Keep chipmaker feeds focused on AI, semiconductors, datacenter, compute, memory,
 * and infrastructure — excluding consumer gaming promos and routine legal notices.
 */
function isRelevantChipmakerItem(item) {
  const title = item.title || "";
  return !(/\b(geforce now|game ready driver|rtx remix|dlss\s*\d|in the studio|gaming|esports|dividend declared|quarterly cash dividend|to report|to announce|to host|conference call|webcast)\b/i.test(
    title
  ));
}

function classifyText(title, fullText, defaultLayers = []) {
  const combined = `${title || ""} ${fullText || ""}`;
  const aiLayers = [...defaultLayers];

  for (const [layer, patterns] of Object.entries(AI_LAYER_RULES)) {
    if (!aiLayers.includes(layer) && patterns.some((re) => re.test(combined))) {
      aiLayers.push(layer);
    }
  }

  const isAiRelated =
    aiLayers.length > 0 ||
    GENERAL_AI_PATTERNS.some((re) => re.test(combined));

  return { aiLayers, isAiRelated };
}

function stripHtml(raw) {
  if (!raw) return "";
  return String(raw)
    .replace(/<[^<>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTrailingDashes(text) {
  let end = text.length;
  while (end > 0 && text[end - 1] === "-") {
    end -= 1;
  }
  return text.slice(0, end);
}

function stripBoilerplate(text, sourceId) {
  if (sourceId !== "ms-thoughts-rss") return text;

  let cleaned = text.replace(/Read more insights from Morgan Stanley\.?/gi, " ");

  const dashedIdx = cleaned.search(/---\s{0,20}Transcript\s{0,20}---/i);
  if (dashedIdx !== -1) {
    cleaned = stripTrailingDashes(cleaned.slice(0, dashedIdx));
  }

  const transcriptIdx = cleaned.toLowerCase().indexOf("transcript:");
  if (transcriptIdx !== -1) {
    cleaned = cleaned.slice(0, transcriptIdx);
  }

  return cleaned.replace(/\s+/g, " ").trim();
}

function cleanText(raw, maxLen = 360) {
  const stripped = stripHtml(raw);
  if (stripped.length <= maxLen) return stripped;
  return `${stripped.slice(0, maxLen - 1).trimEnd()}…`;
}

const MAX_FUTURE_MS = 2 * 24 * 60 * 60 * 1000;

/**
 * Parse a date only when it is unambiguous: Date objects / timestamps, or strings
 * that contain an explicit 4-digit year. Year-less strings like "Nov 3" (which V8
 * parses as 2001) or "5 min read" return null (= unknown).
 */
function toIsoDate(value, now = Date.now()) {
  if (value === null || value === undefined || value === "") return null;
  let parsed;
  if (value instanceof Date || typeof value === "number") {
    parsed = new Date(value);
  } else {
    const str = String(value).trim();
    if (!/\b(?:19|20)\d{2}\b/.test(str)) return null;
    parsed = new Date(str);
  }
  const ts = parsed.getTime();
  if (Number.isNaN(ts)) return null;
  if (ts > now + MAX_FUTURE_MS) return null;
  return parsed.toISOString();
}

function dedupeByUrl(items) {
  const seen = new Set();
  const out = [];
  for (const item of items) {
    if (!item?.url) continue;
    const key = normalizeUrlKey(item.url);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}

function resolveUrl(href, baseUrl) {
  if (!href) return null;
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return null;
  }
}

function makeId(firm, url, title) {
  const hash = crypto
    .createHash("sha256")
    .update(`${firm}|${url || ""}|${title || ""}`)
    .digest("hex")
    .slice(0, 12);
  return `${firm.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${hash}`;
}

function makeContentHash(title, text) {
  return crypto
    .createHash("sha256")
    .update(`${title || ""}|${text || ""}`)
    .digest("hex");
}

async function fetchWithTimeout(url, customUserAgent) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": customUserAgent || USER_AGENT,
        Accept:
          "application/atom+xml,application/rss+xml,application/xml,text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    return await res.text();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Extract JSON-LD articles/news if embedded in the HTML page.
 */
const JSON_LD_ARTICLE_TYPES =
  /\b(?:Article|NewsArticle|Report|BlogPosting|TechArticle|ScholarlyArticle)\b/i;

function extractJsonLdItems($, baseUrl) {
  const pageKey = normalizeUrlKey(String(baseUrl || ""));
  const results = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).text());
      let nodes;
      if (Array.isArray(parsed)) {
        nodes = parsed;
      } else {
        nodes = parsed["@graph"] || [parsed];
      }
      for (const node of nodes) {
        const type = Array.isArray(node["@type"])
          ? node["@type"].join(",")
          : String(node["@type"] || "");
        if (JSON_LD_ARTICLE_TYPES.test(type)) {
          const title = cleanText(node.headline || node.name, 200);
          const url = resolveUrl(
            node.url || node.mainEntityOfPage?.["@id"] || baseUrl,
            baseUrl
          );
          if (title && title.length > 10 && url && normalizeUrlKey(url) !== pageKey) {
            const summary = cleanText(node.description || "");
            results.push({
              title,
              url,
              publishedAt: toIsoDate(node.datePublished || node.dateModified),
              summary,
              fullText: stripHtml(node.description || ""),
            });
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  });
  return results;
}

/**
 * Extract substantive editorial body paragraphs, skipping legal/cookie/nav boilerplate.
 */
function extractBodyParagraphs($, rootSelector = "main, article, body") {
  const boilerplateRe =
    /(cookie|accept all|manage preferences|privacy policy|terms of use|all rights reserved|past performance|not a guarantee|for institutional investors|for financial professionals|stay tuned for insights|subscribe to|sign up for|javascript is disabled|©\s*20\d\d|blackrock, inc\.|member finra|this material is provided)/i;

  const paragraphs = [];
  const seen = new Set();

  $(rootSelector)
    .find("p")
    .each((_, el) => {
      // Skip paragraphs inside nav, header, footer, or modals
      if ($(el).closest("nav, header, footer, [role='dialog'], .modal").length) {
        return;
      }
      const text = stripHtml($(el).text());
      if (text.length < 70) return;
      if (boilerplateRe.test(text)) return;
      if (seen.has(text)) return;
      seen.add(text);
      paragraphs.push(text);
    });

  return paragraphs;
}

/**
 * Source-specific HTML parsers
 */
function parseBlackRockWeekly(html, source) {
  const $ = cheerio.load(html);
  const items = [];

  const pageTitle =
    cleanText($("h1").first().text(), 220) ||
    cleanText($('meta[property="og:title"]').attr("content"), 220);

  // Extract actual editorial body paragraphs instead of generic meta description
  const bodyParagraphs = extractBodyParagraphs($, "main, article, body");
  const fallbackMeta = cleanText(
    $('meta[name="description"]').attr("content") ||
    $('meta[property="og:description"]').attr("content"),
    360
  );

  const summary =
    bodyParagraphs.length > 0
      ? cleanText(bodyParagraphs.slice(0, 2).join(" "), 420)
      : fallbackMeta;
  const fullText =
    bodyParagraphs.length > 0
      ? bodyParagraphs.slice(0, 12).join(" ")
      : fallbackMeta;

  // Try to extract publication date from meta tags, <time>, or visible date line
  let pubDate = toIsoDate(
    $('meta[property="article:published_time"]').attr("content") ||
    $("time").first().attr("datetime") ||
    $("time").first().text()
  );
  if (!pubDate) {
    const validMonths = new Set([
      "jan", "january", "feb", "february", "mar", "march",
      "apr", "april", "may", "jun", "june", "jul", "july",
      "aug", "august", "sep", "september", "oct", "october",
      "nov", "november", "dec", "december",
    ]);
    const pageText = stripHtml($("main").text() || $("body").text());
    for (const match of pageText.matchAll(/\b([A-Za-z]{3,9})\s+\d{1,2},\s+20\d\d\b/g)) {
      if (validMonths.has(match[1].toLowerCase())) {
        pubDate = toIsoDate(match[0]);
        break;
      }
    }
  }

  if (pageTitle && pageTitle.length > 8) {
    items.push({
      title: pageTitle,
      url: source.url,
      publishedAt: pubDate,
      summary,
      fullText,
    });
  }

  return items;
}

function parseBlackRockHub(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $("a[href*='/blackrock-investment-institute/publications/']").each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    const card = $(el).closest("article, div, li, section");
    const heading = cleanText(
      $(el).find("h2, h3, h4").first().text() || $(el).text(),
      200
    );
    const desc = cleanText(card.find("p").first().text(), 320);
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (
      url &&
      heading.length >= 18 &&
      !/read more|view all|learn more|download/i.test(heading)
    ) {
      items.push({
        title: heading,
        url,
        publishedAt: toIsoDate(dateText),
        summary: desc !== heading ? desc : "",
        fullText: `${heading} ${desc}`,
      });
    }
  });

  return items;
}

function parseJpmWeeklyRecap(html, source) {
  const $ = cheerio.load(html);
  const items = [];

  const title =
    cleanText($("h1").first().text(), 200) ||
    cleanText($('meta[property="og:title"]').attr("content"), 200);
  const bodyParagraphs = extractBodyParagraphs($, "main, article, body");
  const fallbackDesc = cleanText(
    $('meta[name="description"]').attr("content") ||
    $('meta[property="og:description"]').attr("content"),
    360
  );
  const summary =
    bodyParagraphs.length > 0
      ? cleanText(bodyParagraphs.slice(0, 2).join(" "), 380)
      : fallbackDesc;
  const fullText =
    bodyParagraphs.length > 0
      ? bodyParagraphs.slice(0, 10).join(" ")
      : fallbackDesc;

  const dateText =
    $("time").first().attr("datetime") ||
    $("time, [class*='date']").first().text();

  if (title && title.length > 8) {
    items.push({
      title,
      url: source.url,
      publishedAt: toIsoDate(dateText),
      summary,
      fullText,
    });
  }

  for (const ld of extractJsonLdItems($, source.url)) {
    items.push(ld);
  }

  return items;
}

function parseMorganStanleyIdeas(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $("a[href^='/ideas/'], a[href^='https://www.morganstanley.com/ideas/']").each(
    (_, el) => {
      const href = $(el).attr("href");
      const url = resolveUrl(href, source.url);
      if (!url || url === source.url || /\/ideas\/?$/.test(url)) return;
      const card = $(el).closest("article, li, div");
      const title = cleanText(
        $(el).find("h2, h3, h4").first().text() || $(el).text(),
        200
      );
      const desc = cleanText(card.find("p").first().text(), 320);
      const dateText =
        card.find("time").first().attr("datetime") ||
        card.find("time, [class*='date']").first().text();

      if (
        title.length >= 18 &&
        !/read more|listen now|view all|explore/i.test(title)
      ) {
        items.push({
          title,
          url,
          publishedAt: toIsoDate(dateText),
          summary: desc !== title ? desc : "",
          fullText: `${title} ${desc}`,
        });
      }
    }
  );

  return items;
}

function parseBlackstoneInsights(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $("a[href*='/insights/publication/'], a[href*='/insights/']").each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    if (
      !url ||
      url === source.url ||
      /\/insights\/?$/.test(url) ||
      /\/insights\/(category|tag|page)\//i.test(url)
    ) {
      return;
    }
    const card = $(el).closest("article, li, div");
    const title = cleanText(
      $(el).find("h2, h3, h4").first().text() || $(el).text(),
      200
    );
    const desc = cleanText(card.find("p").first().text(), 320);
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (
      title.length >= 18 &&
      !/read more|learn more|view all|market views|inside blackstone/i.test(
        title
      )
    ) {
      items.push({
        title,
        url,
        publishedAt: toIsoDate(dateText),
        summary: desc !== title ? desc : "",
        fullText: `${title} ${desc}`,
      });
    }
  });

  return items;
}

function parseApolloDailySpark(html, source) {
  const $ = cheerio.load(html);
  const items = [];

  $(".blog-detail").each((_, el) => {
    const title = cleanText($(el).find("h2, h3").first().text(), 220);
    const href =
      $(el).find("a[href*='/daily-spark/']").first().attr("href") ||
      $(el).find("h2 a, h3 a").first().attr("href");
    const url = resolveUrl(href, source.url);
    if (!title || !url || url === source.url) return;

    const dateMatch = $(el)
      .text()
      .match(
        /(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+202\d/i
      );
    const dateText =
      $(el).find("time").first().attr("datetime") ||
      $(el).find("[class*='date']").first().text() ||
      (dateMatch ? dateMatch[0] : "");

    const desc =
      $(el)
        .find("p")
        .map((__, p) => cleanText($(p).text(), 360))
        .get()
        .find((t) => t.length >= 35 && t !== title) || "";

    items.push({
      title,
      url,
      publishedAt: toIsoDate(dateText),
      summary: desc,
      fullText: `${title} ${desc}`,
    });
  });

  return items;
}

function parseBlackstonePress(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $("a[href*='/news/press/']").each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    if (!url || url === source.url || /\/news\/press\/?$/.test(url)) return;
    const card = $(el).closest("article, li, div");
    const title = cleanText(
      $(el).find("h2, h3, h4").first().text() || $(el).text(),
      220
    );
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (title.length >= 20 && !/read more|view all/i.test(title)) {
      items.push({
        title,
        url,
        publishedAt: toIsoDate(dateText),
        summary: "",
        fullText: title,
      });
    }
  });

  return items;
}

function parseAmdArticles(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $(
    "a[href*='/en/blogs/'], a[href*='/en/developer/resources/technical-articles/']"
  ).each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    if (
      !url ||
      url === source.url ||
      /\/blogs\.html$|\/technical-articles\.html$/i.test(url)
    ) {
      return;
    }
    const card = $(el).closest("article, li, div");
    const title = cleanText(
      $(el).find("h2, h3, h4").first().text() || $(el).text(),
      200
    );
    const desc = cleanText(card.find("p").first().text(), 320);
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (
      title.length >= 18 &&
      !/read more|view all|learn more|subscribe|explore/i.test(title)
    ) {
      items.push({
        title,
        url,
        publishedAt: toIsoDate(dateText),
        summary: desc !== title ? desc : "",
        fullText: `${title} ${desc}`,
      });
    }
  });

  return items;
}

function parseBroadcomAiInfra(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $("a[href*='/company/news/'], a[href*='/blog/']").each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    if (!url || url === source.url || /\/ai-infrastructure\/?$/i.test(url)) {
      return;
    }
    const card = $(el).closest("article, li, div");
    const title = cleanText(
      $(el).find("h2, h3, h4").first().text() || $(el).text(),
      200
    );
    const desc = cleanText(card.find("p").first().text(), 320);
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (
      title.length >= 18 &&
      !/read more|view all|learn more|subscribe/i.test(title)
    ) {
      items.push({
        title,
        url,
        publishedAt: toIsoDate(dateText),
        summary: desc !== title ? desc : "",
        fullText: `${title} ${desc}`,
      });
    }
  });

  return items;
}

function parseMicronBlog(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $("a[href*='/about/blog/']").each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    if (!url || url === source.url || /\/about\/blog\/?$/.test(url)) return;
    const card = $(el).closest("article, li, div");
    const title = cleanText(
      $(el).find("h2, h3, h4").first().text() || $(el).text(),
      200
    );
    const desc = cleanText(card.find("p").first().text(), 320);
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (
      title.length >= 18 &&
      !/read more|view all|learn more|subscribe/i.test(title)
    ) {
      items.push({
        title,
        url,
        publishedAt: toIsoDate(dateText),
        summary: desc !== title ? desc : "",
        fullText: `${title} ${desc}`,
      });
    }
  });

  return items;
}

function parseGoogleResearchBlog(html, source) {
  const $ = cheerio.load(html);
  const items = [...extractJsonLdItems($, source.url)];

  $("a[href*='/blog/']").each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    if (!url || url === source.url || /\/blog\/?$/.test(url)) return;
    if (/\/blog\/(label|page|author)\//i.test(url)) return;
    const card = $(el).closest("article, li, div");
    const title = cleanText(
      $(el).find("h2, h3, h4, span").first().text() || $(el).text(),
      200
    );
    const desc = cleanText(card.find("p").first().text(), 320);
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (
      title.length >= 16 &&
      !/read more|view all|learn more|subscribe|next|previous/i.test(title)
    ) {
      items.push({
        title,
        url,
        publishedAt: toIsoDate(dateText),
        summary: desc !== title ? desc : "",
        fullText: `${title} ${desc}`,
      });
    }
  });

  return items;
}

function parseFidelityArticle(html, source) {
  const $ = cheerio.load(html);
  const title = cleanText(
    $("h1").first().text() ||
      $('meta[property="og:title"]').attr("content") ||
      $("title").first().text(),
    220
  );
  if (!title) return [];

  const metaDesc = cleanText(
    $('meta[name="description"]').attr("content") ||
      $('meta[property="og:description"]').attr("content") ||
      "",
    360
  );
  const bodyParagraphs = $("main p, article p, .scl-flexible-images-with-column p")
    .slice(0, 6)
    .map((_, p) => cleanText($(p).text(), 400))
    .get()
    .filter(Boolean)
    .join(" ");

  const dateText =
    $('meta[property="article:published_time"]').attr("content") ||
    $('meta[name="publish-date"]').attr("content") ||
    $("time").first().attr("datetime") ||
    $("time").first().text();

  const summary = metaDesc || cleanText(bodyParagraphs, 360);
  return [
    {
      title,
      url: source.url,
      publishedAt: toIsoDate(dateText),
      summary,
      fullText: `${title} ${metaDesc} ${bodyParagraphs}`,
    },
  ];
}

function parseFidelityHub(html, source) {
  const $ = cheerio.load(html);
  const items = [];

  $('a[href*="/learning-center/trading-investing/"]').each((_, el) => {
    const href = $(el).attr("href");
    const url = resolveUrl(href, source.url);
    if (!url || url === source.url || /\/overview\/?$/i.test(url)) return;

    const card = $(el).closest("article, li, div");
    const title = cleanText(
      $(el).find("h2, h3, h4, span").first().text() || $(el).text(),
      200
    );
    const desc = cleanText(card.find("p").first().text(), 320);
    const dateText =
      card.find("time").first().attr("datetime") ||
      card.find("time, [class*='date']").first().text();

    if (
      title.length >= 16 &&
      !/read more|view all|learn more|subscribe|overview/i.test(title)
    ) {
      items.push({
        title,
        url,
        publishedAt: toIsoDate(dateText),
        summary: desc !== title ? desc : "",
        fullText: `${title} ${desc}`,
      });
    }
  });

  return items;
}

async function fetchRssSource(source, rssParser) {
  const xml = await fetchWithTimeout(source.url, source.userAgent);
  const feed = await rssParser.parseString(xml);
  const limit = source.maxItems || MAX_ITEMS_PER_SOURCE;
  const rawItems = (feed.items || []).slice(0, limit);

  return rawItems
    .map((entry) => {
      const title = cleanText(entry.title, 220);
      const url = entry.link || entry.enclosure?.url || source.officialPageUrl;

      const fullText = stripHtml(
        entry.content ||
        entry["content:encoded"] ||
        entry.contentSnippet ||
        entry.summary ||
        ""
      );

      const cleanedForDisplay = stripBoilerplate(
        stripHtml(entry.contentSnippet || entry.summary || entry.content || ""),
        source.id
      );
      const summary = cleanText(cleanedForDisplay, 360);

      const publishedAt = toIsoDate(
        entry.isoDate || entry.pubDate || entry.updated
      );
      if (!title || !url) return null;
      return { title, url, publishedAt, summary, fullText };
    })
    .filter(Boolean);
}

async function fetchHtmlSource(source) {
  const html = await fetchWithTimeout(source.url, source.userAgent);
  const parsed = source.parser(html, source);
  return dedupeByUrl(parsed).slice(0, source.maxItems || MAX_ITEMS_PER_SOURCE);
}

function cikFromUrl(url) {
  const match = /CIK(\d{1,10})\.json/i.exec(String(url || ""));
  return match ? match[1] : "";
}

async function fetchSecJsonSource(source) {
  const raw = await fetchWithTimeout(source.url, getSecUserAgent());
  return buildSecItems(JSON.parse(raw), source);
}

function buildSecItems(data, source) {
  const recent = data?.filings?.recent;
  if (!recent || !Array.isArray(recent.form)) return [];

  const cikNumeric = Number(data.cik || cikFromUrl(source.url));
  if (!Number.isFinite(cikNumeric) || cikNumeric <= 0) {
    throw new Error(`Missing CIK for SEC source ${source.id}`);
  }
  const companyName = source.companyName || source.firm;
  const tickerTag = source.ticker ? ` (${source.ticker})` : "";
  const limit = source.maxItems || MAX_ITEMS_PER_SOURCE;
  const items = [];
  for (let i = 0; i < recent.form.length && items.length < limit; i += 1) {
    const form = recent.form[i];
    if (form !== "8-K" && form !== "10-Q" && form !== "10-K") continue;
    const accession = recent.accessionNumber?.[i];
    const primaryDoc = recent.primaryDocument?.[i];
    const filingDate = recent.filingDate?.[i];
    const desc = recent.primaryDocDescription?.[i] || "";
    const itemsCode = recent.items?.[i];
    if (!accession || !primaryDoc) continue;

    const accessionNoDash = accession.replaceAll("-", "");
    const url = `https://www.sec.gov/Archives/edgar/data/${cikNumeric}/${accessionNoDash}/${primaryDoc}`;
    const itemLabel =
      Array.isArray(itemsCode) && itemsCode.length > 0
        ? `Items ${itemsCode.join(", ")}`
        : desc || "Current Report";
    const title = `${companyName}${tickerTag} Form ${form} — ${itemLabel}`;
    const summary = `Official SEC EDGAR filing (${form}) filed by ${companyName} on ${filingDate}. Accession: ${accession}.`;

    items.push({
      title,
      url,
      publishedAt: toIsoDate(filingDate),
      summary,
      fullText: `${title} ${summary}`,
    });
  }
  return items;
}

/**
 * Summary cache & optional Gemini 4 Hydrogen summarizer
 */
async function loadSummaryCache() {
  try {
    const raw = await fs.readFile(CACHE_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function summarizeWithGemini(item, fullText, apiKey, model) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const prompt = [
    "You are an institutional financial research editor.",
    "Write a crisp, factual 2-sentence takeaway (max 50 words total, plain text, no bullet points, no markdown).",
    "Focus on the core market, macro, private equity, or AI infrastructure (datacenters, chips, compute, power) implication.",
    "",
    `Firm: ${item.firm} (${item.series})`,
    `Title: ${item.title}`,
    `Source Text: ${(fullText || item.summary || "").slice(0, 3500)}`,
  ].join("\n");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 140,
        },
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      const safeBody = errBody
        .split(apiKey)
        .join("[redacted]")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 160);
      throw new Error(`Gemini HTTP ${res.status}: ${safeBody}`);
    }

    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? stripHtml(text) : null;
  } finally {
    clearTimeout(timer);
  }
}

function formatErrorMessage(err) {
  return err instanceof Error ? err.message : String(err);
}

function normalizeUrlKey(url) {
  let end = url.length;
  while (end > 0 && url[end - 1] === "/") {
    end -= 1;
  }
  return url.slice(0, end).toLowerCase();
}

async function fetchRawSourceItems(source, rssParser) {
  if (source.type === "rss") return fetchRssSource(source, rssParser);
  if (source.type === "sec_json") return fetchSecJsonSource(source);
  return fetchHtmlSource(source);
}

const CATEGORY_BY_FIRM_TYPE = {
  "Asset Manager": "financial",
  "Investment Bank": "financial",
  "Private Equity": "financial",
  "Venture Capital": "financial",
  "Chip & Infra Builders": "chip_builders",
  "Cloud & AI Labs": "cloud_labs",
  "Infrastructure & Datacenters": "infrastructure",
  Applications: "applications",
};

function getCategoryForFirmType(firmType) {
  return CATEGORY_BY_FIRM_TYPE[firmType] || "other";
}

function buildNormalizedArticle(source, item, classification, summaryCache) {
  const fullText = item.fullText || item.summary;
  const id = makeId(source.firm, item.url, item.title);
  const contentHash = makeContentHash(item.title, fullText);
  const cachedSummary = summaryCache[contentHash]?.summary ?? null;

  return {
    id,
    contentHash,
    firm: source.firm,
    firmType: source.firmType,
    category: getCategoryForFirmType(source.firmType),
    series: source.series,
    sourceId: source.id,
    contentType: source.contentType,
    title: item.title,
    url: item.url,
    publishedAt: item.publishedAt,
    summary: cachedSummary || item.summary,
    summarySource: cachedSummary ? "gemini" : source.type,
    aiLayers: classification.aiLayers,
    isAiRelated: classification.isAiRelated,
    _fullText: fullText,
  };
}

function normalizeSourceItems(source, rawItems, summaryCache) {
  const seenInSource = new Set();
  const items = [];
  let filteredOutCount = 0;

  for (const item of rawItems) {
    const key = normalizeUrlKey(item.url);
    if (seenInSource.has(key)) continue;
    seenInSource.add(key);

    const classification = classifyText(
      item.title,
      item.fullText || item.summary,
      source.defaultLayers || []
    );

    if (source.onlyAi && classification.aiLayers.length === 0) {
      filteredOutCount += 1;
      continue;
    }

    const isRelevant =
      typeof source.filterRelevant !== "function" ||
      source.filterRelevant(item, classification);
    if (!isRelevant) {
      filteredOutCount += 1;
      continue;
    }

    items.push(buildNormalizedArticle(source, item, classification, summaryCache));
  }

  return { items, filteredOutCount };
}

function buildSourceStatusEntry(source, { status, itemCount, filteredOut, error }) {
  return {
    id: source.id,
    firm: source.firm,
    series: source.series,
    type: source.type,
    url: source.url,
    officialPageUrl: source.officialPageUrl || source.url,
    status,
    itemCount,
    filteredOut,
    error,
  };
}

async function syncSource(source, rssParser, summaryCache) {
  try {
    const rawItems = await fetchRawSourceItems(source, rssParser);
    const { items, filteredOutCount } = normalizeSourceItems(
      source,
      rawItems,
      summaryCache
    );

    const isEmpty = items.length === 0;
    const statusEntry = buildSourceStatusEntry(source, {
      status: isEmpty ? "empty" : "ok",
      itemCount: items.length,
      filteredOut: filteredOutCount,
      error: isEmpty
        ? "Fetched successfully but no matching article links were extracted (page may be JS-rendered)."
        : null,
    });

    const filterNote =
      filteredOutCount > 0 ? ` (${filteredOutCount} off-topic filtered)` : "";
    console.log(
      `  [${statusEntry.status.toUpperCase()}] ${source.firm} — ${source.series}: ${items.length} items${filterNote}`
    );
    return { statusEntry, items };
  } catch (err) {
    const message = formatErrorMessage(err);
    const statusEntry = buildSourceStatusEntry(source, {
      status: "error",
      itemCount: 0,
      filteredOut: 0,
      error: message,
    });
    console.log(`  [SKIP] ${source.firm} — ${source.series}: ${message}`);
    return { statusEntry, items: [] };
  }
}

function mergeSourceResults(results) {
  const sourceStatus = [];
  const allItems = [];
  const fullTextById = new Map();
  const globalSeen = new Set();

  for (const { statusEntry, items } of results) {
    sourceStatus.push(statusEntry);
    for (const item of items) {
      const dedupKey = normalizeUrlKey(item.url);
      if (globalSeen.has(dedupKey)) continue;
      globalSeen.add(dedupKey);
      fullTextById.set(item.id, item._fullText);
      delete item._fullText;
      allItems.push(item);
    }
  }

  return { sourceStatus, allItems, fullTextById };
}

async function summarizeSingleItem(item, fullTextById, summaryCache, apiKey, model) {
  // Skip boilerplate SEC filings where structured title/date is already concise
  if (item.contentType === "filing") return "skipped";

  const cached = summaryCache[item.contentHash]?.summary;
  if (cached) {
    item.summary = cached;
    item.summarySource = "gemini";
    return "cached";
  }

  const rawText = fullTextById.get(item.id) || item.summary || "";
  if (rawText.length < 60) return "skipped";

  try {
    const takeaway = await summarizeWithGemini(item, rawText, apiKey, model);
    if (takeaway) {
      item.summary = takeaway;
      item.summarySource = "gemini";
      summaryCache[item.contentHash] = {
        summary: takeaway,
        model,
        cachedAt: new Date().toISOString(),
      };
      console.log(`  [GEMINI] Summarized: ${item.title.slice(0, 70)}`);
    }
    // Gentle pacing for free-tier rate limits
    await new Promise((r) => setTimeout(r, 350));
    return takeaway ? "summarized" : "skipped";
  } catch (err) {
    console.log(
      `  [GEMINI SKIP] "${item.title.slice(0, 50)}": ${formatErrorMessage(err)}`
    );
    // Stop early on auth/model/quota errors to avoid spamming failed requests
    return /400|401|403|404|429/.test(String(err)) ? "abort" : "skipped";
  }
}

const MAX_SUMMARIZE_PER_RUN = 25;

async function runGeminiSummarization(allItems, fullTextById, summaryCache) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  if (!apiKey) {
    console.log(
      "\n[--summarize] GEMINI_API_KEY not found in .env or environment. Skipping Gemini summarization and keeping extracted summaries."
    );
    return;
  }

  console.log(`\n[--summarize] Running Gemini summarization (${model}) with SHA-256 cache...`);
  let geminiSummarizedNow = 0;
  let geminiCacheHits = 0;

  for (const item of allItems) {
    if (geminiSummarizedNow >= MAX_SUMMARIZE_PER_RUN) break;
    const outcome = await summarizeSingleItem(
      item,
      fullTextById,
      summaryCache,
      apiKey,
      model
    );
    if (outcome === "abort") break;
    if (outcome === "cached") geminiCacheHits += 1;
    if (outcome === "summarized") geminiSummarizedNow += 1;
  }

  if (geminiSummarizedNow > 0) {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await writeJsonAtomic(CACHE_FILE, summaryCache);
  }
  console.log(
    `[--summarize] Done: ${geminiSummarizedNow} newly summarized, ${geminiCacheHits} reused from SHA-256 cache.`
  );
}

function pruneOldArticles(items, now = new Date(), retentionDays = RETENTION_DAYS) {
  const cutoffMs = now.getTime() - retentionDays * 24 * 60 * 60 * 1000;
  return items.filter((item) => {
    // Undated items (publishedAt = unknown) age out by when we first saw them.
    const ref = item.publishedAt || item.firstSeenAt;
    if (!ref) return true;
    const ts = new Date(ref).getTime();
    if (Number.isNaN(ts)) return true;
    return ts >= cutoffMs;
  });
}

function computeMomentumPercentages(entry) {
  const total = Number(entry?.total || 0);
  if (total <= 0) {
    return { finPct: 0, chipPct: 0, cloudPct: 0 };
  }
  const fin = Number(entry.fin || 0);
  const chip = Number(entry.chip || 0);
  const finPct = Math.round((fin / total) * 100);
  const chipPct = Math.round((chip / total) * 100);
  const cloudPct = Math.max(0, 100 - finPct - chipPct);
  return { finPct, chipPct, cloudPct };
}

function compareArticlesByDate(a, b) {
  if (a.publishedAt && b.publishedAt) {
    return new Date(b.publishedAt) - new Date(a.publishedAt);
  }
  if (a.publishedAt) return -1;
  if (b.publishedAt) return 1;
  const seenDiff = new Date(b.firstSeenAt || 0) - new Date(a.firstSeenAt || 0);
  if (seenDiff) return seenDiff;
  return a.firm.localeCompare(b.firm);
}

async function writeJsonAtomic(file, data) {
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
  try {
    await fs.rename(tmp, file);
  } catch (err) {
    await fs.rm(tmp, { force: true });
    throw err;
  }
}

async function loadPreviousArticles(file = OUTPUT_FILE) {
  try {
    const data = JSON.parse(await fs.readFile(file, "utf8"));
    return Array.isArray(data.items) ? data.items : [];
  } catch {
    return [];
  }
}

/**
 * Merge freshly fetched items with previously stored history.
 * - Fresh items win (by id, then by normalized URL) and inherit firstSeenAt.
 * - Previous items are kept for every still-configured source, except
 *   latestOnly sources that fetched successfully this run (only the newest issue stays).
 */
function mergeWithHistory(freshItems, previousItems, sourceStatus, sources = SOURCES, now = new Date()) {
  const nowIso = now.toISOString();
  const configured = new Map(sources.map((s) => [s.id, s]));
  const okIds = new Set(sourceStatus.filter((s) => s.status === "ok").map((s) => s.id));
  const prevById = new Map(previousItems.map((p) => [p.id, p]));

  const seenIds = new Set();
  const seenUrls = new Set();
  const merged = [];
  const add = (item) => {
    const urlKey = item.url ? normalizeUrlKey(item.url) : null;
    if (seenIds.has(item.id) || (urlKey && seenUrls.has(urlKey))) return;
    seenIds.add(item.id);
    if (urlKey) seenUrls.add(urlKey);
    merged.push(item);
  };

  for (const item of freshItems) {
    add({ ...item, firstSeenAt: prevById.get(item.id)?.firstSeenAt || nowIso });
  }

  let retained = 0;
  for (const prev of previousItems) {
    const source = configured.get(prev.sourceId);
    if (!source) continue;
    if (source.latestOnly && okIds.has(source.id)) continue;
    const before = merged.length;
    add({
      ...prev,
      category: getCategoryForFirmType(source.firmType),
      firstSeenAt: prev.firstSeenAt || prev.publishedAt || nowIso,
    });
    if (merged.length > before) retained += 1;
  }

  return { items: merged, retainedCount: retained };
}

function computeSummaryStats(allItems) {
  const byFirm = {};
  const byAiLayer = {
    Datacenters: 0,
    "Chip Development": 0,
    Compute: 0,
    Power: 0,
  };
  let aiRelatedCount = 0;

  for (const item of allItems) {
    byFirm[item.firm] = (byFirm[item.firm] || 0) + 1;
    if (item.isAiRelated) aiRelatedCount += 1;
    for (const layer of item.aiLayers) {
      byAiLayer[layer] = (byAiLayer[layer] || 0) + 1;
    }
  }

  return {
    totalItems: allItems.length,
    aiRelatedCount,
    byFirm,
    byAiLayer,
  };
}

/**
 * Automated SEC EDGAR XBRL Company Facts CapEx & Revenue Pull.
 * Zero-cost official 10-K / 10-Q financial metrics synced alongside articles.json.
 */
const XBRL_CAPEX_ISSUERS = [
  { ticker: "AMZN", name: "Amazon / AWS", entityId: "amazon", cik: "0001018724", layer: "infrastructure", group: "hyperscaler" },
  { ticker: "GOOGL", name: "Alphabet / Google", entityId: "alphabet", cik: "0001652044", layer: "infrastructure", group: "hyperscaler" },
  { ticker: "MSFT", name: "Microsoft", entityId: "microsoft", cik: "0000789019", layer: "infrastructure", group: "hyperscaler" },
  { ticker: "META", name: "Meta Platforms", entityId: "meta", cik: "0001326801", layer: "infrastructure", group: "hyperscaler" },
  { ticker: "ORCL", name: "Oracle", entityId: "oracle", cik: "0001341439", layer: "infrastructure", group: "hyperscaler" },
  { ticker: "EQIX", name: "Equinix", entityId: "equinix-dlr", cik: "0001101239", layer: "infrastructure", group: "datacenter" },
  { ticker: "DLR", name: "Digital Realty", entityId: "equinix-dlr", cik: "0001297996", layer: "infrastructure", group: "datacenter" },
  { ticker: "VRT", name: "Vertiv Holdings", entityId: "vertiv", cik: "0001674101", layer: "infrastructure", group: "datacenter" },
  { ticker: "CEG", name: "Constellation Energy", entityId: "constellation-vistra", cik: "0001868275", layer: "infrastructure", group: "power" },
  { ticker: "MU", name: "Micron Technology", entityId: "micron", cik: "0000723125", layer: "chip", group: "silicon" },
  { ticker: "INTC", name: "Intel", entityId: "intel", cik: "0000050863", layer: "chip", group: "silicon" },
  { ticker: "NVDA", name: "NVIDIA", entityId: "nvidia", cik: "0001045810", layer: "chip", group: "silicon" },
  { ticker: "AMD", name: "AMD", entityId: "amd", cik: "0000002488", layer: "chip", group: "silicon" },
  { ticker: "AVGO", name: "Broadcom", entityId: "broadcom", cik: "0001730168", layer: "chip", group: "silicon" },
  { ticker: "CRM", name: "Salesforce", entityId: "salesforce", cik: "0001108524", layer: "application", group: "enterprise" },
  { ticker: "PLTR", name: "Palantir", entityId: "palantir", cik: "0001321655", layer: "application", group: "enterprise" },
];

const XBRL_CAPEX_TAGS = [
  "PaymentsToAcquirePropertyPlantAndEquipment",
  "PaymentsToAcquireProductiveAssets",
  "PaymentsToDevelopRealEstateAssets",
];

const XBRL_REVENUE_TAGS = [
  "RevenueFromContractWithCustomerExcludingAssessedTax",
  "Revenues",
  "SalesRevenueNet",
];

function dedupeXbrlFacts(entries) {
  const byRange = new Map();
  for (const row of entries) {
    if (!row || (row.form !== "10-K" && row.form !== "10-Q")) continue;
    if (!row.start || !row.end || typeof row.val !== "number" || !Number.isFinite(row.val)) continue;
    const startMs = Date.parse(row.start);
    const endMs = Date.parse(row.end);
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) continue;
    const durationDays = Math.round((endMs - startMs) / 86400000);
    const key = `${row.start}|${row.end}`;
    const existing = byRange.get(key);
    if (!existing || String(row.filed || "") >= String(existing.filed || "")) {
      byRange.set(key, {
        start: row.start,
        end: row.end,
        val: Math.abs(row.val),
        form: row.form,
        fy: row.fy || null,
        fp: row.fp || null,
        filed: row.filed || null,
        durationDays,
      });
    }
  }
  return [...byRange.values()].sort((a, b) => a.end.localeCompare(b.end));
}

function pickBestXbrlSeries(gaap, tagList) {
  let best = { tag: null, rows: [], latestEnd: "" };
  for (const tag of tagList) {
    const raw = gaap?.[tag]?.units?.USD;
    if (!Array.isArray(raw) || raw.length === 0) continue;
    const rows = dedupeXbrlFacts(raw);
    if (rows.length === 0) continue;
    const latestEnd = rows[rows.length - 1].end;
    if (!best.tag || latestEnd > best.latestEnd) {
      best = { tag, rows, latestEnd };
    }
  }
  return best;
}

function formatXbrlPeriodLabel(row) {
  const months = Math.max(1, Math.round(row.durationDays / 30.4));
  const endDate = new Date(`${row.end}T00:00:00Z`);
  const endStr = Number.isNaN(endDate.getTime())
    ? row.end
    : endDate.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  if (months >= 11) {
    return row.form === "10-K"
      ? `FY ended ${endStr} (${row.form})`
      : `TTM ended ${endStr} (${row.form})`;
  }
  return `${months}M ended ${endStr} (${row.form})`;
}

function extractAnnualCapexByYear(gaap, primaryRows, annualizedCapexB, periodEnd) {
  const MIN_YEAR = 2020;
  const byYear = {};

  const recordFullYears = (rows, prefer10KOnly) => {
    const fullYears = rows.filter((r) => {
      if (r.durationDays < 340 || r.durationDays > 385) return false;
      if (prefer10KOnly && r.form !== "10-K") return false;
      return true;
    });
    for (const r of fullYears) {
      const yr = r.end.slice(0, 4);
      const yrNum = Number.parseInt(yr, 10);
      if (!Number.isFinite(yrNum) || yrNum < MIN_YEAR) continue;
      if (byYear[yr] === undefined) {
        byYear[yr] = {
          valB: Number((r.val / 1e9).toFixed(2)),
          end: r.end,
          form: r.form,
        };
      } else if (r.end > byYear[yr].end || (r.end === byYear[yr].end && r.form === "10-K")) {
        byYear[yr] = {
          valB: Number((r.val / 1e9).toFixed(2)),
          end: r.end,
          form: r.form,
        };
      }
    }
  };

  // Pass 1: 10-K full fiscal years from primary tag
  recordFullYears(primaryRows, true);

  // Pass 2: Backfill earlier missing years from secondary XBRL CapEx tags (10-K only)
  for (const tag of XBRL_CAPEX_TAGS) {
    const raw = gaap?.[tag]?.units?.USD;
    if (!Array.isArray(raw) || raw.length === 0) continue;
    const altRows = dedupeXbrlFacts(raw);
    const full10K = altRows.filter(
      (r) => r.form === "10-K" && r.durationDays >= 340 && r.durationDays <= 385
    );
    for (const r of full10K) {
      const yr = r.end.slice(0, 4);
      const yrNum = Number.parseInt(yr, 10);
      if (!Number.isFinite(yrNum) || yrNum < MIN_YEAR) continue;
      if (byYear[yr] === undefined) {
        byYear[yr] = {
          valB: Number((r.val / 1e9).toFixed(2)),
          end: r.end,
          form: r.form,
        };
      }
    }
  }

  // Pass 3: Include latest TTM / annualized figure for the newest calendar year if no newer 10-K exists
  if (typeof annualizedCapexB === "number" && periodEnd) {
    const latestYr = periodEnd.slice(0, 4);
    const latestYrNum = Number.parseInt(latestYr, 10);
    if (Number.isFinite(latestYrNum) && latestYrNum >= MIN_YEAR) {
      if (!byYear[latestYr] || periodEnd > byYear[latestYr].end) {
        byYear[latestYr] = {
          valB: annualizedCapexB,
          end: periodEnd,
          form: byYear[latestYr]?.form === "10-K" && periodEnd <= byYear[latestYr].end ? "10-K" : "TTM",
        };
      }
    }
  }

  const out = {};
  for (const yr of Object.keys(byYear).sort()) {
    out[yr] = byYear[yr].valB;
  }
  return out;
}

function extractXbrlCapexMetrics(companyFacts, issuer) {
  const gaap = companyFacts?.facts?.["us-gaap"] || {};
  const capexSeries = pickBestXbrlSeries(gaap, XBRL_CAPEX_TAGS);
  const revSeries = pickBestXbrlSeries(gaap, XBRL_REVENUE_TAGS);

  if (!capexSeries.tag || capexSeries.rows.length === 0) {
    return null;
  }

  const rows = capexSeries.rows;
  const fullYears = rows.filter((r) => r.durationDays >= 340 && r.durationDays <= 385);
  const latestFy = fullYears.length > 0 ? fullYears[fullYears.length - 1] : null;
  const prevFy = fullYears.length > 1 ? fullYears[fullYears.length - 2] : null;

  const interimsAfterFy = rows.filter(
    (r) =>
      r.durationDays >= 75 &&
      r.durationDays <= 295 &&
      (!latestFy || r.end > latestFy.end)
  );
  // Prefer the longest YTD span on the newest end date
  let latestInterim = null;
  if (interimsAfterFy.length > 0) {
    const maxEnd = interimsAfterFy[interimsAfterFy.length - 1].end;
    const onMaxEnd = interimsAfterFy.filter((r) => r.end === maxEnd);
    onMaxEnd.sort((a, b) => b.durationDays - a.durationDays);
    latestInterim = onMaxEnd[0];
  }

  const latestPeriod = latestInterim || latestFy || rows[rows.length - 1];
  const latestMonths = Math.max(1, Math.round(latestPeriod.durationDays / 30.4));

  // Find matching prior-year period (~1 year earlier with same duration) for true YoY & TTM
  const latestEndMs = Date.parse(latestPeriod.end);
  const priorMatch = rows.find((r) => {
    const endDiffDays = Math.abs((latestEndMs - Date.parse(r.end)) / 86400000 - 365);
    const durDiffDays = Math.abs(r.durationDays - latestPeriod.durationDays);
    return endDiffDays <= 20 && durDiffDays <= 15;
  });

  let annualizedCapexB = null;
  let method = "annualized";
  if (latestInterim && latestFy && priorMatch && latestInterim.durationDays < 330) {
    // True Trailing 12 Months: Latest FY + Current YTD - Prior Year Same YTD
    const ttmUsd = latestFy.val + latestInterim.val - priorMatch.val;
    if (ttmUsd > 0) {
      annualizedCapexB = Number((ttmUsd / 1e9).toFixed(2));
      method = "ttm";
    }
  }
  if (annualizedCapexB === null) {
    const runRateUsd =
      latestPeriod.durationDays >= 340
        ? latestPeriod.val
        : latestPeriod.val * (12 / latestMonths);
    annualizedCapexB = Number((runRateUsd / 1e9).toFixed(2));
    method = latestPeriod.durationDays >= 340 ? "fy" : "annualized";
  }

  let yoyGrowthPct = null;
  if (priorMatch && priorMatch.val > 0) {
    yoyGrowthPct = Math.round(((latestPeriod.val - priorMatch.val) / priorMatch.val) * 100);
  } else if (latestFy && prevFy && prevFy.val > 0) {
    yoyGrowthPct = Math.round(((latestFy.val - prevFy.val) / prevFy.val) * 100);
  }

  // Revenue snapshot (latest FY or annualized)
  let latestFyRevenueB = null;
  if (revSeries.rows.length > 0) {
    const revFys = revSeries.rows.filter((r) => r.durationDays >= 340 && r.durationDays <= 385);
    if (revFys.length > 0) {
      latestFyRevenueB = Number((revFys[revFys.length - 1].val / 1e9).toFixed(2));
    }
  }

  const capexByYear = extractAnnualCapexByYear(
    gaap,
    rows,
    annualizedCapexB,
    latestPeriod.end
  );

  const cikNum = Number.parseInt(issuer.cik, 10);
  return {
    ticker: issuer.ticker,
    name: issuer.name,
    entityId: issuer.entityId,
    cik: issuer.cik,
    layer: issuer.layer,
    group: issuer.group,
    xbrlTag: capexSeries.tag,
    periodLabel: formatXbrlPeriodLabel(latestPeriod),
    periodEnd: latestPeriod.end,
    form: latestPeriod.form,
    filedAt: latestPeriod.filed,
    latestPeriodCapexB: Number((latestPeriod.val / 1e9).toFixed(2)),
    latestFyCapexB: latestFy ? Number((latestFy.val / 1e9).toFixed(2)) : null,
    annualizedCapexB,
    annualizedMethod: method,
    yoyGrowthPct,
    latestFyRevenueB,
    capexByYear,
    secUrl: `https://www.sec.gov/edgar/browse/?CIK=${String(cikNum).padStart(10, "0")}`,
  };
}

async function loadPreviousCapexMetrics() {
  try {
    const raw = await fs.readFile(CAPEX_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.issuers) ? parsed.issuers : [];
  } catch {
    return [];
  }
}

async function syncXbrlCapexMetrics() {
  const prevIssuers = await loadPreviousCapexMetrics();
  const prevByTicker = new Map(prevIssuers.map((i) => [i.ticker, i]));
  const secUserAgent = getSecUserAgent();
  const issuers = [];

  console.log(`\nSyncing SEC EDGAR XBRL CapEx for ${XBRL_CAPEX_ISSUERS.length} public issuers...`);
  for (const issuer of XBRL_CAPEX_ISSUERS) {
    try {
      const url = `https://data.sec.gov/api/xbrl/companyfacts/CIK${issuer.cik}.json`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": secUserAgent,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const extracted = extractXbrlCapexMetrics(json, issuer);
      if (extracted) {
        issuers.push(extracted);
      } else if (prevByTicker.has(issuer.ticker)) {
        issuers.push(prevByTicker.get(issuer.ticker));
      }
    } catch (err) {
      console.warn(`[XBRL] ${issuer.ticker} fallback (${err.message})`);
      if (prevByTicker.has(issuer.ticker)) {
        issuers.push(prevByTicker.get(issuer.ticker));
      }
    }
    await new Promise((r) => setTimeout(r, 140));
  }

  const byLayerB = { chip: 0, infrastructure: 0, software: 0, application: 0 };
  let hyperscalerCapexB = 0;
  const yearSet = new Set();

  for (const row of issuers) {
    if (typeof row.annualizedCapexB === "number") {
      byLayerB[row.layer] = Number(((byLayerB[row.layer] || 0) + row.annualizedCapexB).toFixed(2));
      if (row.group === "hyperscaler") {
        hyperscalerCapexB = Number((hyperscalerCapexB + row.annualizedCapexB).toFixed(2));
      }
    }
    if (row.capexByYear && typeof row.capexByYear === "object") {
      for (const yr of Object.keys(row.capexByYear)) {
        yearSet.add(yr);
      }
    }
  }

  const historicalYears = [...yearSet].sort();
  const annualTotalsByYear = {};
  for (const yr of historicalYears) {
    let hyperscalerB = 0;
    let datacenterPowerB = 0;
    let totalTrackedB = 0;
    for (const row of issuers) {
      const val = row.capexByYear?.[yr];
      if (typeof val !== "number") continue;
      totalTrackedB += val;
      if (row.group === "hyperscaler") hyperscalerB += val;
      if (row.group === "datacenter" || row.group === "power") datacenterPowerB += val;
    }
    annualTotalsByYear[yr] = {
      hyperscalerB: Number(hyperscalerB.toFixed(2)),
      datacenterPowerB: Number(datacenterPowerB.toFixed(2)),
      infraTotalB: Number((hyperscalerB + datacenterPowerB).toFixed(2)),
      totalTrackedB: Number(totalTrackedB.toFixed(2)),
    };
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    source: "SEC EDGAR XBRL Company Facts API (10-K / 10-Q)",
    hyperscalerAnnualizedCapexB: hyperscalerCapexB,
    byLayerAnnualizedCapexB: byLayerB,
    historicalYears,
    annualTotalsByYear,
    issuers,
  };

  if (issuers.length > 0) {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await writeJsonAtomic(CAPEX_FILE, payload);
    console.log(
      `Wrote SEC XBRL CapEx for ${issuers.length} issuers to ${CAPEX_FILE} (Big-5 Hyperscalers: $${hyperscalerCapexB}B annualized/TTM)`
    );
  }
  return payload;
}

async function main() {
  await loadDotEnv();
  const summaryCache = await loadSummaryCache();
  const previousItems = await loadPreviousArticles();
  const rssParser = new Parser();

  console.log(`Syncing ${SOURCES.length} official sources...`);

  const results = await Promise.all(
    SOURCES.map((source) => syncSource(source, rssParser, summaryCache))
  );

  const { sourceStatus, allItems: freshItems, fullTextById } = mergeSourceResults(results);

  // Guard on *fresh* items so retained history can't mask a broken sync.
  if (freshItems.length < MIN_TOTAL_ITEMS) {
    throw new Error(
      `Health guard failed: fetched ${freshItems.length} fresh items (minimum required: ${MIN_TOTAL_ITEMS}). Refusing to overwrite ${OUTPUT_FILE}.`
    );
  }

  const { items: mergedItems } = mergeWithHistory(freshItems, previousItems, sourceStatus);
  const allItems = pruneOldArticles(mergedItems);
  const prunedCount = mergedItems.length - allItems.length;
  if (prunedCount > 0) {
    console.log(`\nPruned ${prunedCount} articles older than ${RETENTION_DAYS} days.`);
  }
  const retainedBySource = new Map();
  const freshIds = new Set(freshItems.map((i) => i.id));
  for (const item of allItems) {
    if (!freshIds.has(item.id)) {
      retainedBySource.set(item.sourceId, (retainedBySource.get(item.sourceId) || 0) + 1);
    }
  }
  for (const s of sourceStatus) s.retainedCount = retainedBySource.get(s.id) || 0;
  const retainedTotal = [...retainedBySource.values()].reduce((a, b) => a + b, 0);
  console.log(`Kept ${allItems.length - retainedTotal} fresh + ${retainedTotal} retained historical items.`);

  // Optional Gemini summarization step (--summarize) with SHA-256 caching
  if (ENABLE_SUMMARIZE) {
    await runGeminiSummarization(allItems, fullTextById, summaryCache);
  }

  // Sort newest first; undated items go after dated ones
  allItems.sort(compareArticlesByDate);

  const summary = computeSummaryStats(allItems);
  const generatedAt = new Date().toISOString();

  const payload = {
    generatedAt,
    summary,
    sourceStatus,
    items: allItems,
  };

  const statusPayload = {
    generatedAt,
    summary,
    sourceStatus,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await writeJsonAtomic(OUTPUT_FILE, payload);
  await writeJsonAtomic(STATUS_FILE, statusPayload);

  console.log(`\nWrote ${allItems.length} total items to ${OUTPUT_FILE}`);
  console.log(`Wrote sync status to ${STATUS_FILE}`);
  console.log(`AI-related items: ${summary.aiRelatedCount}`);
  console.log("By Firm:", summary.byFirm);
  console.log("By AI Layer:", summary.byAiLayer);

  await syncXbrlCapexMetrics();
}

export {
  SOURCES,
  RETENTION_DAYS,
  MAX_ITEMS_PER_SOURCE,
  MIN_TOTAL_ITEMS,
  classifyText,
  normalizeSourceItems,
  normalizeUrlKey,
  mergeSourceResults,
  pruneOldArticles,
  computeMomentumPercentages,
  getCategoryForFirmType,
  toIsoDate,
  dedupeByUrl,
  extractJsonLdItems,
  buildSecItems,
  mergeWithHistory,
  getSecUserAgent,
  writeJsonAtomic,
  XBRL_CAPEX_ISSUERS,
  extractXbrlCapexMetrics,
  syncXbrlCapexMetrics,
};

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  try {
    await main();
  } catch (err) {
    console.error("Fatal sync error:", err);
    process.exit(1);
  }
}
