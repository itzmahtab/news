import "server-only";
import { getDB } from "../cf";
import { categoryName, getCategories } from "../data/public";
import type { Locale } from "../i18n/config";
import { toLocalInput } from "../validation";
import type { EditorPost, EditorTranslation } from "@/components/admin/post-editor";

const emptyTr: EditorTranslation = { title: "", slug: "", excerpt: "", body: "", seo_title: "", seo_desc: "" };

export async function loadEditorPost(id: number) {
  const db = await getDB();
  const post = await db.prepare("SELECT * FROM posts WHERE id = ?").bind(id).first<{
    id: number; author_id: number; category_id: number | null; status: string; cover_url: string | null;
    featured: number; allow_comments: number; published_at: number | null;
  }>();
  if (!post) return null;
  const [trs, tags] = await db.batch([
    db.prepare("SELECT * FROM post_translations WHERE post_id = ?").bind(id),
    db.prepare("SELECT tg.slug FROM post_tags pt JOIN tags tg ON tg.id = pt.tag_id WHERE pt.post_id = ?").bind(id),
  ]);
  const byLocale = Object.fromEntries((trs.results as (EditorTranslation & { locale: string })[]).map((r) => [r.locale, r]));
  const tr = (l: string): EditorTranslation => {
    const r = byLocale[l];
    return r ? { title: r.title, slug: r.slug, excerpt: r.excerpt, body: r.body, seo_title: r.seo_title ?? "", seo_desc: r.seo_desc ?? "" } : emptyTr;
  };
  const editor: EditorPost = {
    id: post.id,
    category_id: post.category_id,
    status: post.status,
    cover_url: post.cover_url ?? "",
    featured: !!post.featured,
    allow_comments: !!post.allow_comments,
    published_at: toLocalInput(post.published_at),
    tags: (tags.results as { slug: string }[]).map((r) => r.slug).join(", "),
    en: tr("en"),
    bn: tr("bn"),
  };
  return { editor, authorId: post.author_id, status: post.status, slugs: { en: byLocale.en?.slug as string | undefined, bn: byLocale.bn?.slug as string | undefined } };
}

export function blankEditorPost(): EditorPost {
  return { category_id: null, status: "draft", cover_url: "", featured: false, allow_comments: true, published_at: "", tags: "", en: emptyTr, bn: emptyTr };
}

export async function categoryOptions(locale: Locale) {
  return (await getCategories()).map((c) => ({ id: c.id, name: categoryName(c, locale) }));
}
