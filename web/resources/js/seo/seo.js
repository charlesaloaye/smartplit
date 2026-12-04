import { SITE_URL, SITE_NAME, DEFAULT_IMAGE, TWITTER_HANDLE } from "./site.js";
import { GUIDES, AUTHOR } from "../content/guides.js";
import { PLATFORMS } from "../content/platforms.js";
import { platformFaq } from "../content/platformFaq.js";

const abs = (path) => SITE_URL + (path === "/" ? "/" : path);

const ORGANIZATION = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/favicon.svg`,
  founder: { "@type": "Person", name: AUTHOR.name, jobTitle: "Senior software engineer" },
};

const APP = {
  "@type": "SoftwareApplication",
  "@id": `${SITE_URL}/#app`,
  name: SITE_NAME,
  applicationCategory: "MultimediaApplication",
  operatingSystem: "Web",
  url: `${SITE_URL}/`,
  description:
    "Download social videos, split them into short clips, make reaction videos, go live on several platforms and auto-post with titles written for you.",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD", name: "Free plan" },
  publisher: { "@id": `${SITE_URL}/#organization` },
};

// FAQ text exactly as it appears on each page
const PAGE_FAQ = {
  Main: [
    [
      "Do I need an account?",
      "You can inspect links without one. Sign in to split videos, track jobs and keep your clip history.",
    ],
    [
      "Do you remove watermarks?",
      "No. When a source offers a version without a watermark, we show it as an option. We never edit watermarks out.",
    ],
    [
      "How long are my files kept?",
      "Temporary files are deleted automatically after your plan's retention period. You can remove them sooner from your dashboard.",
    ],
  ],
  PublicDownloader: [
    ["Is it free?", "Yes. The Free plan includes a daily download allowance. Premium raises it."],
    [
      "Can I download private videos?",
      "No. Only public media the source makes accessible. Private, sign-in-only or protected media is not supported.",
    ],
    [
      "Do you keep my files?",
      "Files are deleted automatically after your plan's retention period. You can remove them sooner from your dashboard.",
    ],
  ],
  PublicPricing: [
    [
      "Can I cancel any time?",
      "Yes. Premium stays active until the end of the period you paid for, then you move back to Free.",
    ],
    [
      "How do processing minutes work?",
      "Splitting and analysing video uses processing minutes based on the length of the video. Your balance is always shown in your dashboard.",
    ],
  ],
};

const faqLd = (pairs) => ({
  "@type": "FAQPage",
  mainEntity: pairs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
});

const crumbs = (items) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: abs(path) })),
});

/**
 * Everything a search engine or social network reads for one URL.
 * Returns null for a dynamic URL whose item does not exist (the page shows 404).
 */
