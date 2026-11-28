import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Who we are, what Signal covers, and how our news feeds and scholarship guides are produced.",
  alternates: { canonical: absoluteUrl("/about") },
};

const body = `
## Our mission

${site.name} helps readers keep up with the day's most important stories and – above all – helps students find **fully funded master's and PhD opportunities in Europe and the USA**. Studying abroad changes lives, but the information is scattered, out of date or hidden behind paid consultants. We want to make it free, clear and trustworthy.

## What we publish

- **Scholarship guides** – original, in-depth articles written by the ${site.author}: how programs such as DAAD, Erasmus Mundus, Fulbright and Chevening work, and practical advice on statements of purpose, recommendation letters and timelines. Browse them in our [guides section](/guides).
- **Scholarship news** – a live feed of newly announced fully funded opportunities, filtered for Europe and the USA, in our [Scholarships section](/scholarships).
- **News sections** – live headlines on AI & technology, jobs, markets, sports, celebrity, movies and anime, collected from reputable publishers' public feeds. Every headline links to the original publisher; we do not republish their articles.

## Who writes our guides

Our guides are researched and written by the **${site.author}**, a small team of writers who have been through international university and scholarship applications themselves. Each guide is based on official program information and is reviewed and updated when rules change. Read our [editorial policy](/editorial-policy) to learn how we research, update and correct content.

## Independence

We are not a university, government body or education agent, and we do not sell admission or scholarship services. We never charge students to access information. The site may be supported by advertising; advertisers have no influence over what we write.

## Get in touch

Found an error, a new scholarship or a broken link? We would love to hear from you on our [contact page](/contact).
`;

export default function AboutPage() {
  return (
    <ContentPage
      title="About Signal"
      path="/about"
      intro="Free, independent news and scholarship guidance for students who want to study in Europe and the USA."
      body={body}
    />
  );
}
