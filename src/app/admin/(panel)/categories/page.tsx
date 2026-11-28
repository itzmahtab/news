import { FolderTree, Trash2 } from "lucide-react";
import { deleteCategoryAction, saveCategoryAction } from "@/app/admin/_actions/manage";
import { ConfirmButton } from "@/components/admin/client";
import { Notice, PageTitle, Section } from "@/components/admin/widgets";
import { Badge, Button, EmptyState, Field, Input, Select } from "@/components/ui";
import { requireUser } from "@/lib/auth/session";
import { getDB } from "@/lib/cf";
import { adminT } from "@/lib/admin/locale";
import type { AdminDictionary } from "@/lib/i18n/admin";

export const metadata = { title: "Sections" };

type Cat = { id: number; slug: string; name_en: string; name_bn: string; desc_en: string | null; desc_bn: string | null; color: string; sort_order: number; posts: number };

function CategoryForm({ c, t }: { c?: Cat; t: AdminDictionary }) {
  const p = c ? `c${c.id}-` : "new-";
  return (
    <form action={saveCategoryAction} className="grid gap-4 md:grid-cols-2">
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <Field label={t.cats.nameEn} htmlFor={`${p}name_en`}><Input id={`${p}name_en`} name="name_en" defaultValue={c?.name_en} required maxLength={60} /></Field>
      <Field label={t.cats.nameBn} htmlFor={`${p}name_bn`}><Input id={`${p}name_bn`} name="name_bn" defaultValue={c?.name_bn} required maxLength={60} lang="bn" /></Field>
      <Field label={t.cats.descEn} htmlFor={`${p}desc_en`}><Input id={`${p}desc_en`} name="desc_en" defaultValue={c?.desc_en ?? ""} maxLength={300} /></Field>
      <Field label={t.cats.descBn} htmlFor={`${p}desc_bn`}><Input id={`${p}desc_bn`} name="desc_bn" defaultValue={c?.desc_bn ?? ""} maxLength={300} lang="bn" /></Field>
      <Field label={t.cats.slug} htmlFor={`${p}slug`}><Input id={`${p}slug`} name="slug" defaultValue={c?.slug} maxLength={60} className="font-mono text-sm" /></Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={t.cats.color} htmlFor={`${p}color`}>
          <Select id={`${p}color`} name="color" defaultValue={c?.color ?? "pink"}>
            {["pink", "blue", "yellow", "mint"].map((x) => <option key={x} value={x}>{x}</option>)}
          </Select>
        </Field>
        <Field label={t.cats.order} htmlFor={`${p}sort`}><Input id={`${p}sort`} name="sort_order" type="number" min={0} max={999} defaultValue={c?.sort_order ?? 0} /></Field>
      </div>
      <div className="md:col-span-2"><Button type="submit" size="sm">{c ? t.common.save : t.cats.add}</Button></div>
    </form>
  );
}

export default async function Categories({ searchParams }: PageProps<"/admin/categories">) {
  await requireUser("category:manage");
  const { t } = await adminT();
  const sp = await searchParams;
  const { results } = await (await getDB())
    .prepare("SELECT c.*, (SELECT COUNT(*) FROM posts p WHERE p.category_id = c.id) AS posts FROM categories c ORDER BY sort_order, id")
    .all<Cat>();
  return (
    <>
      {sp.saved ? <Notice>{t.common.saved}</Notice> : null}
      {sp.error ? <Notice kind="error">{t.common.error}</Notice> : null}
      <PageTitle title={t.nav.categories} />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="grid gap-4 lg:col-span-8">
          {results.length ? results.map((c) => (
            <details key={c.id} className="rounded-[0.5rem] border border-line bg-surface p-4 open:shadow-[0_2px_12px_rgba(28,28,94,0.06)]">
              <summary className="flex cursor-pointer flex-wrap items-center gap-3">
                <Badge color={c.color}>{c.name_en}</Badge>
                <span lang="bn" className="font-semibold">{c.name_bn}</span>
                <span className="font-mono text-xs text-muted">/{c.slug} · {c.posts} {t.cats.count}</span>
              </summary>
              <div className="mt-4 border-t border-line pt-4">
                <CategoryForm c={c} t={t} />
                <form action={deleteCategoryAction} className="mt-3">
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton message={`${t.common.confirmDelete} ${t.cats.inUse}`}><Trash2 /> {t.common.delete}</ConfirmButton>
                </form>
              </div>
            </details>
          )) : <EmptyState icon={<FolderTree />} title={t.common.none} />}
        </div>
        <Section title={t.cats.add} className="self-start lg:col-span-4">
          <CategoryForm t={t} />
        </Section>
      </div>
    </>
  );
}
