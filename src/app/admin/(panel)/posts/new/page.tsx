import { PostEditor } from "@/components/admin/post-editor";
import { PageTitle } from "@/components/admin/widgets";
import { can } from "@/lib/auth/roles";
import { requireUser } from "@/lib/auth/session";
import { adminT } from "@/lib/admin/locale";
import { blankEditorPost, categoryOptions } from "@/lib/admin/posts";

export const metadata = { title: "New post" };

export default async function NewPost() {
  const user = await requireUser("post:create");
  const { locale, t } = await adminT();
  return (
    <>
      <PageTitle title={t.posts.newTitle} />
      <PostEditor post={blankEditorPost()} categories={await categoryOptions(locale)} t={t} canPublish={can(user.role, "post:publish")} />
    </>
  );
}
