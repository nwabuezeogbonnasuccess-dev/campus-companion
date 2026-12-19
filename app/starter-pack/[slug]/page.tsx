import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuidePage } from "@/components/GuidePage";
import { starterGuides } from "@/content/guides";

// Build every guide ahead of time, so they can be saved for offline reading.
export function generateStaticParams() {
  return starterGuides.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/starter-pack/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: starterGuides.find((g) => g.slug === slug)?.title };
}

export default async function Page({ params }: PageProps<"/starter-pack/[slug]">) {
  const { slug } = await params;
  const guide = starterGuides.find((g) => g.slug === slug);
  if (!guide) notFound();
  return <GuidePage guide={guide} back={{ href: "/starter-pack", label: "Academic starter pack" }} />;
}
