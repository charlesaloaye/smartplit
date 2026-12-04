import { lazy } from "react";
import { GUIDES } from "./content/guides.js";
import { PLATFORMS } from "./content/platforms.js";

/**
 * Every screen in the app.
 *
 * path        URL pattern (React Router syntax)
 * stem        original design name, used to resolve links between screens
 * page/mobile desktop page, and the phone design shown on small screens (optional)
 * title/description  search result title and snippet
 * index       false keeps the page out of search engines (app, admin, account)
 * param/items dynamic pages: which URL param they use and every valid value
 */
const load = (fn) => lazy(fn);

export const SCREENS = [
  // ---------- Public website (indexed) ----------
  {
    group: "Public website",
    label: "Homepage",
    path: "/",
    stem: "Main",
    bg: "#F7F8F7",
    title: "SmartSplit: Social Video Downloader, Clip Maker and Live Studio",
    description:
      "Download videos from TikTok, Instagram, YouTube and more, split them into short clips, make reactions, go live everywhere and auto-post. Free to start.",
    page: load(() => import("./pages/HomePage.jsx")),
  },
  {
    group: "Public website",
    label: "Downloader",
    path: "/downloader",
    stem: "PublicDownloader",
    bg: "#F7F8F7",
    title: "Free Social Media Video Downloader in HD | SmartSplit",
    description:
      "Paste a link and SmartSplit detects the platform instantly. Save MP4 in HD or MP3 audio from TikTok, Instagram, YouTube, Facebook, X and more.",
    page: load(() => import("./pages/PublicDownloaderPage.jsx")),
  },
  {
    group: "Public website",
    label: "SmartSplit Studio",
    path: "/smartsplit",
    stem: "PublicSmartSplit",
    bg: "#F7F8F7",
    title: "Split Long Videos into Short Clips Automatically | SmartSplit Studio",
    description:
      "Turn one long video into a week of short posts. Split by length or by scene and pause, get catchy titles for every clip and post everywhere.",
    page: load(() => import("./pages/PublicSmartSplitPage.jsx")),
  },
  {
    group: "Public website",
    label: "Platforms",
    path: "/platforms",
    stem: "PublicPlatforms",
    bg: "#F7F8F7",
    title: "Supported Platforms for Downloading, Posting and Live | SmartSplit",
    description:
      "See what SmartSplit supports on TikTok, Instagram, YouTube, Facebook, X, Snapchat, Pinterest, LinkedIn, Threads, Reddit and Vimeo.",
    page: load(() => import("./pages/PublicPlatformsPage.jsx")),
  },
  {
    group: "Public website",
    label: "Pricing",
    path: "/pricing",
    stem: "PublicPricing",
    bg: "#F7F8F7",
    title: "Pricing: Free and Premium Plans | SmartSplit",
    description:
      "Start free with daily downloads and clipping. Upgrade to Premium for bigger files, more processing minutes, scheduling and auto-posting.",
    page: load(() => import("./pages/PublicPricingPage.jsx")),
  },
  {
    group: "Public website",
    label: "Comparisons",
    path: "/vs/:competitor",
    param: "competitor",
    stem: "Comparison",
    bg: "#F1F5F2",
    items: ["opus-clip", "repurpose-io", "restream", "the-creator-stack", "cloud-storage"],
    title: "SmartSplit vs Competitors: Compare Features, Pricing and Value",
    description:
      "Compare SmartSplit with Opus Clip, Repurpose.io, Restream, and the 4-app creator stack. Replace 4 subscriptions for $9.99/mo.",
    page: load(() => import("./pages/ComparisonPage.jsx")),
  },
  {
    group: "Public website",
    label: "The Creator Stack vs SmartSplit",
    path: "/vs/the-creator-stack",
    stem: "ComparisonCreatorStack",
    bg: "#F1F5F2",
    title: "Replace the $89/mo 4-App Creator Stack | SmartSplit",
    description:
      "Stop paying for Opus Clip, Restream, Buffer, and CapCut separately. Get all four in SmartSplit for $9.99/month.",
    page: load(() => import("./pages/ComparisonPage.jsx")),
  },
  {
    group: "Public website",
    label: "Guides",
    path: "/guides",
    stem: "Guides",
    bg: "#F7F8F7",
    title: "Guides: Downloading, Clipping, Reactions and Going Live | SmartSplit",
    description:
      "Step-by-step guides to download videos, split them into clips, make reaction videos, go live on several platforms and write titles that get watched.",
    page: load(() => import("./pages/GuidesPage.jsx")),
  },
  {
    group: "Public website",
    label: "Guide article",
    path: "/guides/:slug",
    param: "slug",
    stem: "GuideArticle",
    bg: "#F7F8F7",
    items: GUIDES.map((g) => g.slug),
    page: load(() => import("./pages/GuideArticlePage.jsx")),
  },
  {
    group: "Public website",
    label: "Platform downloader",
    path: "/download/:platform",
    param: "platform",
    stem: "PlatformDownloader",
    bg: "#F7F8F7",
    items: PLATFORMS.map((p) => p.slug),
    page: load(() => import("./pages/PlatformDownloaderPage.jsx")),
  },
  {
    group: "Public website",
    label: "About",
    path: "/about",
    stem: "About",
    bg: "#F7F8F7",
    title: "About SmartSplit: Built by Charles Aloaye for Creators",
    description:
      "SmartSplit was founded by senior software engineer Charles Aloaye to bring streaming, downloading, clipping, editing and posting into one workflow.",
    page: load(() => import("./pages/AboutPage.jsx")),
  },
  {
    group: "Public website",
    label: "Contact",
    path: "/contact",
    stem: "Contact",
    bg: "#F7F8F7",
    title: "Contact SmartSplit: Support, Partnerships and Copyright",
    description:
      "Get help with your account, ask about partnerships or send a copyright request. A real person replies.",
    page: load(() => import("./pages/ContactPage.jsx")),
  },
  {
    group: "Public website",
    label: "Terms of Service",
    path: "/terms",
    stem: "Terms",
    bg: "#F7F8F7",
    title: "Terms of Service | SmartSplit",
    description:
      "Read the Terms of Service for using SmartSplit video downloading, splitting, and live streaming tools.",
    page: load(() => import("./pages/TermsPage.jsx")),
  },
  {
    group: "Public website",
    label: "Privacy Policy",
    path: "/privacy",
    stem: "Privacy",
    bg: "#F7F8F7",
    title: "Privacy Policy | SmartSplit",
    description:
      "Learn how SmartSplit collects, uses, and protects your personal information and media.",
    page: load(() => import("./pages/PrivacyPage.jsx")),
  },

  // ---------- Account (not indexed) ----------
  {
    group: "Account",
    label: "Sign in",
    path: "/signin",
    stem: "SignIn",
    mobileStem: "MobileSignIn",
    bg: "#F7F8F7",
    mobileBg: "#FFFFFF",
    index: false,
    title: "Sign in | SmartSplit",
    description: "Sign in to SmartSplit.",
    page: load(() => import("./pages/SignInPage.jsx")),
    mobile: load(() => import("./pages/MobileSignInPage.jsx")),
  },
  {
    group: "Account",
    label: "Create account",
    path: "/signup",
    stem: "SignUp",
    mobileStem: "MobileSignUp",
    bg: "#F7F8F7",
    mobileBg: "#FFFFFF",
    index: false,
    title: "Create your free account | SmartSplit",
    description: "Create a free SmartSplit account.",
    page: load(() => import("./pages/SignUpPage.jsx")),
    mobile: load(() => import("./pages/MobileSignUpPage.jsx")),
  },
  {
    group: "Account",
    label: "Forgot password",
    path: "/forgot-password",
    stem: "ForgotPassword",
    mobileStem: "MobileForgot",
    bg: "#F7F8F7",
    mobileBg: "#FFFFFF",
    index: false,
    title: "Reset your password | SmartSplit",
    description: "Reset your SmartSplit password.",
    page: load(() => import("./pages/ForgotPasswordPage.jsx")),
    mobile: load(() => import("./pages/MobileForgotPage.jsx")),
  },
  {
    group: "Account",
    label: "Verify email",
    path: "/verify-email",
    stem: "VerifyEmail",
    mobileStem: "MobileVerify",
    bg: "#F7F8F7",
    mobileBg: "#FFFFFF",
    index: false,
    title: "Verify your email | SmartSplit",
    description: "Verify your SmartSplit email address.",
    page: load(() => import("./pages/VerifyEmailPage.jsx")),
    mobile: load(() => import("./pages/MobileVerifyPage.jsx")),
  },

  // ---------- App (not indexed) ----------
  {
    group: "App",
    label: "Social Downloader",
    path: "/app/downloader",
    stem: "Downloader",
    bg: "#EEF3F0",
    index: false,
    title: "Downloader | SmartSplit",
    page: load(() => import("./pages/DownloaderPage.jsx")),
  },
  {
    group: "App",
    label: "SmartSplit Studio",
    path: "/app/smartsplit",
    stem: "SmartSplit",
    bg: "#EEF3F0",
    index: false,
    title: "SmartSplit Studio | SmartSplit",
    page: load(() => import("./pages/SmartSplitPage.jsx")),
  },
  {
    group: "App",
    label: "Reaction Studio",
    path: "/app/reactions",
    stem: "ReactionStudio",
    bg: "#EEF3F0",
    index: false,
    title: "Reaction Studio | SmartSplit",
    page: load(() => import("./pages/ReactionStudioPage.jsx")),
  },
  {
    group: "App",
    label: "Reaction Studio",
    path: "/app/reaction",
    stem: "ReactionStudioAlias",
    bg: "#EEF3F0",
    index: false,
    title: "Reaction Studio | SmartSplit",
    page: load(() => import("./pages/ReactionStudioPage.jsx")),
  },
  {
    group: "App",
    label: "Live Studio",
    path: "/app/live",
    stem: "LiveStudio",
    bg: "#EEF3F0",
    index: false,
    title: "Live Studio | SmartSplit",
    page: load(() => import("./pages/LiveStudioPage.jsx")),
  },
  {
    group: "App",
    label: "Clip Editor",
    path: "/app/clips",
    stem: "ClipEditor",
    bg: "#EEF3F0",
    index: false,
    title: "Clip Editor | SmartSplit",
    page: load(() => import("./pages/ClipEditorPage.jsx")),
  },
  {
    group: "App",
    label: "AI Voice Studio",
    path: "/app/voice",
    stem: "VoiceStudio",
    bg: "#EEF3F0",
    index: false,
    title: "AI Voice Studio | SmartSplit",
    page: load(() => import("./pages/VoiceStudioPage.jsx")),
  },
  {
    group: "App",
    label: "Publish",
    path: "/app/publish",
    stem: "Publish",
    bg: "#EEF3F0",
    index: false,
    title: "Publish | SmartSplit",
    page: load(() => import("./pages/PublishPage.jsx")),
  },
  {
    group: "App",
    label: "Jobs",
    path: "/app/jobs",
    stem: "Jobs",
    bg: "#EEF3F0",
    index: false,
    title: "Jobs | SmartSplit",
    page: load(() => import("./pages/JobsPage.jsx")),
  },
  {
    group: "App",
    label: "Connections",
    path: "/app/connections",
    stem: "Connections",
    bg: "#EEF3F0",
    index: false,
    title: "Connected accounts | SmartSplit",
    page: load(() => import("./pages/ConnectionsPage.jsx")),
  },

  // ---------- Admin (not indexed) ----------
  {
    group: "Admin",
    label: "Admin sign in",
    path: "/admin/signin",
    stem: "AdminSignIn",
    bg: "#111827",
    index: false,
    title: "Admin sign in | SmartSplit",
    page: load(() => import("./pages/AdminSignInPage.jsx")),
  },
  {
    group: "Admin",
    label: "Two-step verification",
    path: "/admin/verify",
    stem: "AdminTwoStep",
    bg: "#111827",
    index: false,
    title: "Two-step verification | SmartSplit Admin",
    page: load(() => import("./pages/AdminTwoStepPage.jsx")),
  },
  {
    group: "Admin",
    label: "Overview",
    path: "/admin",
    stem: "AdminOverview",
    bg: "#F3F4F6",
    index: false,
    title: "Overview | SmartSplit Admin",
    page: load(() => import("./pages/AdminOverviewPage.jsx")),
  },
  {
    group: "Admin",
    label: "Users",
    path: "/admin/users",
    stem: "AdminUsers",
    bg: "#F3F4F6",
    index: false,
    title: "Users | SmartSplit Admin",
    page: load(() => import("./pages/AdminUsersPage.jsx")),
  },
  {
    group: "Admin",
    label: "User details",
    path: "/admin/users/:userId",
    param: "userId",
    linkPath: "/admin/users/usr_4c19e2",
    stem: "AdminUserDetail",
    bg: "#F3F4F6",
    index: false,
    title: "User details | SmartSplit Admin",
    page: load(() => import("./pages/AdminUserDetailPage.jsx")),
  },
  {
    group: "Admin",
    label: "Jobs and queue",
    path: "/admin/jobs",
    stem: "AdminJobs",
    bg: "#F3F4F6",
    index: false,
    title: "Jobs and queue | SmartSplit Admin",
    page: load(() => import("./pages/AdminJobsPage.jsx")),
  },
  {
    group: "Admin",
    label: "Platforms",
    path: "/admin/platforms",
    stem: "AdminPlatforms",
    bg: "#F3F4F6",
    index: false,
    title: "Platforms | SmartSplit Admin",
    page: load(() => import("./pages/AdminPlatformsPage.jsx")),
  },
  {
    group: "Admin",
    label: "Plans and billing",
    path: "/admin/billing",
    stem: "AdminBilling",
    bg: "#F3F4F6",
    index: false,
    title: "Plans and billing | SmartSplit Admin",
    page: load(() => import("./pages/AdminBillingPage.jsx")),
  },
  {
    group: "Admin",
    label: "Reports",
    path: "/admin/reports",
    stem: "AdminReports",
    bg: "#F3F4F6",
    index: false,
    title: "Reports | SmartSplit Admin",
    page: load(() => import("./pages/AdminReportsPage.jsx")),
  },
  {
    group: "Admin",
    label: "Settings",
    path: "/admin/settings",
    stem: "AdminSettings",
    bg: "#F3F4F6",
    index: false,
    title: "Settings | SmartSplit Admin",
    page: load(() => import("./pages/AdminSettingsPage.jsx")),
  },
];

