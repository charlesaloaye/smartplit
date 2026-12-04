import React from "react";
import { Link } from "react-router-dom";
import { resolveHref } from "../routes.js";

/**
 * One link component for every <a> in the designs.
 * - Links between screens use the router (no full page reload).
 * - "#section" scrolls smoothly to that section on the current page.
 * - "#" placeholders do nothing until a real URL exists.
 * - External URLs open normally.
 */
export default function SmartLink({ href, children, onClick, ...rest }) {
  const to = resolveHref(href);

  if (to === "#") {
    return (
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          onClick?.(e);
        }}
        {...rest}
      >
        {children}
      </a>
    );
  }

  if (to.startsWith("#")) {
    return (
      <a
        href={to}
        onClick={(e) => {
          const el = document.getElementById(to.slice(1));
          if (el) {
            e.preventDefault();
            el.scrollIntoView({ behavior: "smooth", block: "start" });
          }
          onClick?.(e);
        }}
        {...rest}
      >
        {children}
      </a>
    );
  }

  if (to.startsWith("/")) {
    return (
      <Link to={to} onClick={onClick} {...rest}>
        {children}
      </Link>
    );
  }

  return (
    <a href={to} onClick={onClick} rel="noopener noreferrer" target="_blank" {...rest}>
      {children}
    </a>
  );
}
