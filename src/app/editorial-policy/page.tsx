import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Editorial Policy",
  description: `How ${site.name} researches, writes, updates and corrects its scholarship guides and news.`,
  alternates: { canonical: absoluteUrl("/editorial-policy") },
};

const body = `
## Our standards

Every scholarship guide on ${site.name} is written to help students make better decisions. We follow these principles:

1. **Official sources first.** We base program details on the official websites of universities, governments and scholarship providers, and we link to them where useful.
2. **No guarantees, no hype.** We explain how competitive programs really are and never promise admission or funding.
3. **Clear about uncertainty.** When figures such as stipends or deadlines change regularly, we say so and tell you where to check the current value.
4. **Independence.** Advertisers and partners have no say in our content. Sponsored content, if ever published, will be clearly labelled.

## How guides are updated

Guides show a "last updated" date. We review our core guides at least once per application cycle and whenever we learn that a program has changed. Outdated information is corrected, not silently removed.

## Corrections

If you spot a mistake, please [contact us](/contact) with the page link and the correct information, ideally with an official source. Significant corrections are noted by updating the guide's "last updated" date.

## News feeds

Our news sections are generated automatically from public RSS feeds of established publishers and from Google News. We show the headline, a short excerpt where provided and the publisher's name, and we always link to the original article. If a publisher wishes to be removed from our feeds, they can contact us.

## Use of AI tools

We may use software tools, including AI, to help with research, outlining or proofreading. All guides are reviewed and edited by a human editor before publication, and the editorial team is responsible for everything we publish.
`;

export default function EditorialPolicyPage() {
  return <ContentPage title="Editorial Policy" path="/editorial-policy" updated="2026-11-28" body={body} />;
}
