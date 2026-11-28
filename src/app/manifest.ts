import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kali o Kagoj · কালি ও কাগজ",
    short_name: "Kali o Kagoj",
    description: "A bilingual zine-style blog about independent print, design, technology and culture.",
    start_url: "/",
    display: "standalone",
    background_color: "#fdfbf6",
    theme_color: "#e63e85",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
