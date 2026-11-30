import type { AnchorHTMLAttributes } from "react";

/** Turns an app path into the single-word hash the hosted preview routes on. */
export function toHash(href: string): string {
  const path = href.split("#")[0];
  if (path === "/" || path === "") return "#explore";
  const m = path.match(/^\/destinations\/([^/]+)/);
  if (m) return `#d-${m[1]}`;
  return "#" + path.replace(/^\//, "");
}

export default function Link({ href, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={href.startsWith("/") ? toHash(href) : href} {...props} />;
}
