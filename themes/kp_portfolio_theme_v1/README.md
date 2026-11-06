# KP Portfolio Theme: a Hugo portfolio theme

A dark, Art Deco portfolio for game developers, set in a cursed 1920s city at night. It is plain
Hugo: no npm, no framework and no build tools. Everything you write lives in Markdown and YAML.

The home page is one long page with Experience, Projects, Blog, About, Favourite Games and Contact.
`/projects/` and `/blog/` list everything, and each project and post has its own page. It also has
site search, tag pages, an RSS feed, a day and night theme, and keyboard shortcuts. One thing it
doesn't advertise: double-click a favourite game's record and the whole site takes on that game's
colours. See [Game colours](#game-colours).

## Requirements

- [Hugo](https://gohugo.io/installation/) 0.169 or newer, extended edition. Check with `hugo version`.
- [Git](https://git-scm.com/), if you add the theme as a submodule.

Nothing else: no Node, npm or Go.

## Quick start

Try the theme on its sample content, from this folder:

```sh
cd exampleSite
hugo server --themesDir ../..        # preview at http://localhost:1313, drafts hidden
hugo server --themesDir ../.. -D     # include drafts
```

Built and tested on Hugo 0.169 extended. Project covers are converted to WebP at build time, so
use the extended edition if a build fails on image processing.

## Publish the theme as its own repo

This folder is self-contained, so it can become a repo as it stands:

```sh
cp -r themes/kp_portfolio_theme_v1 ~/kp_portfolio_theme_v1
cd ~/kp_portfolio_theme_v1
printf 'public/
resources/_gen/
.hugo_build.lock
' > .gitignore   # so a preview's generated files aren't committed
git init -b main && git add . && git commit -m "KP Portfolio Theme theme"
git remote add origin git@github.com:YOUR-NAME/kp_portfolio_theme_v1.git
git push -u origin main
```

To keep this folder's history, run `git subtree split --prefix=themes/kp_portfolio_theme_v1 -b kp_portfolio_theme_v1`
in the original repo instead, and push that branch.

## Use the theme in a new site

```sh
hugo new site my-portfolio --format toml
cd my-portfolio
git init
git submodule add https://github.com/YOUR-NAME/kp_portfolio_theme_v1.git themes/kp_portfolio_theme_v1

# Sample content, data, images and config, to edit
cp -r themes/kp_portfolio_theme_v1/exampleSite/content themes/kp_portfolio_theme_v1/exampleSite/data .
cp -r themes/kp_portfolio_theme_v1/exampleSite/assets .
cp themes/kp_portfolio_theme_v1/exampleSite/hugo.toml .

printf 'public/
resources/_gen/
.hugo_build.lock
' > .gitignore
hugo server
```

No repo yet? Copy this folder to `themes/kp_portfolio_theme_v1` in place of the submodule line. The
folder must keep the name set by `theme` in `hugo.toml`.

Then work down this list:

1. In `hugo.toml`, set `baseURL`, `title` and everything under `[params]`.
2. Get your own contact form key. See [Contact form](#contact-form).
3. Replace the mark. See [Things to change for a new owner](#things-to-change-for-a-new-owner).
4. Rewrite `content/` and `data/`. Delete `assets/images/samples/` once nothing uses its images.
   When you delete a sample project, also delete or fix anything that names it, or the build fails:
   `sample-post.md` names `sample-project` in `related_projects`.

**Keep `_merge = "deep"` in your `hugo.toml`.** It pulls in the theme's own `hugo.toml`. Without it
a site still builds, but with no error at all it loses search, `robots.txt` and the theme's syntax
colours, and gains `categories` pages and a site-wide RSS feed.

Your site's files always win: anything at the same path in your project replaces the theme's copy,
so you can change a template, stylesheet or script by copying it from
`themes/kp_portfolio_theme_v1/` to the same path in your site. Your images, such as project covers,
go in your site's `assets/`.

Nothing else is required. A missing data file or section page just removes that section, along with
any hero button that pointed to it. Some parts depend on a page:

| Part | Needs |
| --- | --- |
| Roles, Skills, Certifications | `content/experience.md` |
| Education | `content/about.md` |
| Favourite games | `content/games.md` and `data/games.yaml` |
| Testimonials | A `projects` entry in the menu, if you define your own |

### Add a post or project

```sh
hugo new content blog/my-post.md
hugo new content projects/my-project.md
```

Each new file starts as a draft, in TOML front matter between `+++` lines, with a `title` and `date`.
The examples in this README use YAML between `---` lines. Either works, so long as a file sticks to
one. To change what new files start with, edit `archetypes/default.md` in your site.

### Update the theme

```sh
git submodule update --remote themes/kp_portfolio_theme_v1
```

Commit the result. To clone your site on another machine, use `git clone --recurse-submodules`, or
the theme folder will be empty. Files you copied into your site don't update with the theme, so
compare them after an update.

## Configuration: `hugo.toml`

| Setting | What it does |
| --- | --- |
| `baseURL` | Your live address. Canonical links, sharing and RSS use it. Use a domain or subdomain root: see the note below. |
| `locale` | The page's language, such as `en-us`, set on `<html lang>` and in sharing metadata. The theme's own wording stays English. |
| `title` | Your name: browser tabs, page metadata, the footer copyright, the RSS title and, by its first word, the hero. |
| `theme` | The theme's folder name in `themes/`. |
| `_merge` | Keep it as `"deep"`. See [Use the theme in a new site](#use-the-theme-in-a-new-site). |
| `params.brand` | The word beside the mark in the navbar, and the start of the contact form's email subject. Without it the mark stands alone. |
| `params.description` | The hero intro, and the default search and sharing description. |
| `params.availability` | A short line in the hero's plate, such as `Open to senior tools roles · Remote/EU`. Delete to hide. |
| `params.email` | Contact links and the form's fallback. Delete to hide. |
| `params.resume` | Resume link and the `R` shortcut. Delete to hide. |
| `params.images` | Optional, a list with the default image for link previews, such as `["images/share.png"]`. The path is inside `static/`. Without it, shared links have no image. |
| `[params.contact_form]` | See [Contact form](#contact-form). |
| `[[params.social]]` | Links in the Contact section and footer, each with a `name` and `url`. Add as many as you like. |
| `[[menus.main]]` | Optional. Replaces the theme's navbar. See [Navigation](#navigation). |

**Subfolders.** Most links follow a `baseURL` such as `https://example.com/portfolio/`, but these
don't yet, and lead to the domain root: the navbar brand, the 404 page's home link, and search
results for anything on the home page or under Upcoming.

## What to edit

| To change | Edit |
| --- | --- |
| Landing greeting and tagline | `content/_index.md` |
| Landing intro | `params.description` in `hugo.toml` |
| About text | `content/about.md` |
| Contact note | `content/contact.md` |
| Experience intro | `content/experience.md` |
| Games intro | `content/games.md` |
| Projects and Blog list intros | `content/projects/_index.md`, `content/blog/_index.md` |
| Availability line | `params.availability` in `hugo.toml` |
| Shipped titles | `data/shipped.yaml` |
| Testimonials | `data/testimonials.yaml` |
| Roles | `data/experience.yaml` |
| Skills | `data/skills.yaml` |
| Education | `data/education.yaml` |
| Certifications | `data/certifications.yaml` |
| Upcoming work on `/projects/` | `data/upcoming.yaml` |
| Favourite games | `data/games.yaml` |
| Projects | `content/projects/<name>.md` |
| Blog posts | `content/blog/<name>.md` |

Order in each YAML file is display order, so put the most recent first.

## Content reference

### Section pages

`about.md`, `contact.md`, `experience.md` and `games.md` in `content/` each fill a home page section
and have no page of their own. The text below the front matter is the section's intro.

```yaml
title: About               # the section's heading
description: Who I am.     # search and sharing text
build:                     # keep this: it stops /about/ from being built as a page
  render: never
  list: never
```

`content/projects/_index.md` and `content/blog/_index.md` work the same way, without `build`, and
their text is the intro on `/projects/` and `/blog/`. The blog's also turns on the RSS feed:

```yaml
title: Blog
description: Technical notes.
outputs: [html, rss]       # remove to drop the feed, its footer link and its <head> link
```

### Landing page: `content/_index.md`

```yaml
greeting: Hi, I am                 # the small line above the large name
tagline: Worlds, systems & tools.  # the big line across the hero
```

The tagline can be any length. About 25 characters fills the row at full size. On desktop a longer
line shrinks to stay on one row, down to half size, and then wraps. Phones wrap it at full size.

The large name is the first word of `title` in `hugo.toml`, and the intro is `params.description`.
The plate in the hero and the home page's browser tab read the first role in
`data/experience.yaml`.

### Roles: `data/experience.yaml`

```yaml
roles:
  - title: Technical Designer
    company: Example Studio
    period: Feb 2024 – Present   # keep the spaced en dash: the plate's Since shows what's before it
    location: Your City
    summary: One line on the role.          # optional
    duration: 2 yrs                         # optional: replaces the length worked out from period
    highlights:                             # optional, as many as you like
      - stat: −33%                          # every field is optional
        label: Cook time
        title: Incremental asset builds
        description: Rebuilt the cook step to skip unchanged assets.
        project: asset-validator            # a file in content/projects/ without .md
      - Something you achieved.             # plain text
```

A role's panel has two columns. The left holds the `summary` and the time in the role, worked out
from `period` when it reads `Mon YYYY – Mon YYYY` or `Mon YYYY – Present`. A current role's
time is counted when the site builds, so rebuild now and then to keep it current. The right column
shows the highlights as cards.

A highlight with a `stat`, `label` or `title` gets its own card. Text-only highlights, written as
plain text or as a `description` (or the older `text`) on its own, share one card after the others.
A `project` links the card's title, or adds a See the project link when there's no title. A
`project` with no matching file fails the build.

A role with a `summary` or `highlights` becomes clickable on the lane and opens its panel. Without
either, it stays plain text. Once JavaScript runs, each clickable stop shows a View role cue and the
open one reads Showing below.

### Shipped titles: `data/shipped.yaml`

The strip directly under the hero shows the titles marked `featured`. If any are left unmarked, a
See all link opens a dialog listing every title, with `profile` at its foot. If none are marked, the
strip shows them all. Delete the file, or leave `titles` empty, to hide it. Without JavaScript the
strip stays but the dialog can't open.

```yaml
profile:                        # optional, a link to your full credits
  label: All credits on MobyGames
  url: https://www.mobygames.com/person/your-id/
titles:
  - title: Lantern Road
    featured: true              # show in the strip
    studio: Tin Whale Games     # optional
    year: 2024                  # optional
    platforms: [PC, Switch]     # optional
    links:                      # optional, such as Steam or MobyGames
      - label: Steam
        url: https://store.steampowered.com/app/your-id/
```

### Testimonials: `data/testimonials.yaml`

A short row after Projects: three quotes on desktop, two on tablets and one on phones. Delete the file
to hide it. Use real quotes with each person's permission, and keep each under about 40 words.

```yaml
entries:
  - quote: What it was like to work with you.
    name: Their Name
    role: Their Role            # optional
    company: Their Studio       # optional
    url: https://example.com    # optional, links their name
    image: images/people/their-name.jpg   # optional, in assets/
```

Pictures are cropped to a small square, so any shape works. Without one, a placeholder silhouette
shows instead. A path that doesn't exist fails the build.

The arrows move one quote and wrap at the ends. The row also moves on every 7 seconds (`DELAY` in
`testimonials.js`), and holds while hovered, focused by keyboard or off screen. A button pauses it,
and reduced motion starts it paused. With too few quotes to scroll, the buttons hide and it stays
still. Without JavaScript it scrolls by hand.

### Skills: `data/skills.yaml`

```yaml
groups:
  - name: Game Engines
    slot: moss       # optional colour: ember (default), moss or violet
    icon: engine     # optional: engine, code, layers, brush, branch or grid
    summary: Optional line above the chips.
    items: [Unreal Engine 4/5, Unity]
```

### Education: `data/education.yaml`

```yaml
entries:
  - course: B.Sc. Computer Science
    institution: Example University
    grade: First Class
    date: May 2023
    image: images/academic/university.svg   # optional, inside assets/, any wide image or SVG
```

The theme includes `university.svg`, `school.svg` and `hall.svg`. These are invented buildings, not
real campuses. Keep important detail in the top third, because text covers the rest.

### Certifications: `data/certifications.yaml`

```yaml
entries:
  - name: A Certification
    issuer: An Issuer
    date: Apr 2020
```

### Upcoming work: `data/upcoming.yaml`

```yaml
projects:
  - name: A Work in Progress
    progress: 30     # percent
```

### Favourite games: `data/games.yaml`

Each game is a 78 rpm record.

```yaml
games:
  - title: Game One    # required
    blurb: Why it stays installed.   # required
    year: 2020         # optional
    genre: Genre       # optional
    url: https://example.com   # optional
    hue: 12            # optional, 0-360 (default 200), the paper label's colour and the site's colour for this game
    cover: images/games/my-game.jpg   # optional art of any shape in assets/, replaces the title on the label
    palette:           # optional, exact colours for this game. See Game colours.
      brass: ["#a33a1c", "#e8502a"]
```

Without JavaScript, or where the arc doesn't fit, this becomes a plain list.

#### Game colours

Double-click, double-tap or press Enter twice on a record to recolour the site around that game. The
choice is remembered on every page and on later visits. Repeat on the same record to go back, or on
another to switch. While a game's colours are on, the shortcuts legend also offers Original colours,
and phones show its button so they can reach it. Layout, type and the day and night toggle stay as they are.

Each game gets a full palette from its `hue` alone: lightness and chroma are fixed in
`assets/css/game-palettes.css`, so text stays readable (WCAG AA) on every hue. The skyline, moon,
souls, posters, education cards and navbar mark all follow.

For exact colours, add `palette` with any tokens from the top of `main.css`, as `[day, night]` or a
single value for both. Tokens you leave out still come from `hue`. The build fails if a `#rrggbb` text
colour falls under 4.5:1 on a surface, in either theme.

```yaml
- title: Game One
  hue: 12
  palette:
    ground: ["#f2e4d0", "#120c08"]
    brass: "#e8502a"
```

The game is stored by its title, so renaming one sends visitors who chose it back to the original
colours. Older browsers without relative CSS colours also keep the original colours.

### Achievements: `data/achievements.yaml`

Hidden goals that slide in a plate reading "Achievement Unlocked:" and the title. Each unlocks once per browser. Delete the file to turn them
all off.

```yaml
achievements:
  - title: NavMesh Boundary Breached.
    when: [overscroll, zoom-out]   # One trigger or a list. Any of them unlocks it.
  - title: Platinum Trophy.
    when: all-projects
    hint: Leave no project unopened.  # Optional: shows in the list of achievements.
    icon: trophy                   # Optional: mesh, bug, trophy, egg or gimbal, on the plate and in the list. Anything else is a diamond.
    only: desktop                  # Optional: desktop or mobile. Elsewhere it's hidden and left out of the count.
    particles: true                # Optional: screen-wide embers and a gilded plate.
```

Clicking the copyright line in the footer opens a list of every achievement, unlocked or not, and fires `event:achievements-open`, which
is what unlocks "Found the Easter Egg." Until someone opens it once, a 👀 beside the line glances
about every few seconds as a hint. Without JavaScript the line stays plain text.

| Trigger | Unlocks when a visitor |
| --- | --- |
| `overscroll` | Keeps scrolling, swiping or pressing Down at the very bottom of a page |
| `zoom-out` | Lowers browser zoom below where it was when the page loaded |
| `devtools` | Opens docked DevTools, which squeezes the viewport, or presses a DevTools shortcut with the page focused |
| `rotate` | Turns a phone or tablet on its side |
| `all-projects` | Has opened every project's page, over any number of visits |
| `click:<selector>` | Clicks anything matching a CSS selector, such as `click:[data-theme-toggle]` |
| `event:<name>` | Is on a page when a script runs `document.dispatchEvent(new Event('<name>'))` |

Browsers don't report zoom or DevTools, so those two are heuristics. A page loaded already zoomed out can't be detected, and a large
browser sidebar opening can pass for docked DevTools. To add a trigger, add a function to `triggers` in `assets/js/achievements.js`. To add an icon, add a path to `layouts/_partials/achievement-icon.html`. Desktop means a primary pointer that can hover, so a touch laptop counts and a tablet doesn't.

To see one again, run `localStorage.removeItem('achievements')` in the console, and `localStorage.removeItem('pieces')` for project progress.

### Projects: `content/projects/<name>.md`

```yaml
title: Asset Validator
summary: One or two sentences, used on cards and at the top of the page.
featured: true                  # show on the home page (the first 4)
weight: 10                      # lower appears first
poster_text: "AV"               # optional, replaces the poster's initials
poster_scene: lighthouse        # optional, picks the poster's scene
role: Technical Designer        # optional
year: 2024                      # optional
status: Shipped                 # optional, any words; state only what is true
tools: [Python, Perforce]       # optional
engines: [Unreal]               # optional, a filter on /projects/
disciplines: [Tools, Gameplay]  # optional, a filter on /projects/
toc: true                       # optional, lists the page's headings
cover: images/projects/asset-validator.png   # optional, in assets/, shown on the project page
cover_alt: What the cover shows              # read aloud by screen readers
cover_still: images/projects/asset-validator_still.png  # required if cover is a GIF
links:                          # optional, the first is the main button
  - label: Source
    url: https://example.com
```

Posts and projects also take `description`, which replaces `summary` in the page's search and sharing
description, and `images: [images/share.png]`, a link preview image from `static/` for that page.
Covers aren't used for link previews.

**Filters.** `/projects/` offers a group for `engines` and one for `disciplines` once a group has two
different values, and a project with neither appears only under All. Spell a value the same way on
every project. A filtered view has its own address, so `/projects/?engine=unreal&discipline=tools`
can be sent as a link. Without JavaScript the filters stay hidden and every project shows.

**Posters.** Each card shows a Deco poster generated at build time. Its letters come from the title's
initials, using the part before any ` - ` and skipping words like "and" and "the". Its colour and
details come from a hash of the title, so changing the title changes the poster. `poster_text`
changes the letters only, and longer text shrinks to fit.

Ten scenes are dealt across your projects, and none repeats until all ten are used: `skyline`,
`sunburst`, `ziggurat`, `peaks`, `lighthouse`, `airship`, `viaduct`, `clockwork`, `castle` and
`constellation`. Older projects deal first, so a new project keeps the others as they are. Set
`poster_scene` to choose one yourself. To add a scene, put a partial in `layouts/_partials/posters/`
and list its name in `cover-art-scenes.html`.

**Covers.** The real image appears on the project page and as a thumbnail on linked posts. Any shape
works, because it sits whole on a blurred copy of itself. Without one, the project page shows the
poster instead.

**Animated covers** never autoplay. The page shows `cover_still`, and the animation runs on hover,
focus or the play button. Pick a frame that shows the finished image: a GIF's first frame is often
blank.

### Blog posts: `content/blog/<name>.md`

```yaml
title: How the validator works
summary: Shown in search and metadata.
date: 2026-02-01
draft: true                         # hidden until removed
tags: [tooling]                     # creates /tags/tooling/
related_projects: [asset-validator] # optional
toc: true                           # optional, lists the post's headings
cover: images/posts/diagram.png     # optional, shown above the post
cover_alt: What the image shows
```

The home page shows the latest 3 posts. With none published, it shows "Technical posts are on the
way."

**Linking posts to projects.** Declare the link once, on the post, using the project's file name
without `.md`. The post gains a "From the project" link, and the project page gains a "Technical
write-ups" section. A post can name several projects. A name that matches no project fails the
build, so a typo can't ship as a broken link. The same goes for a published post naming a draft
project.

### Table of contents

Add `toc: true` to a post or project to list its `##` and `###` headings. The list stays beside the
text as you scroll. Below 64rem it sits above the text.

### Shortcodes

Posts and projects can use these in the Markdown body. The sample post and sample project show each
one with its code, so they're the quickest way to see what's available.

| Shortcode | Use | From |
| --- | --- | --- |
| `callout` | A note, tip or warning. Takes `type` and `title`, and any other `type` fails the build. | Theme |
| `gallery` | Lays out the `figure` shortcodes inside it in a grid. | Theme |
| `stats`, `stat` | A row of headline numbers. Each `stat` takes `label` and `value`. | Theme |
| `figure` | An image with a caption. A `src` is looked up in `assets/`. | Hugo |
| `highlight` | Code with line numbers and picked-out lines. | Hugo |
| `details` | A collapsible section. | Hugo |
| `youtube` | A video embed. | Hugo |
| `relref` | A link to another page, which fails the build if the page is missing. | Hugo |

To add one, put a template in `layouts/_shortcodes/` and style it under `/* Shortcodes */` in
`main.css`.

## Contact form

The form works with any provider that accepts a normal form post and answers in JSON. It sends
`name`, `email` and `message`, plus `access_key` and `subject` when a key is set, and
`h-captcha-response` when a captcha is set.

For [Web3Forms](https://web3forms.com):

1. Enter your email on their site to get an access key.
2. Add it to `hugo.toml`:

   ```toml
   [params.contact_form]
     action = "https://api.web3forms.com/submit"
     access_key = "your-key"
   ```

3. Send yourself a real test message from the live site.

The key is visible in the page source, which is how Web3Forms is designed to work. For a provider
such as Formspree, set `action` to your form's URL and remove `access_key`.

A provider that hasn't answered in 15 seconds counts as a failed send, and a failed send keeps the visitor's message. With `action` empty, the form opens the visitor's email app instead, and with `params.email` empty too, the form is removed. A hidden `botcheck` field
quietly drops simple spam bots. The email subject starts with `params.brand`.

### Captcha

To add an [hCaptcha](https://www.hcaptcha.com) check above the send button, set a site key. On a
free Web3Forms plan, use their shared key and turn hCaptcha on for your form in the Web3Forms
dashboard:

```toml
[params.contact_form]
  captcha_sitekey = "50b2fe65-b00b-4b9e-ad62-3ba471098be2"
```

Your own hCaptcha key works only on a paid Web3Forms plan. A key the provider doesn't recognise
shows a working widget, but sends fail.

The widget follows the light and dark theme, and the form won't send until it's solved. Switching
theme mid-way clears a solved check. Leave the key empty for no captcha.

The browser check alone stops nobody determined: your form provider has to verify
`h-captcha-response`. Web3Forms does this once hCaptcha is on. With another provider or your own key,
give the provider your hCaptcha secret key, and never put the secret in `hugo.toml`.

## Navigation

The theme's `hugo.toml` has a Home entry and one for each built-in section. To change the navbar, define
`[[menus.main]]` in your site's `hugo.toml`. Your entries replace the theme's completely, so copy all
the ones you want to keep. The menu also decides the home page: a section appears only if it has an
entry, in the order of the weights.

```toml
[[menus.main]]
  name = "Experience"        # the label
  identifier = "experience"  # the section to show; also highlights this link on its pages
  url = "/#experience"       # the section's id
  weight = 10                # the order
```

The built-in identifiers are `home`, `experience`, `projects`, `blog`, `about`, `games` and `contact`.
An entry with any other identifier is a plain link. Two parts have no entry of their own: Shipped
always sits under the hero, and Testimonials follow the `projects` entry and go with it.

The number shortcuts and the legend follow this menu automatically, so `1` is the first entry.

On phones and tablets the menu becomes a tab bar along the bottom of the screen. Up to five entries appear as tabs.
A longer menu keeps Contact and the first entries, and the rest open from a More tab, Home included,
so put the ones you want closest to hand first. Away from the home page, an entry with its own list
page, such as Projects, links there. Icons are in `layouts/_partials/nav-icon.html`, keyed by `identifier`, and an
entry with no icon there gets a diamond.

## Built-in behaviour

| Feature | How it works | Change it in |
| --- | --- | --- |
| Loader | Two gates part on the first page of a visit, opening after about 1.1 seconds at most. Skipped with reduced motion or no JavaScript. | `.loader` in `main.css`, timing at the top of `site.js` |
| Section glide | Links and keys ease to a section. | `glide` in `nav.js` |
| Settling | On a mouse wheel, stopping within 9% of a screen of a section settles onto it. Touch screens scroll freely. | `settle` in `nav.js` |
| Records | Scrolling rolls them along an arc. The last one holds for 60% of a screen so a flick can't skip it. | `games.js`; the hold is `160svh` in `main.css` and `last + 0.6` in `nav.js` |
| Souls | Drifting particles in the hero, paused off screen. | `souls.js` |
| Search | `/search.json` is built from `layouts/home.searchindex.json`. Add new data files there to index them. | `site.js` |
| Theme | Night by default. A visitor's choice is remembered. | `head.html`, tokens in `main.css` |
| Achievements | A plate once per browser, on triggers set in `data/achievements.yaml`. Reduced motion fades it in and drops the embers. | `achievements.js`, `.achievement` in `main.css` |
| Game colours | Two presses on a record within 400 ms, including one that rolled away after the first press. On a keyboard, two presses on the same record with no time limit. | `recolour` in `games.js`, `game-palettes.css` |

Reduced motion turns off the loader, souls, settling, parallax and record spin, and souls stop at once if it's turned on mid-visit. Core content and
contact links are plain HTML, with JavaScript as an enhancement.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/` or `Ctrl K` | Search |
| `?` | Show the legend |
| `1`–`9` | Jump to a menu item |
| `J` / `K` | Next or previous section, home page only |
| `0` | Back to the top |
| `T` | Switch theme |
| `R` | Open resume |
| `G` | Original colours, while a game's colours are on |
| `Esc` | Close |

The legend has a switch that turns off every single key, and `Ctrl K` keeps working. The keys are in `site.js` and `nav.js`, and the legend is `layouts/_partials/shortcuts.html`. Update
the legend when you change a key.

## Customising the look

Everything here, and every "Change it in" file above, lives in the theme. To keep a change, copy the
whole file to the same path in your site and edit that copy, because edits inside a submodule are
lost when it updates. There is no separate file for small CSS additions, so `assets/css/main.css` is
copied in full.

**Colours.** The tokens are at the top of `assets/css/main.css`. Each is
`light-dark(day value, night value)`, so change both. The footer, posters and education cards stay
night-coloured in both themes by setting `color-scheme: dark`, which picks the night value of every
token. Records stay black, and their colours are set directly in their CSS block.

**Spacing.** `--gutter` sets the side margins, `--section` the gap below a section, `--section-top`
the gap above its heading, and `--block` the gap between parts of a section.

**Fonts.** There are three, served from `static/fonts/`:

| Font | Used for | CSS variable |
| --- | --- | --- |
| League Gothic | Big uppercase headings | `--display` |
| Federo | Navigation, buttons and small headings | `--label` |
| Jost | Body text, dates and numbers | `--body` |

To swap one, add the `.woff2` to `static/fonts/`, then update its `@font-face` rule and variable in
`main.css`. If you replace League Gothic, also update the preload in `head.html`. New display fonts
may need the hero tagline size adjusting, because it is tuned to League Gothic's narrow width.

**Skyline.** The hero uses `assets/images/skyline-back.svg` and `skyline-front.svg`, both generated
once and inlined into the page. To replace them, keep the classes `skyline`, `skyline-back` or
`skyline-front` on the `<svg>`, and `sky-far`, `sky-mid`, `sky-near` and `sky-win` on its paths, so
they keep following the theme.

### Things to change for a new owner

These are not in the config. Copy the file into your site to change it. The theme's wording is written
directly into its templates in English, with no translation files, so this is also how to translate it:

| What | Where |
| --- | --- |
| The mark | Add your own `static/favicon.svg` and `layouts/_partials/loader-glyph.html` to your site |
| Hero plate labels (Role, Studio, Based in, Since) and hero buttons | `layouts/home.html` |
| Headings: Skills, Certifications | `layouts/_partials/sections/experience.html` |
| Heading: Academic Background | `layouts/_partials/sections/about.html` |
| Headings: Shipped, All credits | `layouts/_partials/shipped.html` |
| Heading: Testimonials | `layouts/_partials/testimonials.html` |
| "Upcoming" heading | `layouts/projects/list.html` |
| Contact form labels and button | `layouts/_partials/sections/contact.html` |
| Contact form messages | `assets/js/contact.js` |
| "Technical posts are on the way." | `layouts/_partials/sections/blog.html` |
| "Technical write-ups" | `layouts/_partials/related-posts.html` |
| "On this page" | `layouts/_partials/toc.html` |
| "Achievement Unlocked:" and "Achievements" | `layouts/_partials/achievements.html` |
| Page not found text | `layouts/404.html` |
| Search placeholder and messages | `layouts/_partials/search.html`, `assets/js/site.js` |

## Project structure

```text
assets/
  css/main.css        all styling; tokens at the top
  css/game-palettes.css   the per-game colours, built from data/games.yaml
  images/             the hero skyline
  js/
    site.js           loader, role panels, theme, covers, search, shortcuts
    nav.js            active nav link, glide, settling, J and K
    games.js          the records and game colours
    souls.js          hero particles
    achievements.js   hidden achievements
    contact.js        form sending
    filter.js         project filters
    credits.js        the shipped credits dialog
    testimonials.js   the testimonial row
exampleSite/          sample content, data and config to start from
hugo.toml             the config the theme needs
theme.toml            theme details
layouts/
  baseof.html         page shell and loader
  home.html           hero, then the sections in menu order
  home.searchindex.json   builds /search.json
  page.html, list.html, 404.html
  blog/, projects/    list and detail pages
  _shortcodes/        callout, gallery, stats
  _partials/
    sections/         one file per home page section
    cover-art*.html   generated posters
    posters/          the scenes they draw
    tabbar*.html      phone navigation
    nav-icon.html     its icons
    cover.html        real project images
    project-facts.html   the plate beside a project
    project-filters.html the filters on /projects/
    shipped.html      the strip under the hero and its dialog
    shipped-title.html   one credit
    testimonials.html the row after Projects
    read-on.html      the band that ends a post or project
    toc.html          the table of contents
    loader-glyph.html the shape in the loader's mark
static/               default favicon and fonts
```

`nav.js`, `games.js`, `souls.js`, `contact.js`, `credits.js` and `testimonials.js` load on the home page only, and `filter.js` on
`/projects/` only.

## Extending it

**Add a home page section:**

1. Create `content/<name>.md` with `build: { render: never, list: never }` in the front matter.
2. Create `layouts/_partials/sections/<name>.html` with `<section id="<name>" class="section">`. Add
   the `band` class for the raised background.
3. Add a `[[menus.main]]` entry with `identifier = "<name>"` and `url = "/#<name>"`. This replaces
   the theme's menu, so copy its entries from the theme's `hugo.toml` too.

Glide, settling, the active nav link and the number keys pick it up automatically.

**Add a standalone page:** create `content/<page>.md`, which renders with `layouts/page.html`, and
link to it with `url = "/<page>/"` in the menu.

## Before you publish

- Set a real `baseURL`.
- Search `content/`, `data/` and `hugo.toml` for sample text, which shows on the live site: `Your `,
  `Their `, `example.com`, `your-name`, `your-id` and `Alex Morgan`.
- Remove `draft: true` from anything ready to publish.
- Send a real test message through the contact form.
- Run `hugo --minify` and upload `public/` to any static host.
- Check the 404 page on your host. Most static hosts serve `404.html` automatically.

### Hosting

Any static host works, by uploading `public/` by hand or building from your repo. If a host builds
the site for you:

- The build command is `hugo --minify` and the output folder is `public`.
- Pin Hugo to 0.169 or newer, extended. Many hosts read a `HUGO_VERSION` environment variable and
  otherwise use an older default that can't build this theme.
- Make sure the build fetches submodules, or the theme will be missing. In GitHub Actions, that's
  `submodules: recursive` on `actions/checkout`.
- GitHub Pages project sites live in a subfolder, so see the note on
  [subfolders](#configuration-hugotoml). A user site or custom domain avoids it.
