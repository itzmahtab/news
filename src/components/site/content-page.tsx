import { renderMarkdown } from "@/lib/guides/markdown";
import { formatDate } from "@/lib/news";
import { Breadcrumbs } from "@/components/site/breadcrumbs";

interface ContentPageProps {
  title: string;
  path: string;
  updated?: string;
  intro?: string;
  body: string;
  children?: React.ReactNode;
}

export function ContentPage({ title, path, updated, intro, body, children }: ContentPageProps) {
  const { html } = renderMarkdown(body);
  return (
    <main className="mx-auto flex w-full max-w-3xl grow flex-col gap-6 px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ name: title, href: path }]} />
      <header className="flex flex-col gap-3">
        <h1 className="font-heading text-3xl font-semibold tracking-tight md:text-5xl">{title}</h1>
        {intro ? <p className="text-lg text-muted-foreground">{intro}</p> : null}
        {updated ? (
          <p className="text-sm text-muted-foreground">
            Last updated <time dateTime={updated}>{formatDate(updated)}</time>
          </p>
        ) : null}
      </header>
      {children}
      <div className="prose-guide" dangerouslySetInnerHTML={{ __html: html }} />
    </main>
  );
}
