-- Seed: site settings, categories and a handful of bilingual starter posts.
-- The desk author (id 1) is disabled and has no usable password; the real
-- admin is created through /admin/setup with the SETUP_TOKEN secret.

INSERT INTO users (id, email, name, password_hash, role, disabled, created_at, bio_en, bio_bn)
VALUES (1, 'desk@kalikagoj.invalid', 'Kali o Kagoj Desk', '!', 'author', 1, 1764288000000,
  'The editorial desk of Kali o Kagoj.', 'কালি ও কাগজ-এর সম্পাদকীয় ডেস্ক।');

INSERT INTO settings (key, value) VALUES
  ('site_title_en', 'Kali o Kagoj'),
  ('site_title_bn', 'কালি ও কাগজ'),
  ('tagline_en', 'Ink, paper and the people who print without permission.'),
  ('tagline_bn', 'কালি, কাগজ আর অনুমতি ছাড়া ছাপার মানুষদের গল্প।'),
  ('about_en', 'Kali o Kagoj (Ink and Paper) is a bilingual zine-style blog about independent print, design, technology and culture from Bangladesh and beyond. We publish in English and Bangla, and every story is written by a person.'),
  ('about_bn', 'কালি ও কাগজ একটি দ্বিভাষিক জিন-ধাঁচের ব্লগ। স্বাধীন মুদ্রণ, নকশা, প্রযুক্তি আর সংস্কৃতি নিয়ে আমরা বাংলা ও ইংরেজিতে লিখি — বাংলাদেশ থেকে, বাংলাদেশের বাইরেও। প্রতিটি লেখা একজন মানুষের হাতে লেখা।'),
  ('comments_moderation', 'on'),
  ('posts_per_page', '9');

INSERT INTO categories (id, slug, name_en, name_bn, desc_en, desc_bn, color, sort_order, created_at) VALUES
  (1, 'print',   'Print',   'মুদ্রণ',   'Risograph, letterpress, zines and the craft of ink on paper.', 'রিসোগ্রাফ, লেটারপ্রেস, জিন আর কাগজে কালির কারিগরি।', 'pink', 1, 1764288000000),
  (2, 'design',  'Design',  'নকশা',    'Type, colour, layout and the decisions behind them.',          'টাইপ, রং, বিন্যাস আর তার পেছনের সিদ্ধান্ত।',          'blue', 2, 1764288000000),
  (3, 'tech',    'Tech',    'প্রযুক্তি', 'Building small, fast, honest software for the web.',          'ওয়েবের জন্য ছোট, দ্রুত আর সৎ সফটওয়্যার বানানো।',     'mint', 3, 1764288000000),
  (4, 'culture', 'Culture', 'সংস্কৃতি', 'Bookfairs, street posters and the culture of the printed word.', 'বইমেলা, দেয়াল-পোস্টার আর ছাপা অক্ষরের সংস্কৃতি।',   'yellow', 4, 1764288000000);

INSERT INTO tags (id, slug, name) VALUES
  (1, 'risograph', 'risograph'), (2, 'zines', 'zines'), (3, 'typography', 'typography'),
  (4, 'bangla', 'bangla'), (5, 'cloudflare', 'cloudflare'), (6, 'dhaka', 'dhaka');

INSERT INTO posts (id, author_id, category_id, status, cover_url, featured, allow_comments, published_at, created_at, updated_at) VALUES
  (1, 1, 1, 'published', 'https://picsum.photos/seed/riso-drum/1200/800', 1, 1, 1764302400000, 1764302400000, 1764302400000),
  (2, 1, 4, 'published', 'https://picsum.photos/seed/boimela/1200/800', 0, 1, 1764216000000, 1764216000000, 1764216000000),
  (3, 1, 2, 'published', 'https://picsum.photos/seed/bangla-type/1200/800', 0, 1, 1764129600000, 1764129600000, 1764129600000),
  (4, 1, 3, 'published', 'https://picsum.photos/seed/edge-worker/1200/800', 0, 1, 1764043200000, 1764043200000, 1764043200000);

INSERT INTO post_tags (post_id, tag_id) VALUES (1,1),(1,2),(2,2),(2,6),(2,4),(3,3),(3,4),(4,5);

INSERT INTO post_translations (post_id, locale, slug, title, excerpt, body, reading_min) VALUES
(1, 'en', 'why-risograph-came-back', 'Why the risograph came back',
 'A 1980s Japanese office duplicator became the favourite machine of independent artists. Here is how cheap ink and imperfect registration turned into a style.',
 '## A copier with a second life

The Riso was built in the 1980s to print school notices and office memos quickly and cheaply. It works more like a screen printer than a photocopier: it burns a stencil (a *master*) and pushes soy-based ink through it onto paper, one colour drum at a time.

In the 2010s artists noticed what offices had ignored. Each colour is a separate pass, so the layers never line up perfectly. The ink sits on top of uncoated paper with a grain you can almost feel. Fluorescent pink and federal blue overlap into purples no screen can reproduce.

## Why the economics matter

- A master costs a few taka; ink is cheap; there is no plate to make.
- Runs of **50 to 500 copies** become viable, which is exactly the size of a zine, a gig poster or a small art book.
- Every copy varies slightly. That variation became the point.

> Print could breathe again.

## Working with the limits

Design for riso means thinking in layers: one file per ink, greyscale only, and an honest acceptance that the pink will drift a millimetre to the left. The best riso work leans into that drift instead of fighting it.',
 3),
