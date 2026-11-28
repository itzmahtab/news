import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Disclaimer",
  description: `Important information about the accuracy of news, scholarship guides and advertising on ${site.name}.`,
  alternates: { canonical: absoluteUrl("/disclaimer") },
};

const body = `
## General information only

All content on ${site.name} is published in good faith for general information. We work hard to keep our scholarship guides accurate, but programs change their eligibility rules, funding amounts and deadlines frequently. **Always confirm details on the official website of the university, government or scholarship provider before you apply.**

## Not an agent or official body

${site.name} is not affiliated with any university, government, scholarship program or embassy mentioned on the Site, unless explicitly stated. We do not process applications and cannot guarantee admission, funding or visas.

## News content

Headlines in our news sections are collected automatically from publishers' public feeds and link to the original articles. We do not verify every story and are not responsible for the accuracy of third-party reporting.

## Advertising and affiliate links

The Site may show advertising (such as Google AdSense) and may contain affiliate links. Advertisers do not influence our editorial content, and ads are clearly labelled. If we ever recommend a product through an affiliate link, we will say so on the page.

## External links

We link to external websites for your convenience. We are not responsible for their content, availability or privacy practices.

Questions? [Contact us](/contact).
`;

export default function DisclaimerPage() {
  return <ContentPage title="Disclaimer" path="/disclaimer" updated="2026-11-28" body={body} />;
}
