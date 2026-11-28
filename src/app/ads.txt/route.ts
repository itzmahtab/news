import { adsensePublisherId } from "@/lib/site";

// Google's AdSense certification authority id (same for every publisher).
const GOOGLE_TAG_ID = "f08c47fec0942fa0";

export function GET() {
  const pub = adsensePublisherId();
  const body = pub
    ? `google.com, ${pub}, DIRECT, ${GOOGLE_TAG_ID}\n`
    : "# Set NEXT_PUBLIC_ADSENSE_CLIENT to publish your AdSense ads.txt entry.\n";
  return new Response(body, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}
