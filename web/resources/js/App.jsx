import React from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { SCREENS } from "./routes.js";
import ScreenRoute from "./components/ScreenRoute.jsx";
import ScrollManager from "./components/ScrollManager.jsx";
import ScreensIndexPage from "./pages/ScreensIndexPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

function RedirectWithSearch({ to }) {
  const location = useLocation();
  return <Navigate to={`${to}${location.search}`} replace />;
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        {SCREENS.map((screen) => (
          <Route key={screen.path} path={screen.path} element={<ScreenRoute screen={screen} />} />
        ))}
        <Route path="/login" element={<RedirectWithSearch to="/signin" />} />
        <Route path="/app" element={<RedirectWithSearch to="/app/downloader" />} />
        <Route path="/clips" element={<RedirectWithSearch to="/app/clips" />} />
        <Route path="/voice" element={<RedirectWithSearch to="/app/voice" />} />
        <Route path="/live" element={<RedirectWithSearch to="/app/live" />} />
        <Route path="/reactions" element={<RedirectWithSearch to="/app/reaction" />} />
        <Route path="/reaction" element={<RedirectWithSearch to="/app/reaction" />} />
        <Route path="/publish" element={<RedirectWithSearch to="/app/publish" />} />
        <Route path="/jobs" element={<RedirectWithSearch to="/app/jobs" />} />
        <Route path="/connections" element={<RedirectWithSearch to="/app/connections" />} />
        <Route path="/admin/overview" element={<RedirectWithSearch to="/admin" />} />
        <Route path="/admin/2step" element={<RedirectWithSearch to="/admin/verify" />} />
        <Route path="/screens" element={<ScreensIndexPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
