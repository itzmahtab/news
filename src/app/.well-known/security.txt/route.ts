import { siteUrl } from "@/lib/cf";

// RFC 9116
export async function GET() {
  const base = await siteUrl();
  const expires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString();
  const body = `Contact: ${base}/en/about
Expires: ${expires}
Preferred-Languages: en, bn
Canonical: ${base}/.well-known/security.txt
Policy: ${base}/en/about
`;
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
