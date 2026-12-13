/**
 * Evergreen pages written for specific searches (data/guides.json): how-to guides at /guides/<slug>/ and college player
 * jersey pages under the College list. Body uses "## " subheadings, "- " bullets, "1. " steps, **bold** and
 * [text](/path/) internal links.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
export const GuideSchema = z.object({
  slug,
  section: z.enum(["guide", "college"]),
  listId: z.string().optional(),
  entryId: z.string().optional(),
  eyebrow: z.string(),
  title: z.string().min(20).max(70),
  headline: z.string().min(20).max(90),
  description: z.string().min(80).max(170),
  primaryKeyword: z.string(),
  facts: z.array(z.tuple([z.string(), z.string()])).max(6),
  body: z.array(z.string().min(1)).min(3),
  sources: z.array(z.object({ label: z.string(), url: z.string().url() })),
  /** Shop buttons for the side box: ids from data/partner-links.json (each opens /out/link-<id>/). */
  shopLinks: z.array(z.string()).max(4).optional(),
  publishedDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).refine((g) => g.section !== "college" || (!!g.listId && !!g.entryId), { message: "college pages need listId and entryId" });
export type Guide = z.infer<typeof GuideSchema>;

let cache: Guide[] | undefined;
export function getGuides(section?: Guide["section"]): Guide[] {
  if (!cache) {
    const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "guides.json"), "utf8")).guides;
    cache = z.array(GuideSchema).parse(raw);
  }
  return section ? cache.filter((g) => g.section === section) : cache;
}
export const getGuide = (s: string, section?: Guide["section"]) => getGuides(section).find((g) => g.slug === s);

export const COLLEGE_BASE = "/popular-jerseys/college-jerseys/";
export const guidePath = (g: Pick<Guide, "slug" | "section">) => (g.section === "college" ? `${COLLEGE_BASE}${g.slug}/` : `/guides/${g.slug}/`);
/** The college page for a College list entry, if one has been written. */
export const collegePageFor = (entryId: string) => getGuides("college").find((g) => g.entryId === entryId);

export type Span = { text: string; href?: string; bold?: boolean };
export type Block = { kind: "h2"; text: string } | { kind: "p"; spans: Span[] } | { kind: "ul" | "ol"; items: Span[][] };

const TOKEN = /\[([^\]]+)\]\((\/[a-z0-9/_-]*(?:#[a-z0-9-]+)?)\)|\*\*([^*]+)\*\*/g;
export function spans(p: string): Span[] {
  const out: Span[] = [];
  let last = 0;
  for (const m of p.matchAll(TOKEN)) {
    if (m.index! > last) out.push({ text: p.slice(last, m.index) });
    out.push(m[1] ? { text: m[1], href: m[2] } : { text: m[3], bold: true });
    last = m.index! + m[0].length;
  }
  if (last < p.length) out.push({ text: p.slice(last) });
  return out;
}

/** Groups consecutive "- " and "1. " lines into lists. */
export function blocks(body: string[]): Block[] {
  const out: Block[] = [];
  for (const line of body) {
    if (line.startsWith("## ")) { out.push({ kind: "h2", text: line.slice(3) }); continue; }
    const ul = /^- (.*)$/.exec(line);
    const ol = /^\d+\. (.*)$/.exec(line);
    const kind = ul ? "ul" : ol ? "ol" : null;
    if (kind) {
      const prev = out.at(-1);
      const item = spans((ul ?? ol)![1]);
      if (prev && prev.kind === kind) prev.items.push(item);
      else out.push({ kind, items: [item] });
      continue;
    }
    out.push({ kind: "p", spans: spans(line) });
  }
  return out;
}

/** Internal link paths (without #section) in a guide, for checking that each page exists. */
export const guideLinks = (g: Guide) => g.body.flatMap((p) => [...p.matchAll(TOKEN)].filter((m) => m[2]).map((m) => m[2].split("#")[0]));
