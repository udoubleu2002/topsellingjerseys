import hidden from "../../data/search-hidden.json";
import merged from "../../data/search-merged.json";

/**
 * Dec 23, 2026 search audit. Pages in data/search-hidden.json stay live and linked but carry noindex, follow and are
 * left out of the sitemap. Pages in data/search-merged.json 301-redirect to a stronger page (next.config.mjs) and are
 * no longer built.
 */
const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`);
const hiddenPaths = new Set(hidden.paths.map(norm));
const mergedPaths = new Set(merged.redirects.map((r) => norm(r.from)));

export const isHiddenFromSearch = (path: string) => hiddenPaths.has(norm(path));
export const isMerged = (path: string) => mergedPaths.has(norm(path));

import improve from "../../data/search-improve.json";
const improvePaths = new Set(improve.paths.map(norm));
/** Pages marked Improve in the audit (data/search-improve.json): they show an extra section built from the site's data. */
export const isImproved = (path: string) => improvePaths.has(norm(path));