(1, 'bn', 'risograph-keno-fire-elo', 'রিসোগ্রাফ কেন ফিরে এল',
 'আশির দশকের এক জাপানি অফিস-ডুপ্লিকেটর কীভাবে স্বাধীন শিল্পীদের প্রিয় যন্ত্র হয়ে উঠল — সস্তা কালি আর অসম্পূর্ণ রেজিস্ট্রেশন থেকে জন্ম নিল এক নতুন ধারা।',
 '## দ্বিতীয় জীবন পাওয়া এক কপিয়ার

রিসো যন্ত্রটি বানানো হয়েছিল আশির দশকে, স্কুলের নোটিশ আর অফিসের চিঠি দ্রুত ও সস্তায় ছাপার জন্য। এটি ফটোকপিয়ারের চেয়ে স্ক্রিন প্রিন্টারের মতো কাজ করে: একটি স্টেনসিল (*মাস্টার*) পুড়িয়ে তার ভেতর দিয়ে সয়াভিত্তিক কালি কাগজে চাপানো হয়, একবারে একটি রঙের ড্রাম।

২০১০-এর দশকে শিল্পীরা সেই জিনিসটি খেয়াল করলেন, যা অফিসগুলো উপেক্ষা করত। প্রতিটি রং আলাদা করে ছাপা হয়, তাই স্তরগুলো কখনো পুরোপুরি মেলে না। কালি অমসৃণ কাগজের ওপর এমনভাবে বসে যে দানাটা প্রায় ছুঁয়ে দেখা যায়।

## হিসাবটা কেন জরুরি

- একটি মাস্টারের খরচ সামান্য, কালিও সস্তা, আলাদা প্লেট বানাতে হয় না।
- **৫০ থেকে ৫০০ কপি** ছাপা লাভজনক হয় — ঠিক একটি জিন, গানের পোস্টার বা ছোট আর্টবুকের মাপ।
- প্রতিটি কপি একটু আলাদা। সেই ভিন্নতাই হয়ে উঠল মূল কথা।

> ছাপা আবার শ্বাস নিতে শিখল।

## সীমাবদ্ধতার সঙ্গে কাজ

রিসোর জন্য নকশা মানে স্তরে স্তরে ভাবা: প্রতিটি কালির জন্য আলাদা ফাইল, শুধু গ্রেস্কেল, আর মেনে নেওয়া যে গোলাপি রংটা এক মিলিমিটার বাঁয়ে সরে যাবেই।',
 3),
(2, 'en', 'the-bookfair-as-a-zine-library', 'The bookfair as a zine library',
 'Every February, Ekushey Boimela turns a corner of Dhaka into the biggest small-press event in the country. What happens to the photocopied pamphlets that never make it to a stall?',
 '## February in Dhaka

For one month, the Ekushey Boimela gathers publishers, poets and readers around Bangla Academy and Suhrawardy Udyan. The big houses get the big stalls. The interesting things often happen at the edges: little magazines, *lit-mags* and stapled pamphlets passed hand to hand.

## The little-magazine tradition

Bangla has a long history of the *choto kagoj* — the little magazine. Edited by two or three friends, printed in a few hundred copies, often argued about more than it was read. It is a zine in everything but name.

## Keeping them

Most of these pamphlets are never archived. A simple practice helps:

1. Photograph the cover and colophon.
2. Note the editors, the press and the month.
3. Share the record openly so others can find the next issue.

A blog can be that archive. That is part of why this one exists.',
 2),
(2, 'bn', 'boimela-jeno-ek-zine-library', 'বইমেলা যেন এক জিন-লাইব্রেরি',
 'প্রতি ফেব্রুয়ারিতে একুশে বইমেলা ঢাকার এক কোণকে দেশের সবচেয়ে বড় ক্ষুদ্র-প্রকাশনার আসরে পরিণত করে। যে ফটোকপি করা পুস্তিকাগুলো কোনো স্টলে পৌঁছায় না, সেগুলোর কী হয়?',
 '## ঢাকার ফেব্রুয়ারি

এক মাস ধরে একুশে বইমেলা বাংলা একাডেমি আর সোহরাওয়ার্দী উদ্যান ঘিরে প্রকাশক, কবি আর পাঠকদের এক জায়গায় আনে। বড় প্রকাশনীরা পায় বড় স্টল। কিন্তু মজার ঘটনাগুলো প্রায়ই ঘটে কিনারায় — লিটল ম্যাগাজিন আর স্টেপল করা পুস্তিকা, যা হাত থেকে হাতে ঘোরে।

## ছোট কাগজের ঐতিহ্য

বাংলায় *ছোট কাগজ*-এর দীর্ঘ ইতিহাস আছে। দুই-তিনজন বন্ধুর সম্পাদনায়, কয়েকশো কপি ছাপা, পড়ার চেয়ে তর্ক বেশি। নাম ছাড়া সবদিক থেকেই এটি একটি জিন।

## সংরক্ষণের উপায়

এসব পুস্তিকার বেশিরভাগই কখনো সংরক্ষিত হয় না। একটি সহজ অভ্যাস কাজে দেয়:

1. প্রচ্ছদ আর মুদ্রণ-তথ্যের ছবি তুলুন।
2. সম্পাদক, ছাপাখানা আর মাস লিখে রাখুন।
3. তথ্যটি উন্মুক্তভাবে ভাগ করুন, যাতে অন্যরা পরের সংখ্যা খুঁজে পায়।

একটি ব্লগ সেই আর্কাইভ হতে পারে। এই ব্লগটি থাকার এটাও একটা কারণ।',
 2),
