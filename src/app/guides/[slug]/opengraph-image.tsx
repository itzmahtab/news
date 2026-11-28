import { getGuide, guides } from "@/lib/guides";
import { ogCard, ogSize } from "@/lib/og";

export const alt = "Scholarship guide";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuide(slug);
  return ogCard({
    eyebrow: "Scholarship Guide",
    title: guide?.title ?? "Scholarship guides",
    footer: guide ? guide.tags.slice(0, 3).join(" · ") : "Europe · USA",
    color: guide?.color ?? "#2f6b45",
  });
}