/** Fill a route pattern with a value: "/guides/:slug" + "abc" -> "/guides/abc". */
export function fillPath(screen, value) {
  return screen.param ? screen.path.replace(`:${screen.param}`, value) : screen.path;
}

/** A concrete URL for any screen (dynamic screens use their first item). */
export function linkPathFor(screen) {
  if (screen.linkPath) return screen.linkPath;
  if (screen.items) return fillPath(screen, screen.items[0]);
  return screen.path;
}

const BY_STEM = {};
for (const s of SCREENS) {
  BY_STEM[s.stem] = s;
  if (s.mobileStem) BY_STEM[s.mobileStem] = s;
  BY_STEM[`Phone${s.stem}`] = s;
}

/**
 * Turn a link from the designs into an app URL.
 *   "Downloader.dc.html"                     -> "/app/downloader"
 *   "Main.dc.html#pricing"                   -> "/#pricing"
 *   "GuideArticle.dc.html?slug=how-to-x"     -> "/guides/how-to-x"
 *   "Publish.dc.html?clip_id=4"              -> "/app/publish?clip_id=4"
 *   "http://127.0.0.1:8000/app/Publish.dc.html?clip_id=4" -> "/app/publish?clip_id=4"
 * Plain "#section" anchors, "#" placeholders and external URLs pass through.
 */
