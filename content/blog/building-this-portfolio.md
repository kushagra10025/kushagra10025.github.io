---
title: "Building this portfolio with Hugo instead of hand-written HTML"
summary: Why this site moved from hand-written HTML, CSS and JavaScript to Hugo and a custom theme, how content, diagrams and images flow through one build, the checks every page goes through, and the plan to keep my resume in sync with the site.
date: 2026-11-06
tags: [hugo, web, tooling, workflow, github-actions]
related_projects: [portfolio-site]
toc: true
cover: images/projects/portfolio/cover.png
cover_alt: The portfolio home page at night, with a full moon over an Art Deco skyline, the headline "Worlds, systems & tools." and a plate reading "Hi, I am Kushagra."
---

This site has been rebuilt several times since 2020, and every version until this one was
hand-written HTML, CSS and JavaScript. That works for a single page. It works less well for a
portfolio, where the same facts (a role, a shipped game, a project) appear in several places.

The current version is built with [Hugo](https://gohugo.io/), a static site generator, and a theme I
designed for it. Content is Markdown and YAML, the theme turns it into pages, and GitHub Actions
builds and publishes it on every push. This post covers why I made that switch, how a page goes from
a text file to the live site, and what I want to build next: one source for both this site and my
resume. The [project page]({{< relref "projects/portfolio-site" >}}) has the screenshots and stack.

## Where it started

The repository's history shows each earlier version:

| Year | Version | What it was |
| ---- | --- | --- |
| 2021 | Template site | An HTML template with jQuery plugins and Sass; its compiled `main.css` was 3,909 lines |
| 2023 | 3D portfolio | A built Three.js bundle committed to the repo, with Draco and KTX2 decoders and a scene file I compressed from 16 MB to 3 MB |
| 2026 | Hugo | This site |

Every one of those stored content inside markup. Adding a role meant finding the right `<div>` and
copying its siblings' structure; changing how roles looked meant changing every copy.

## Why Hugo instead of plain HTML, CSS and JavaScript

The browser still gets plain HTML, CSS and JavaScript. The difference is in what I edit.

| | Hand-written | This site |
| --- | --- | --- |
| Adding a role | Copy and edit a block of HTML | Add a few lines to `data/experience.yaml` |
| Adding a project | New HTML page, plus a card on the home page | One Markdown file; the card, the project list and the search index update |
| Changing a layout | Every copy of the markup | One template |
| Images | Resize and convert by hand | Resized to WebP during the build |
| A missing image | A broken image on the live site | The build fails and names the file |
| Tooling to install | Whatever the template needs | One Hugo binary, no npm |

Hugo also gives me tag pages, an RSS feed and a JSON search index without writing them. The whole
site builds in about 250 ms once images are cached, and in about 3.6 s from cold, when it processes
every image, on my machine.

## Content as data

Everything on the home page that has a repeating shape lives in YAML: roles, shipped titles,
skills, certifications, education, testimonials, favourite games. A role looks like this:

```yaml
- title: Technical Designer
  company: Ubisoft India
  location: Pune, MH, IND
  summary: Driving tool development and workflow optimization...
  highlights:
    - stat: 50%
      label: Efficiency Boost
      title: Streamlined Content Creation
```

Order in the file is order on the page, and a section with no data file disappears along with any
button that pointed to it. Projects and posts are Markdown with front matter: a project's role,
year, status, tools and links fill the facts plate beside it, and `featured: true` with a `weight`
puts it on the home page.

## Overrides instead of edits

The theme sits in `themes/kp_portfolio_theme_v1/` and the site never edits it. Hugo looks up every
template in the site's own `layouts/` before the theme's, so the site changes the theme by adding
files at the same path. This site adds four shortcodes that way:

| Shortcode | Does |
| --- | --- |
| `diagram` | Inlines an SVG so it can use the site's colour tokens |
| `themed-figure` | Shows the light or dark screenshot to match the theme, resized to WebP |
| `video` | A self-hosted MP4 with a resized poster |
| `stat` | Replaces the theme's stat tile to add a `unit` that isn't uppercased |

Keeping the theme untouched means it can become its own repository and be updated without merging
my changes into it.

## Diagrams that follow the theme

The site has a day and a night theme, and a diagram drawn with fixed colours looks wrong in one of
them. So diagrams here are SVG files with no colours in them, only classes:

```svg
<rect class="node-focal" x="340" y="152" width="220" height="80" rx="6"/>
<text class="t-name" x="450" y="188" text-anchor="middle">Hugo build</text>
```

The `diagram` shortcode inlines the file into the page, where a small stylesheet maps those classes
to the theme's CSS variables:

```css
.dg .node-focal { fill: color-mix(in srgb, var(--brass) 12%, var(--ground-raised)); stroke: var(--brass); }
.dg .t-name { fill: var(--text); font: 600 15px var(--body); }
```

Switch the theme and every diagram switches with it. Because the SVG is inlined, its marker and title
ids are global to the page, so each diagram prefixes its own. Every diagram also follows the same
layout rules: right-angled connectors, labels on an opaque backing, at most nine nodes, and a legend
strip at the bottom.

{{< diagram src="diagrams/portfolio/build.svg" caption="This diagram is one of those SVGs. Toggle the site theme and it changes with it." >}}

## Images and video at build time

Screenshots of an app with light and dark modes come in pairs. `themed-figure` takes both, resizes
them to WebP and shows the one that matches the site theme. Large stills used directly get the same
treatment before they're added: the NudgeJudge launch stills went from about 500 KB to about 40 KB
each.

Videos are H.264 MP4 with the index at the start of the file, so the browser can start playing
before the whole file has downloaded. A video recorded with the index at the end gets that index
moved to the front before it goes into the site.

## Checks before publishing

A page isn't done when it builds. Each new page goes through the same checks:

1. **Build.** `hugo --quiet` must finish with no errors. The shortcodes call `errorf` for a missing
   image, diagram, video or poster, so a typo in a path stops the build.
2. **Screenshots in both themes.** A local build is screenshotted with Playwright, once with the day
   theme and once with the night theme, plus each diagram on its own.
3. **Look at every screenshot.** No arrow through text, no clipped labels, figures readable.
4. **Phone width.** At a 390 px viewport, the page must not scroll sideways. Wide diagrams scroll
   inside their own box.
5. **Writing rules.** No em or en dashes in the content, sentence-case headings, and every number
   on a page traced to a source.

The first and last checks also run in CI, so they can't be skipped.

## Deploying with GitHub Actions

The workflow in `.github/workflows/hugo.yml` runs on every push to `master`:

1. Install Hugo 0.169 extended, the same version I build with locally.
2. Check out the repository with full history.
3. Build with `hugo --gc --minify`, using the base URL that GitHub Pages reports.
4. Fail if any content file contains an em or en dash.
5. Upload `public/` and deploy it to GitHub Pages.

`public/` is in `.gitignore`. The repository holds only sources, and the site that visitors see is
always a fresh build of them.

## Planned: one source for the site and the resume

My resume and this site say the same things in different formats, and today they're edited
separately. The resume link in the site's settings points to a separate PDF on Google Drive. The plan is to
make the YAML in `data/` the single source for both, in both directions.

{{< diagram src="diagrams/portfolio/resume-sync.svg" caption="The plan. Solid lines work today; dashed lines are planned." >}}

- **Site to resume.** A generator reads the same YAML files Hugo reads and produces the resume PDF.
  Updating a role on the site updates the resume on the next build, and the site's resume link
  points to the generated file.
- **Resume to site.** An importer reads edits made to the resume and writes them back into the YAML,
  so the next build updates the site.

None of this is built yet, and I haven't chosen the resume format or the generator. The YAML files
are already the right shape for it: they hold the roles, dates, highlights, skills and
certifications a resume needs.

## What's next

- Build the resume generator and importer described above.
- Fill in the remaining portfolio data.
