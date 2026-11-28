import type { Guide } from "@/lib/guides/types";
import { slugify } from "@/lib/guides/markdown";
import { guide as pillar } from "@/content/guides/fully-funded-scholarships-europe-usa";
import { guide as daad } from "@/content/guides/daad-scholarships-germany-guide";
import { guide as erasmus } from "@/content/guides/erasmus-mundus-joint-masters-guide";
import { guide as fulbright } from "@/content/guides/fulbright-foreign-student-program-guide";
import { guide as uk } from "@/content/guides/chevening-and-uk-scholarships-guide";
import { guide as phdUsa } from "@/content/guides/fully-funded-phd-usa-guide";
import { guide as sop } from "@/content/guides/how-to-write-a-statement-of-purpose-for-scholarships";
import { guide as letters } from "@/content/guides/recommendation-letters-for-scholarships";
import { guide as checklist } from "@/content/guides/scholarship-application-checklist-timeline";
import { guide as ielts } from "@/content/guides/study-in-europe-without-ielts";
import { guide as scams } from "@/content/guides/how-to-spot-scholarship-scams";

export type { Guide };

export const GUIDES_PER_PAGE = 6;

const all: Guide[] = [
  pillar,
  daad,
  erasmus,
  fulbright,
  uk,
  phdUsa,
  sop,
  letters,
  checklist,
  ielts,
  scams,
];

/** Newest first; ties keep the editorial order above. */
export const guides: Guide[] = all
  .map((g, i) => ({ g, i }))
  .sort((a, b) => b.g.published.localeCompare(a.g.published) || a.i - b.i)
  .map(({ g }) => g);

export function getGuide(slug: string): Guide | undefined {
  return guides.find((g) => g.slug === slug);
}

export function guidePageCount(total = guides.length): number {
  return Math.max(1, Math.ceil(total / GUIDES_PER_PAGE));
}

export function guidesForPage(page: number, list: Guide[] = guides): Guide[] {
  const start = (page - 1) * GUIDES_PER_PAGE;
  return list.slice(start, start + GUIDES_PER_PAGE);
}

export interface Tag {
  slug: string;
  name: string;
  count: number;
}

export function allTags(): Tag[] {
  const map = new Map<string, Tag>();
  for (const g of guides) {
    for (const name of g.tags) {
      const slug = slugify(name);
      const tag = map.get(slug) ?? { slug, name, count: 0 };
      tag.count += 1;
      map.set(slug, tag);
    }
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function guidesByTag(tagSlug: string): Guide[] {
  return guides.filter((g) => g.tags.some((t) => slugify(t) === tagSlug));
}

/** Guides sharing the most tags, excluding the given one. */
export function relatedGuides(guide: Guide, limit = 3): Guide[] {
  const tags = new Set(guide.tags.map(slugify));
  return guides
    .filter((g) => g.slug !== guide.slug)
    .map((g) => ({ g, score: g.tags.filter((t) => tags.has(slugify(t))).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ g }) => g);
}
