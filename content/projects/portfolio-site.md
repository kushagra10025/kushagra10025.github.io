---
title: This portfolio
summary: The site you're reading. A custom Art Deco Hugo theme, with content in Markdown and YAML, diagrams that follow the day and night theme, build-time image processing, and a GitHub Actions deploy.
featured: true
weight: 30
poster_text: "KP"
role: Designer and developer
year: 2026
status: Live, resume sync planned
tools: [Hugo, Go templates, CSS, JavaScript, GitHub Actions, Playwright]
disciplines: [Tools, Web]
toc: true
cover: images/projects/portfolio/cover.png
cover_alt: The portfolio home page at night, with a full moon over an Art Deco skyline, the headline "Worlds, systems & tools." and a plate reading "Hi, I am Kushagra."
links:
  - label: Source on GitHub
    url: https://github.com/kushagra10025/kushagra10025.github.io
  - label: Live site
    url: https://kushagra10025.github.io/
---

My earlier versions of this site were hand-written HTML, CSS and JavaScript, so a new role or project
meant editing markup by hand. This version is a [Hugo](https://gohugo.io/) site with a theme I designed for it.
I write a project as a Markdown file and a role as a few lines of YAML, and Hugo builds the pages.

The [write-up]({{< relref "blog/building-this-portfolio" >}}) covers the workflow, the checks, and the
plan to generate my resume from the same data.

## At a glance

{{< stats >}}
{{< stat label="Data files" value="9" >}}
{{< stat label="Custom shortcodes" value="4" >}}
{{< stat label="npm packages" value="0" >}}
{{< stat label="Themes" value="2" >}}
{{< /stats >}}

The data files are the YAML in `data/`, one per home page section. The shortcodes are the ones this
site adds on top of the theme's. Hugo is a single binary, so there's no Node or npm, and
every page works in a day and a night theme.

## Where it started

The repository goes back to 2020. It started as pages for a web development course, became an HTML
template site built on jQuery and Sass in 2021, and in 2023 turned into a 3D portfolio built with
Three.js, whose scene file I had to compress from 16 MB to 3 MB. Each of those was a pile of
hand-edited files. I removed the legacy code in 2025 and rebuilt the site on Hugo in 2026.

## What it does

- **One long home page** with Experience, Projects, Blog, About, Favourite Games and Contact, plus a
  page for every project and post.
- **Content as files.** Projects and posts are Markdown. Roles, shipped titles, skills,
  certifications and the rest are YAML, and their order in the file is their order on the page.
- **Day and night themes**, site search, tag pages, an RSS feed and keyboard shortcuts.
- **Diagrams that follow the theme.** Explanatory diagrams are SVG files that use the site's colour
  tokens, so they switch with the day and night toggle.
- **Images handled at build time.** Screenshots come in light and dark pairs and are resized to WebP
  as the site builds.
- **A build that fails loudly.** A missing image, diagram or video stops the build with the file's
  name, so a broken page can't ship.

## How it works

{{< diagram src="diagrams/portfolio/build.svg" caption="Markdown, YAML, assets and the theme go into one Hugo build. GitHub Actions runs it on every push and deploys the result to GitHub Pages." >}}

The theme lives in `themes/` and the site never edits it. Anything the site needs to change, it
overrides by putting a file at the same path in its own `layouts/`, and the
[write-up]({{< relref "blog/building-this-portfolio#overrides-instead-of-edits" >}}) explains why
that matters.

## Tech stack

{{< themed-figure light="images/projects/portfolio/stack-light.png" dark="images/projects/portfolio/stack-dark.png" alt="Stack diagram: on the local machine, Markdown, YAML and the KP theme feed Hugo, which serves the site to Playwright for checks, and Git pushes to GitHub, where the repository triggers GitHub Actions, which deploys to GitHub Pages; a visitor's browser loads the site over HTTPS and posts the contact form to Web3Forms." caption="The stack, from writing to serving." width="1920" >}}

| Part | Used for |
| --- | --- |
| Hugo 0.169 extended | Builds the site, resizes images, inlines SVG, builds the search index |
| Go templates | The theme's layouts and the site's shortcodes |
| CSS and plain JavaScript | Styling, search, filters, theme toggle, keyboard shortcuts |
| YAML and Markdown | All the content |
| GitHub Actions and Pages | Build and hosting |
| Playwright | Screenshots of each page in both themes before publishing |
| Web3Forms | The contact form's backend |

## Screens

{{< gallery >}}
{{< themed-figure light="images/projects/portfolio/home-light.png" dark="images/projects/portfolio/home-dark.png" alt="The home page hero: a moon over an Art Deco skyline, the headline Worlds, systems & tools, and a plate with role, studio, location and availability." caption="Home" >}}
{{< themed-figure light="images/projects/portfolio/project-light.png" dark="images/projects/portfolio/project-dark.png" alt="The top of the NudgeJudge project page with its title, summary and facts plate." caption="A project page" >}}
{{< /gallery >}}

## My role

I designed the theme and built the site, its shortcodes, the deploy workflow and the checks.

## Status

The site is live and deployed by GitHub Actions. Next is resume sync: generating my resume from the
same YAML files, and bringing edits made to the resume back into them. The
[write-up]({{< relref "blog/building-this-portfolio#planned-one-source-for-the-site-and-the-resume" >}})
describes the plan.
