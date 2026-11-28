export function GET() {
  const body = `/* TEAM */
Publication: Kali o Kagoj (কালি ও কাগজ)
Location: Dhaka, Bangladesh

/* SITE */
Languages: English, Bangla
Standards: HTML5, CSS3, RSS 2.0, Sitemaps, schema.org BlogPosting
Components: Next.js, React, Tailwind CSS, Cloudflare Workers, D1, R2
Fonts: Work Sans, Hind Siliguri, JetBrains Mono
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=86400" } });
}
