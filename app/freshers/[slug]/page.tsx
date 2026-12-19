import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuidePage } from "@/components/GuidePage";
import { fresherGuides } from "@/content/guides";

// Build every guide ahead of time, so they can be saved for offline reading.
export function generateStaticParams() {
  return fresherGuides.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/freshers/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: fresherGuides.find((g) => g.slug === slug)?.title };
}

export default async function Page({ params }: PageProps<"/freshers/[slug]">) {
  const { slug } = await params;
  const guide = fresherGuides.find((g) => g.slug === slug);
  if (!guide) notFound();
  return <GuidePage guide={guide} back={{ href: "/freshers", label: "Freshers' Centre" }} />;
}