export function getSeo(screen, params = {}, pathname = screen.path) {
  let title = screen.title || SITE_NAME;
  let description = screen.description || "";
  let type = "website";
  const graph = [];

  if (screen.stem === "GuideArticle") {
    const g = GUIDES.find((x) => x.slug === params.slug);
    if (!g) return null;
    title = `${g.seoTitle || g.title} | SmartSplit`;
    description = g.description;
    type = "article";
    graph.push(
      {
        "@type": "Article",
        headline: g.title,
        description: g.description,
        datePublished: g.date,
        dateModified: g.date,
        author: { "@type": "Person", name: AUTHOR.name },
        publisher: { "@id": `${SITE_URL}/#organization` },
        mainEntityOfPage: abs(pathname),
        image: abs(DEFAULT_IMAGE),
        articleSection: g.category,
      },
      crumbs([
        ["Home", "/"],
        ["Guides", "/guides"],
        [g.title, pathname],
      ]),
      faqLd(g.faq.map((f) => [f.q, f.a])),
      ORGANIZATION,
    );
  } else if (screen.stem === "PlatformDownloader") {
    const p = PLATFORMS.find((x) => x.slug === params.platform);
    if (!p) return null;
    title = `${p.name} Video Downloader: Free, HD, Paste a Link | SmartSplit`;
    description = `Download ${p.content} from ${p.name} in HD for free. Paste a link and SmartSplit detects ${p.name} instantly, then split, react and post in one place.`;
    graph.push(
      crumbs([
        ["Home", "/"],
        ["Platforms", "/platforms"],
        [`${p.name} downloader`, pathname],
      ]),
      faqLd(platformFaq(p).map((f) => [f.q, f.a])),
      APP,
      ORGANIZATION,
    );
  } else if (screen.stem === "Main") {
    graph.push(
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      ORGANIZATION,
      APP,
      faqLd(PAGE_FAQ.Main),
    );
  } else if (screen.stem === "Guides") {
    graph.push(
      {
        "@type": "CollectionPage",
        name: "SmartSplit Guides",
        url: abs(pathname),
        hasPart: GUIDES.map((g) => ({
          "@type": "Article",
          headline: g.title,
          url: abs(`/guides/${g.slug}`),
          datePublished: g.date,
        })),
      },
      crumbs([
        ["Home", "/"],
        ["Guides", "/guides"],
      ]),
    );
  } else if (screen.stem === "About") {
    graph.push({ "@type": "AboutPage", name: "About SmartSplit", url: abs(pathname) }, ORGANIZATION);
  } else if (screen.stem === "Contact") {
    graph.push({ "@type": "ContactPage", name: "Contact SmartSplit", url: abs(pathname) }, ORGANIZATION);
  } else if (PAGE_FAQ[screen.stem]) {
    graph.push(
      faqLd(PAGE_FAQ[screen.stem]),
      crumbs([
        ["Home", "/"],
        [screen.label, pathname],
      ]),
    );
    if (screen.stem === "PublicPricing") graph.push(APP);
  } else if (screen.index !== false) {
    graph.push(
      crumbs([
        ["Home", "/"],
        [screen.label, pathname],
      ]),
    );
  }

  return {
    title,
    description,
    canonical: abs(pathname),
    robots: screen.index === false ? "noindex, nofollow" : "index, follow, max-image-preview:large",
    type,
    image: abs(DEFAULT_IMAGE),
    jsonLd: graph.length ? { "@context": "https://schema.org", "@graph": graph } : null,
  };
}

/** Tags for the pre-rendered HTML <head>. */
export function headTags(seo) {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const tags = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<meta name="robots" content="${seo.robots}" />`,
    `<link rel="canonical" href="${esc(seo.canonical)}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:type" content="${seo.type}" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:url" content="${esc(seo.canonical)}" />`,
    `<meta property="og:image" content="${esc(seo.image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
    `<meta name="twitter:image" content="${esc(seo.image)}" />`,
  ];
  if (TWITTER_HANDLE) tags.push(`<meta name="twitter:site" content="${esc(TWITTER_HANDLE)}" />`);
  if (seo.jsonLd)
    tags.push(
      `<script type="application/ld+json" id="ld-json">${JSON.stringify(seo.jsonLd).replace(/</g, "\\u003c")}</script>`,
    );
  return tags.join("\n    ");
}

/** Keep the browser <head> in sync when moving between pages. */
export function applySeo(seo) {
  if (typeof document === "undefined" || !seo) return;
  document.title = seo.title;
  const setMeta = (attr, key, value) => {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attr, key);
      document.head.appendChild(el);
    }
    el.setAttribute("content", value);
  };
  setMeta("name", "description", seo.description);
  setMeta("name", "robots", seo.robots);
  setMeta("property", "og:type", seo.type);
  setMeta("property", "og:title", seo.title);
  setMeta("property", "og:description", seo.description);
  setMeta("property", "og:url", seo.canonical);
  setMeta("property", "og:image", seo.image);
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", seo.title);
  setMeta("name", "twitter:description", seo.description);
  setMeta("name", "twitter:image", seo.image);

  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement("link");
    canonical.setAttribute("rel", "canonical");
    document.head.appendChild(canonical);
  }
  canonical.setAttribute("href", seo.canonical);

  let ld = document.getElementById("ld-json");
  if (seo.jsonLd) {
    if (!ld) {
      ld = document.createElement("script");
      ld.type = "application/ld+json";
      ld.id = "ld-json";
      document.head.appendChild(ld);
    }
    ld.textContent = JSON.stringify(seo.jsonLd);
  } else if (ld) {
    ld.remove();
  }
}
