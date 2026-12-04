import React from "react";
import { renderToPipeableStream } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { matchPath } from "react-router-dom";
import { Writable } from "node:stream";
import App from "./App.jsx";
import { SCREENS, allPaths } from "./routes.js";
import { getSeo, headTags } from "./seo/seo.js";

export { allPaths };
export { GUIDES } from "./content/guides.js";

/** Render one URL to HTML, waiting for every lazy page to load. */
export function render(url) {
  return new Promise((resolve, reject) => {
    let html = "";
    const sink = new Writable({
      write(chunk, _enc, done) {
        html += chunk.toString();
        done();
      },
    });
    sink.on("finish", () => resolve(html));
    const stream = renderToPipeableStream(
      <StaticRouter location={url}>
        <App />
      </StaticRouter>,
      {
        onAllReady() {
          stream.pipe(sink);
        },
        onError(err) {
          reject(err);
        },
      },
    );
  });
}

/** <head> tags for one URL. */
export function head(url) {
  for (const screen of SCREENS) {
    const match = matchPath(screen.path, url);
    if (match) {
      const seo = getSeo(screen, match.params, url);
      return seo ? headTags(seo) : null;
    }
  }
  return null;
}
