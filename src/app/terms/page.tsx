import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: `The terms that apply when you use ${site.name}.`,
  alternates: { canonical: absoluteUrl("/terms") },
};

const body = `
By accessing or using ${site.url} (the "Site"), you agree to these Terms of Use. If you do not agree, please do not use the Site.

## Use of the Site

You may use the Site for personal, non-commercial purposes. You agree not to misuse the Site, including by attempting to disrupt it, scraping it at a volume that affects its performance, or using it for any unlawful purpose.

## Our content

The scholarship guides and other original content on the Site are owned by ${site.name}. You may share links and short quotations with attribution. You may not republish full articles without permission.

## Third-party content and links

News headlines and summaries in our news sections come from publishers' public feeds and remain the property of their respective owners. Every headline links to the original source. We do not control and are not responsible for third-party websites.

## No professional advice

Content on the Site is for general information only. It is not legal, immigration, financial or admissions advice. Scholarship rules, amounts and deadlines change; always verify information with the official provider. See our [Disclaimer](/disclaimer).

## Limitation of liability

The Site is provided "as is" without warranties of any kind. To the fullest extent permitted by law, ${site.name} is not liable for any loss arising from your use of, or reliance on, the Site.

## Changes

We may update these terms at any time. Continued use of the Site after changes means you accept the updated terms.

## Contact

Questions about these terms? [Contact us](/contact).
`;

export default function TermsPage() {
  return <ContentPage title="Terms of Use" path="/terms" updated="2026-11-28" body={body} />;
}
