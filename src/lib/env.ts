import { z } from "zod";

const envSchema = z.object({
  // Optional legacy MediaStack key. The app runs fully on free, keyless
  // sources (RSS, Google News, Hacker News) without it.
  MEDIA_STACK: z.string().default(""),
  REVALIDATE_SECONDS: z.coerce.number().int().positive().default(900),
  SITE_URL: z.url().default("http://localhost:3000"),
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
    };