(3, 'en', 'setting-bangla-type-on-the-web', 'Setting Bangla type on the web',
 'Conjuncts, matras and line height: the small decisions that make Bangla text comfortable to read on a phone screen.',
 '## Bangla is not "Latin with different letters"

Bangla script stacks consonants into conjuncts (যুক্তাক্ষর) and hangs vowel signs above and below the baseline. A line height that is comfortable for English often clips those marks.

## Practical defaults

- Use a font designed for Bangla, such as **Hind Siliguri** or **Noto Sans Bengali**, and declare it for the `bn` language.
- Give Bangla body text a line height of at least `1.75`.
- Avoid letter-spacing on Bangla: it breaks the connecting headstroke (মাত্রা).
- Set `lang="bn"` on the element so browsers pick the right shaping and hyphenation.

## Numbers and dates

Bangla readers expect Bangla digits in running text. `Intl.DateTimeFormat("bn-BD")` and `Intl.NumberFormat("bn-BD")` handle this for free:

```js
new Intl.NumberFormat("bn-BD").format(2026); // "২,০২৬"
```

Small details, but they decide whether a page feels written for you or translated at you.',
 2),
(3, 'bn', 'web-e-bangla-type', 'ওয়েবে বাংলা টাইপ সাজানো',
 'যুক্তাক্ষর, কার-চিহ্ন আর লাইনের উচ্চতা: ছোট ছোট সিদ্ধান্ত, যা ফোনের পর্দায় বাংলা লেখাকে আরামদায়ক করে।',
 '## বাংলা মানে "অন্য অক্ষরের ল্যাটিন" নয়

বাংলা লিপিতে ব্যঞ্জন মিলে যুক্তাক্ষর হয়, আর কার-চিহ্ন ঝোলে রেখার ওপরে ও নিচে। ইংরেজির জন্য আরামদায়ক লাইনের উচ্চতা প্রায়ই এই চিহ্নগুলো কেটে দেয়।

## কাজের ডিফল্ট

- বাংলার জন্য বানানো ফন্ট ব্যবহার করুন, যেমন **হিন্দ শিলিগুড়ি** বা **নোটো স্যান্স বেঙ্গলি**।
- বাংলা মূল লেখায় লাইনের উচ্চতা অন্তত `1.75` রাখুন।
- বাংলায় অক্ষরের ফাঁক (letter-spacing) দেবেন না — এতে মাত্রা ভেঙে যায়।
- উপাদানে `lang="bn"` দিন, যাতে ব্রাউজার সঠিক গঠন বেছে নেয়।

## সংখ্যা আর তারিখ

পাঠক চলতি লেখায় বাংলা অঙ্ক আশা করেন। `Intl.NumberFormat("bn-BD")` এটি বিনা খরচে করে দেয়:

```js
new Intl.NumberFormat("bn-BD").format(2026); // "২,০২৬"
```

ছোট খুঁটিনাটি, কিন্তু এগুলোই ঠিক করে পাতাটা আপনার জন্য লেখা, নাকি আপনার ওপর অনুবাদ চাপানো।',
 2),
(4, 'en', 'a-blog-that-runs-at-the-edge', 'A blog that runs at the edge',
 'How this site is built: one Cloudflare Worker, a D1 database, an R2 bucket and no servers to babysit.',
 '## The whole stack fits in a sentence

This blog is a Next.js app compiled for **Cloudflare Workers**. Posts, comments and analytics live in **D1** (SQLite at the edge). Uploaded images live in **R2**. There is no server to patch.

## What runs on each request

1. The proxy picks a language from the URL, a cookie or your browser, and attaches a fresh CSP nonce.
2. The page reads exactly the rows it needs from D1.
3. A tiny beacon records the view: path, country and device class, but never your IP address.

## Security by default

- Passwords are hashed with PBKDF2 and a per-user salt.
- Sessions are random tokens; only their SHA-256 hash is stored.
- Every admin action is checked for role on the server and written to an audit log.
- Comments are rate limited, honeypot-protected and held for moderation.

Small, boring, fast. That is the goal.',
 2);
