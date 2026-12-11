import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { GuideView } from "@/components/GuideView";
import { getGuide, getGuides, guidePath } from "@/lib/guides";

export const dynamicParams = false;
export function generateStaticParams() {
  return getGuides("guide").map((g) => ({ slug: g.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = getGuide((await params).slug, "guide");
  if (!g) return {};
  return pageMeta({ title: g.title, description: g.description, path: guidePath(g), type: "article" });
}

export default async function GuidePage({ params }: Props) {
  const g = getGuide((await params).slug, "guide");
  if (!g) notFound();
  return (
    <>
      <SiteHeader />
      <GuideView g={g} />
    </>
  );
}
