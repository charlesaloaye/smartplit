import React, { Suspense, useEffect, useMemo, useSyncExternalStore } from "react";
import { useLocation, useParams, useSearchParams } from "react-router-dom";
import { applySeo, getSeo } from "../seo/seo.js";
import NotFoundPage from "../pages/NotFoundPage.jsx";
import ErrorBoundary from "./ErrorBoundary.jsx";

const PHONE_QUERY = "(max-width: 640px)";

function subscribe(callback) {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function useIsPhone() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}

/**
 * Renders a screen and keeps the page <head> (title, description, social tags,
 * structured data) in sync.
 *
 * Screens with a phone design show it on small screens automatically.
 * `?view=mobile` or `?view=desktop` forces one; forcing mobile on a large
 * screen shows it inside a phone frame for review.
 */
export default function ScreenRoute({ screen }) {
  const params = useParams();
  const { pathname } = useLocation();
  const [search] = useSearchParams();
  const isPhone = useIsPhone();

  const value = screen.param ? params[screen.param] : undefined;
  const exists = !screen.items || screen.items.includes(value);
  const seo = useMemo(() => (exists ? getSeo(screen, params, pathname) : null), [screen, params, pathname, exists]);

  const forced = search.get("view");
  const hasMobile = Boolean(screen.mobile);
  const showMobile = hasMobile && (forced === "mobile" || (forced !== "desktop" && isPhone));
  const framed = showMobile && !isPhone;
  const background = framed ? "#D9E2DC" : showMobile ? screen.mobileBg || screen.bg : screen.bg;

  useEffect(() => {
    if (!seo) return;
    applySeo(seo);
    document.body.style.background = background;
  }, [seo, background]);

  if (!exists) return <NotFoundPage />;

  const Page = showMobile ? screen.mobile : screen.page;
  const content = (
    <ErrorBoundary>
      <Suspense fallback={<div aria-busy="true" style={{ minHeight: "100vh", background }} />}>
        <Page params={params} />
      </Suspense>
    </ErrorBoundary>
  );

  if (!framed) return content;

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 16px",
        boxSizing: "border-box",
        background,
      }}
    >
      <div
        style={{
          width: 390,
          height: 844,
          borderRadius: 44,
          overflow: "hidden",
          background: screen.mobileBg || "#FFFFFF",
          boxShadow: "0 0 0 10px #111827, 0 40px 80px -20px rgba(16,24,40,0.45)",
          "--screen-h": "844px",
        }}
      >
        {content}
      </div>
    </div>
  );
}
