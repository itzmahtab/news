import { z } from "zod";

const envSchema = z.object({
  // Optional legacy MediaStack key. The app runs fully on free, keyless
  // sources (RSS, Google News, Hacker News) without it.
  MEDIA_STACK: z.string().default(""),
  REVALIDATE_SECONDS: z.coerce.number().int().positive().default(900),
  SITE_URL: z.url().default("http://localhost:3000"),
  /** Public contact address shown on /contact (AdSense requires a contact route). */
  CONTACT_EMAIL: z.string().default(""),
  /** AdSense publisher id, e.g. "ca-pub-1234567890123456". Enables ads + /ads.txt. */
  NEXT_PUBLIC_ADSENSE_CLIENT: z
    .string()
    .regex(/^(ca-pub-\d{10,20})?$/)
    .default(""),
  /** Optional manual ad unit id for in-article ads (Auto ads work without it). */
  NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE: z.string().default(""),
  /** Search Console / Bing verification tokens (content of the meta tag). */
  GOOGLE_SITE_VERIFICATION: z.string().default(""),
  BING_SITE_VERIFICATION: z.string().default(""),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error(
    "[env] invalid or missing environment variables:",
    result.error.flatten().fieldErrors,
  );
}

export const env = result.success
  ? result.data
  : {
      MEDIA_STACK: "",
      REVALIDATE_SECONDS: 900,
      SITE_URL: "http://localhost:3000",
      CONTACT_EMAIL: "",
      NEXT_PUBLIC_ADSENSE_CLIENT: "",
      NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE: "",
      GOOGLE_SITE_VERIFICATION: "",
      BING_SITE_VERIFICATION: "",
    };