export function resolveHref(href) {
  if (!href) return "#";
  const m = /^(?:https?:\/\/[^\/]+)?(?:\/(?:app|admin))?\/?([A-Za-z0-9_]+)\.dc\.html(?:\?([^#]*))?(#.*)?$/.exec(href);
  if (!m) return href;
  const stem = m[1];
  const queryStr = m[2];
  const hash = m[3] || "";
  const screen = BY_STEM[stem];
  if (!screen) return "/";

  if (queryStr) {
    const params = new URLSearchParams(queryStr);
    const paramKey = screen.param || "slug";
    const paramVal = params.get(paramKey) || (screen.param ? params.get("slug") : null);
    let basePath = "";
    if (screen.param && paramVal) {
      basePath = fillPath(screen, paramVal);
      params.delete(paramKey);
      params.delete("slug");
    } else {
      basePath = linkPathFor(screen);
    }
    const remainingQuery = params.toString();
    return (remainingQuery ? `${basePath}?${remainingQuery}` : basePath) + hash;
  }

  return linkPathFor(screen) + hash;
}

/** Every concrete URL, used by the sitemap, pre-rendering and checks. */
export function allPaths({ indexedOnly = false } = {}) {
  const out = [];
  for (const s of SCREENS) {
    if (indexedOnly && s.index === false) continue;
    if (s.items) s.items.forEach((v) => out.push({ screen: s, path: fillPath(s, v), value: v }));
    else out.push({ screen: s, path: linkPathFor(s) });
  }
  return out;
}
