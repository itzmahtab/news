import { ogCard, ogSize } from "@/lib/og";

export const alt = "Signal – live news and fully funded scholarship guides";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    eyebrow: "News & Scholarships",
    title: "Live headlines and fully funded scholarship guides for Europe & the USA",
    footer: "AI & Tech · Markets · Sports · Movies · Anime · Scholarships",
  });
}
