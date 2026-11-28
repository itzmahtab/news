import { z } from "zod";
import { slugify } from "./format";

const DHAKA_OFFSET = 6 * 60 * 60 * 1000;

/** <input type="datetime-local"> value ↔ epoch ms, interpreted in Asia/Dhaka. */
export function toLocalInput(ms: number | null | undefined): string {
  if (!ms) return "";
  return new Date(ms + DHAKA_OFFSET).toISOString().slice(0, 16);
}
export function fromLocalInput(v: string | null | undefined): number | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null;
  const ms = Date.parse(`${v}:00Z`);
  return Number.isNaN(ms) ? null : ms - DHAKA_OFFSET;
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((s) => (s ? s : null))
    .nullable()
    .optional();

/** https URL or a same-site /media/ path. */
export const coverUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => v === "" || /^https:\/\/[^\s"'<>]+$/i.test(v) || /^\/media\/[a-z0-9/_.-]+$/i.test(v) || /^unsplash:[a-z0-9_-]{2,100}$/i.test(v),
    "Invalid image URL",
  )
  .transform((v) => (v ? v : null));

export const translationSchema = z.object({
  title: z.string().trim().max(200),
  slug: z.string().trim().max(120),
  excerpt: z.string().trim().max(500),
  body: z.string().max(200_000),
  seo_title: optionalText(200),
  seo_desc: optionalText(320),
});

export const postSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  category_id: z.coerce.number().int().positive().nullable(),
  status: z.enum(["draft", "review", "published", "archived"]),
  cover_url: coverUrlSchema,
  featured: z.boolean(),
  allow_comments: z.boolean(),
  published_at: z.number().nullable(),
  tags: z.array(z.string().min(1).max(40)).max(12),
  en: translationSchema,
  bn: translationSchema,
});

export type PostInput = z.infer<typeof postSchema>;

export function parseTags(raw: string): string[] {
  const seen = new Set<string>();
  for (const part of raw.split(/[,،\n]/)) {
    const s = slugify(part);
    if (s && s.length <= 40) seen.add(s);
  }
  return [...seen].slice(0, 12);
}

export function postFromForm(fd: FormData) {
  const tr = (l: "en" | "bn") => ({
    title: String(fd.get(`title_${l}`) ?? ""),
    slug: String(fd.get(`slug_${l}`) ?? ""),
    excerpt: String(fd.get(`excerpt_${l}`) ?? ""),
    body: String(fd.get(`body_${l}`) ?? ""),
    seo_title: String(fd.get(`seo_title_${l}`) ?? ""),
    seo_desc: String(fd.get(`seo_desc_${l}`) ?? ""),
  });
  const id = fd.get("id");
  const cat = fd.get("category_id");
  return postSchema.safeParse({
    id: id ? id : undefined,
    category_id: cat ? cat : null,
    status: fd.get("status"),
    cover_url: String(fd.get("cover_url") ?? ""),
    featured: fd.get("featured") === "on",
    allow_comments: fd.get("allow_comments") === "on",
    published_at: fromLocalInput(String(fd.get("published_at") ?? "")),
    tags: parseTags(String(fd.get("tags") ?? "")),
    en: tr("en"),
    bn: tr("bn"),
  });
}

export const passwordSchema = z.string().min(10).max(200);
