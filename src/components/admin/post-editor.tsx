"use client";

import { useActionState, useState, useTransition } from "react";
import { Eye, PenLine, Save } from "lucide-react";
import { previewAction, savePostAction } from "@/app/admin/_actions/posts";
import type { ActionState } from "@/app/admin/_actions/auth";
import { Button, Card, Field, Input, Select, Textarea, cx } from "@/components/ui";
import type { AdminDictionary } from "@/lib/i18n/admin";

export interface EditorTranslation {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  seo_title: string;
  seo_desc: string;
}

export interface EditorPost {
  id?: number;
  category_id: number | null;
  status: string;
  cover_url: string;
  featured: boolean;
  allow_comments: boolean;
  published_at: string;
  tags: string;
  en: EditorTranslation;
  bn: EditorTranslation;
}

function TranslationFields({ l, data, t, active }: { l: "en" | "bn"; data: EditorTranslation; t: AdminDictionary; active: boolean }) {
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [body, setBody] = useState(data.body);
  const [html, setHtml] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className={cx("grid gap-5", active ? "" : "hidden")} lang={l}>
      <p className="text-sm text-muted">{t.posts.translationEmpty}</p>
      <Field label={t.posts.title} htmlFor={`title_${l}`}>
        <Input id={`title_${l}`} name={`title_${l}`} defaultValue={data.title} maxLength={200} className="text-lg font-semibold" />
      </Field>
      <Field label={t.posts.slug} htmlFor={`slug_${l}`} hint={t.posts.slugHint}>
        <Input id={`slug_${l}`} name={`slug_${l}`} defaultValue={data.slug} maxLength={120} className="font-mono text-sm" />
      </Field>
      <Field label={t.posts.excerpt} htmlFor={`excerpt_${l}`}>
        <Textarea id={`excerpt_${l}`} name={`excerpt_${l}`} defaultValue={data.excerpt} rows={2} maxLength={500} />
      </Field>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor={`body_${l}`} className="text-sm font-medium">{t.posts.body}</label>
          <div className="flex gap-1" role="tablist">
            <button type="button" role="tab" aria-selected={mode === "write"} onClick={() => setMode("write")} className={cx("inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold [&_svg]:size-3.5", mode === "write" ? "bg-ink text-paper dark:bg-paper dark:text-ink" : "hover:bg-surface-2")}>
              <PenLine /> {t.posts.write}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "preview"}
              onClick={() => {
                setMode("preview");
                start(async () => setHtml(await previewAction(body)));
              }}
              className={cx("inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold [&_svg]:size-3.5", mode === "preview" ? "bg-ink text-paper dark:bg-paper dark:text-ink" : "hover:bg-surface-2")}
            >
              <Eye /> {t.posts.preview}
            </button>
          </div>
        </div>
        <Textarea
          id={`body_${l}`}
          name={`body_${l}`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={22}
          className={cx("font-mono text-sm", mode === "preview" && "hidden")}
        />
        {mode === "preview" ? (
          pending ? (
            <div className="grid gap-3 p-2"><div className="skeleton h-6 w-2/3" /><div className="skeleton h-4" /><div className="skeleton h-4 w-5/6" /></div>
          ) : (
            <div className="prose-riso min-h-[20rem] rounded-[0.5rem] border border-line bg-bg p-5" dangerouslySetInnerHTML={{ __html: html }} />
          )
        ) : null}
      </div>
      <details className="rounded-[0.5rem] border border-line p-4">
        <summary className="cursor-pointer text-sm font-semibold">SEO</summary>
        <div className="mt-4 grid gap-4">
          <Field label={t.posts.seoTitle} htmlFor={`seo_title_${l}`}>
            <Input id={`seo_title_${l}`} name={`seo_title_${l}`} defaultValue={data.seo_title} maxLength={200} />
          </Field>
          <Field label={t.posts.seoDesc} htmlFor={`seo_desc_${l}`}>
            <Textarea id={`seo_desc_${l}`} name={`seo_desc_${l}`} defaultValue={data.seo_desc} rows={2} maxLength={320} />
          </Field>
        </div>
      </details>
    </div>
  );
}

export function PostEditor({
  post,
  categories,
  t,
  canPublish,
}: {
  post: EditorPost;
  categories: { id: number; name: string }[];
  t: AdminDictionary;
  canPublish: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(savePostAction, null);
  const [tab, setTab] = useState<"en" | "bn">(post.en.title || !post.bn.title ? "en" : "bn");
  const statuses = canPublish ? (["draft", "review", "published", "archived"] as const) : (["draft", "review"] as const);
  return (
    <form action={action} className="grid gap-6 lg:grid-cols-12">
      {post.id ? <input type="hidden" name="id" value={post.id} /> : null}
      <div className="lg:col-span-8">
        <div className="mb-4 flex gap-2" role="tablist" aria-label="Language">
          {(["en", "bn"] as const).map((l) => (
            <button
              key={l}
              type="button"
              role="tab"
              aria-selected={tab === l}
              onClick={() => setTab(l)}
              className={cx(
                "rounded-[0.5rem] px-4 py-2 text-sm font-semibold transition-colors duration-150",
                tab === l ? (l === "en" ? "bg-blue text-paper" : "bg-pink text-paper") : "border-[1.5px] border-line hover:bg-surface-2",
              )}
            >
              {l === "en" ? t.common.english : t.common.bangla}
            </button>
          ))}
        </div>
        <TranslationFields l="en" data={post.en} t={t} active={tab === "en"} />
        <TranslationFields l="bn" data={post.bn} t={t} active={tab === "bn"} />
      </div>

      <div className="lg:col-span-4">
        <Card className="sticky top-6 grid gap-4 p-5">
          {state && !state.ok ? <p role="alert" className="rounded-[0.5rem] bg-danger/10 p-3 text-sm font-medium text-danger">{state.message}</p> : null}
          <Field label={t.common.status} htmlFor="status" hint={canPublish ? undefined : t.posts.authorReview}>
            <Select id="status" name="status" defaultValue={statuses.includes(post.status as never) ? post.status : "draft"}>
              {statuses.map((s) => (
                <option key={s} value={s}>{t.posts.statuses[s]}</option>
              ))}
            </Select>
          </Field>
          <Field label={t.posts.publishAt} htmlFor="published_at" hint={t.posts.publishHint}>
            <Input id="published_at" name="published_at" type="datetime-local" defaultValue={post.published_at} />
          </Field>
          <Field label={t.posts.category} htmlFor="category_id">
            <Select id="category_id" name="category_id" defaultValue={post.category_id ?? ""}>
              <option value="">—</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          </Field>
          <Field label={t.posts.cover} htmlFor="cover_url" hint={t.posts.coverHint}>
            <Input id="cover_url" name="cover_url" defaultValue={post.cover_url} maxLength={500} className="font-mono text-xs" />
          </Field>
          <Field label={t.posts.tags} htmlFor="tags" hint={t.posts.tagsHint}>
            <Input id="tags" name="tags" defaultValue={post.tags} />
          </Field>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" name="allow_comments" defaultChecked={post.allow_comments} className="size-4 accent-[var(--pink)]" />
            {t.posts.allowComments}
          </label>
          {canPublish ? (
            <label className="flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" name="featured" defaultChecked={post.featured} className="size-4 accent-[var(--pink)]" />
              {t.posts.featured}
            </label>
          ) : null}
          <Button type="submit" disabled={pending}>
            <Save /> {t.common.save}
          </Button>
        </Card>
      </div>
    </form>
  );
}
