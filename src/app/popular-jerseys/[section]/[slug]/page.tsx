import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { GuideView } from "@/components/GuideView";
import { COLLEGE_BASE, getGuide, getGuides, guidePath } from "@/lib/guides";

const COLLEGE_SECTION = COLLEGE_BASE.split("/").filter(Boolean).at(-1)!;

export const dynamicParams = false;
export function generateStaticParams() {
  return getGuides("college").map((g) => ({ section: COLLEGE_SECTION, slug: g.slug }));
}

type Props = { params: Promise<{ section: string; slug: string }> };

async function load(params: Props["params"]) {
  const { section, slug } = await params;
  return section === COLLEGE_SECTION ? getGuide(slug, "college") : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await load(params);
  if (!g) return {};
  return pageMeta({ title: g.title, description: g.description, path: guidePath(g), type: "article" });
}

export default async function CollegePlayerPage({ params }: Props) {
  const g = await load(params);
  if (!g) notFound();
  return (
    <>
      <SiteHeader active="popular" />
      <GuideView g={g} />
    </>
  );
}
