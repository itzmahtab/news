import type { Metadata } from "next";
import { Mail, MessageSquare } from "lucide-react";
import { ContentPage } from "@/components/site/content-page";
import { env } from "@/lib/env";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Contact the Signal team about corrections, scholarship tips, feedback or partnerships.",
  alternates: { canonical: absoluteUrl("/contact") },
};

const body = `
## How we can help

- **Corrections:** if a guide contains outdated or incorrect information, tell us the page and what should change. We aim to review corrections within a few working days.
- **Scholarship tips:** know about a new fully funded program in Europe or the USA? Send us the official link.
- **Feedback and ideas:** tell us which guides you would like us to write next.
- **Advertising and partnerships:** we only work with partners that are relevant and trustworthy for students.

## Please note

We cannot review individual applications, guarantee admission or forward documents to universities. For questions about a specific program, contact the university or scholarship provider directly through its official website. We will **never** ask you for payment or bank details.
`;

export default function ContactPage() {
  const email = env.CONTACT_EMAIL;
  return (
    <ContentPage
      title="Contact us"
      path="/contact"
      intro="We read every message. Corrections and new scholarship tips are especially welcome."
      body={body}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {email ? (
          <a
            href={`mailto:${email}`}
            className="flex items-center gap-3 rounded-sm border border-border/30 bg-card p-4 hover:border-border"
          >
            <Mail className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
            <span>
              <span className="block text-sm font-medium">Email</span>
              <span className="text-sm text-muted-foreground">{email}</span>
            </span>
          </a>
        ) : null}
        <a
          href={`${site.repo}/issues/new`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-sm border border-border/30 bg-card p-4 hover:border-border"
        >
          <MessageSquare className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
          <span>
            <span className="block text-sm font-medium">Report an issue</span>
            <span className="text-sm text-muted-foreground">Open a public ticket on GitHub</span>
          </span>
        </a>
      </div>
    </ContentPage>
  );
}
