import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Hind_Siliguri, JetBrains_Mono, Work_Sans } from "next/font/google";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import "./globals.css";

const workSans = Work_Sans({ variable: "--font-work-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const hind = Hind_Siliguri({ variable: "--font-hind", subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"] });
const mono = JetBrains_Mono({ variable: "--font-jetbrains", subsets: ["latin"], weight: ["400", "500"] });

const themeInit = `(function(){try{var t=localStorage.getItem("kk-theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://blog.coutechnova.xyz"),
  title: { default: "Kali o Kagoj", template: "%s · Kali o Kagoj" },
  description: "A bilingual zine-style blog about independent print, design, technology and culture.",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fdfbf6" },
    { media: "(prefers-color-scheme: dark)", color: "#12123a" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const h = await headers();
  const nonce = h.get("x-nonce") ?? undefined;
  const lang = h.get("x-locale");
  return (
    <html
      lang={isLocale(lang) ? lang : defaultLocale}
      className={`${workSans.variable} ${hind.variable} ${mono.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="grain">{children}</body>
    </html>
  );
}
