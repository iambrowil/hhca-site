# Holy Heart Christian Academy website

A responsive one-page public website for Holy Heart Christian Academy
(1957 Juan Luna Street, Tondo, Manila).

## Files

```
hhca-website/
├── index.html            Page structure and all text content
├── css/
│   └── style.css         All visual design and responsive layout
├── js/
│   └── script.js         Menu, header, active-link, footer year and sliders
├── data/
│   ├── gallery.json      Photo gallery entries (newest shown first)
│   └── news.json         News entries (newest shown first)
├── assets/
│   ├── hhca-logo.webp    School emblem (header, footer and browser tab icon)
│   └── hero-lobby.webp   Hero background photo
└── README.md
```

Everything is plain HTML, CSS and JavaScript — there is no build step and no
framework.

## Features

- **Responsive layout** with breakpoints for desktop, tablet (`850px`) and
  phone (`620px`).
- **Sticky header** that gains a soft shadow once the page is scrolled.
- **Mobile navigation** that toggles open, closes on link tap, outside click or
  the `Escape` key, and returns focus to the menu button.
- **Active navigation highlighting** that follows the section you are reading
  (based on scroll position; no library needed).
- **Hero section** using `assets/hero-lobby.webp` with a maroon vignette,
  centred decorative circles and readable text.
- **Photo gallery and news sliders** that read their entries from
  `data/gallery.json` and `data/news.json`. Newest entries appear first, and
  visitors can swipe or use the arrow buttons. If a file is missing or empty,
  a friendly message is shown instead of an empty row.
- **YouTube and Facebook video cards:** an entry can include a `video_url`. A
  play button loads the player only after a click, and a direct “Watch on …”
  link is always provided as a fallback.
- **Sections:** About (expandable Mission / Vision / School history), HHCA at a
  glance, Academics, Admissions, Student Life, Photo gallery, Announcements,
  News and Contact.
- **Automatic footer year.**
- **Accessibility touches:** skip link, visible keyboard focus, labelled
  navigation and menu button, decorative images/icons hidden from screen
  readers, reduced-motion support, and text colours chosen for contrast.
- **Commented hero video placeholder** for a future 20–30 second school clip.

## Preview locally

The gallery and news sliders load their content with JavaScript `fetch`, and
browsers block that for pages opened directly from disk. Use a small local
server so the sliders work just like they do on the live site:

```sh
cd /public/hhca-website
python3 -m http.server 8000   # then open http://localhost:8000
```

Any other static server also works (for example the preview button in Acode).
Opening `index.html` directly still shows the page, but the gallery and news
rows will show their "coming soon" message.

## Published site

- Repository: <https://github.com/iambrowil/hhca-website>
- Live site (GitHub Pages): <https://iambrowil.github.io/hhca-website/>

Pushing to the `main` branch updates the live site automatically (allow about a
minute, then refresh).

## Editing quick guide

- **Text** lives in `index.html`.
- **Colours and spacing** start in the `:root` design tokens at the top of
  `css/style.css`.
- **Behaviour** lives in `js/script.js`.
- **Gallery and news** live in `data/gallery.json` and `data/news.json`. Each
  entry needs a `date` in `YYYY-MM-DD` form. Order in the file does not matter:
  the page always shows the newest entry first.
  - Gallery entry: `date`, `caption`, and an `image` + `alt` (or a YouTube
    `video_url`).
  - News entry: `date`, `title`, and optionally `image`, `alt`, `caption` and
    `facebook_url`.
  - `image` can be a path such as `./assets/photo.webp` or a full web address.
    `alt` is the short description read aloud by screen readers.
  - Optional `video_url` on either file: a YouTube or Facebook video link.
    YouTube cards can use their automatic thumbnail; for Facebook, add an
    `image` to use as the cover. The player loads only after a click, and a
    “Watch on …” link is always shown.
- **Captions are typed, not copied.** The website does not download captions
  from Facebook or YouTube; write the caption in the JSON file (or in your CMS).
- **Photos:** put new image files in `assets/`, then point the JSON `image` field
  (or the HTML/CSS) at the new filename.
- **Hero video:** a ready-to-use `<video>` example is commented out in
  `index.html` under the hero. Uncomment it after adding `assets/hero.mp4` and
  `assets/hero-poster.webp`.

Example gallery entry:

```json
{
  "date": "2026-12-05",
  "image": "./assets/photo-name.webp",
  "alt": "Students working together in a classroom",
  "caption": "Science week activity"
}
```

Example video post:

```json
{
  "date": "2026-12-08",
  "title": "Foundation Day highlights",
  "caption": "A short look at our Foundation Day celebration.",
  "video_url": "https://www.youtube.com/watch?v=VIDEO_ID",
  "image": "./assets/foundation-day-cover.webp"
}
```

For Facebook, keep `image` as the cover because Facebook does not provide a
thumbnail automatically. Use the video's public post link for `video_url`.

## Current limitations

- School history, statistics, programs and announcement text remain
  **placeholders** and must be replaced with verified, school-approved content.
- The entries in `data/gallery.json` and `data/news.json` are **sample
  placeholders**. Replace them with approved school photos and posts. Use only
  images approved by the school, with parent/guardian permission for students.
- Contact and enrollment currently link to the school's **Facebook page**;
  there is no contact form, email address or phone number on the page.
- There is **no login, student records, grades, attendance or database**, and
  no forms that collect personal information.
- The page uses `<meta name="robots" content="noindex, nofollow">`, so search
  engines are asked not to index it while it is a draft.
- **Video embeds depend on the platform.** YouTube is reliable. Facebook
  embeds work only for public posts and some videos still block embedding or
  are hidden by ad blockers; the “Watch on Facebook” link is the fallback.
  YouTube thumbnails/players come from Google, and Facebook embeds may set
  cookies.
- Fonts are loaded from Google Fonts, so the page needs an internet connection
  to show the intended typefaces (system fallbacks are used offline).

## Before going fully public

1. Confirm the Mission and Vision wording with the administration, then verify
   school history, programs and statistics.
2. Replace introductory copy with approved school messaging.
3. Replace the sample entries in `data/gallery.json` and `data/news.json` with
   real, approved content and photographs.
4. Add verified contact details (phone/email) if the school wants them public.
5. Add a privacy notice before introducing any forms or student information.
6. Remove the `noindex, nofollow` meta tag once the site is ready to be found.
