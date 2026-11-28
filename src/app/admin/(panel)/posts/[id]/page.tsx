import { notFound, redirect } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { deletePostAction } from "@/app/admin/_actions/posts";
import { ConfirmButton } from "@/components/admin/client";
import { PostEditor } from "@/components/admin/post-editor";
import { Notice, PageTitle } from "@/components/admin/widgets";
import { ButtonLink } from "@/components/ui";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { adminT } from "@/lib/admin/locale";
import { postViews } from "@/lib/admin/metrics";
import { categoryOptions, loadEditorPost } from "@/lib/admin/posts";
import { formatNumber } from "@/lib/format";

export const metadata = { title: "Edit post" };

export default async function EditPost({ params, searchParams }: PageProps<"/admin/posts/[id]">) {
  const user = await requireUser("post:create");
  const { locale, t } = await adminT();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const data = await loadEditorPost(id);
  if (!data) notFound();
  if (!can(user.role, "post:edit-any") && data.authorId !== user.id) redirect("/admin?denied=1");
  const sp = await searchParams;
  const views = await postViews(id);
  const live = data.status === "published";
  return (
    <>
      {sp.saved ? <Notice>{t.common.saved}</Notice> : null}
      <PageTitle
        title={t.posts.editor}
        sub={`#${id} · ${t.posts.stats}: ${formatNumber(views, locale)}`}
        actions={
          <>
            {live && data.slugs.en ? <ButtonLink href={`/en/post/${data.slugs.en}`} target="_blank" variant="ghost" size="sm"><ExternalLink /> EN</ButtonLink> : null}
            {live && data.slugs.bn ? <ButtonLink href={`/bn/post/${data.slugs.bn}`} target="_blank" variant="ghost" size="sm"><ExternalLink /> বাংলা</ButtonLink> : null}
            {can(user.role, "post:delete") ? (
              <form action={deletePostAction}>
                <input type="hidden" name="id" value={id} />
                <ConfirmButton message={t.common.confirmDelete}><Trash2 /> {t.common.delete}</ConfirmButton>
              </form>
            ) : null}
          </>
        }
      />
      <PostEditor post={data.editor} categories={await categoryOptions(locale)} t={t} canPublish={can(user.role, "post:publish")} />
    </>
  );
}
