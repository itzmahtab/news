import type { Metadata } from "next";
import { ContentPage } from "@/components/site/content-page";
import { absoluteUrl, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${site.name} handles data, cookies and advertising, including Google AdSense.`,
  alternates: { canonical: absoluteUrl("/privacy-policy") },
};

const body = `
This Privacy Policy explains what information is collected when you visit ${site.url} (the "Site"), how it is used, and the choices you have.

## Information we collect

**We do not require you to create an account**, and we do not ask for your name, email address or other personal details to use the Site.

- **Server logs:** like most websites, our hosting provider automatically processes technical data such as your IP address, browser type, the pages you request and the time of your visit. This is used to deliver the Site, keep it secure and diagnose problems.
- **Preferences stored on your device:** if you switch between light and dark mode, your choice is saved in your browser's local storage. It never leaves your device.
- **Messages you send us:** if you contact us, we use your message and contact details only to reply.

## Cookies and advertising

The Site may display advertising provided by **Google AdSense**. Google and its partners are third-party vendors that use cookies to serve ads.

- Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this Site and/or other sites on the Internet.
- You may opt out of personalised advertising by visiting [Google Ads Settings](https://adssettings.google.com). Alternatively, you can opt out of some third-party vendors' use of cookies for personalised advertising by visiting [www.aboutads.info](https://www.aboutads.info/choices).
- Learn more about how Google uses information from sites that use its services at [policies.google.com/technologies/partner-sites](https://policies.google.com/technologies/partner-sites).

Where required by law (for example in the European Economic Area, the United Kingdom and Switzerland), you will be asked for **consent** before non-essential cookies are used, through a consent management platform. You can change or withdraw your consent at any time.

## How we use information

We use information to operate and improve the Site, understand which content is useful, protect against abuse, and, where advertising is shown, to support the cost of running the Site.

## Third-party links and content

The Site links to external websites, including news publishers, universities and scholarship providers. We are not responsible for the privacy practices of those websites. Please read their privacy policies when you visit them.

## Your rights

Depending on where you live, you may have rights under laws such as the **GDPR** (EU/UK) or the **CCPA/CPRA** (California), including the right to access, correct or delete personal data, to object to processing, and to opt out of the "sale" or "sharing" of personal information for targeted advertising. To exercise these rights, use the options above or [contact us](/contact).

## Children's privacy

The Site is intended for a general audience and is not directed at children under 13. We do not knowingly collect personal information from children.

## Data retention and security

Server logs are kept only as long as needed for security and operations. We use HTTPS to protect data in transit.

## Changes to this policy

We may update this policy from time to time. The "last updated" date at the top shows when it was last changed.

## Contact

Questions about this policy? Please [contact us](/contact).
`;

export default function PrivacyPage() {
  return <ContentPage title="Privacy Policy" path="/privacy-policy" updated="2026-11-28" body={body} />;
}
