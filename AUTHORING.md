# Authoring blog posts and project pages

How the NudgeJudge [blog post](content/blog/building-nudgejudge.md) and
[project page](content/projects/nudgejudge.md) were made, so later pages look and read the same.
Copy those two files as starting points.

## Skills

All skills live in `~/.claude/skills/` (user level), so every project can use them.

| Skill | Source | Used for |
| --- | --- | --- |
| `diagram-design` | [cathrynlavery/diagram-design](https://skills.sh/cathrynlavery/diagram-design/diagram-design) | Every explanatory diagram: flowcharts, architecture, sequence, data flow |
| `stack-diagram` | [caru-ini/stack-diagram](https://github.com/caru-ini/stack-diagram) | The tech-stack diagram with real brand logos |
| `humanizer` | [blader/humanizer](https://github.com/blader/humanizer) | Writing rules for all prose, and a final pass over each page |

PNG rendering (stack-diagram) and page checks need Playwright with Chromium. It's installed in the
user site-packages (`~/.local/lib/python3.12/site-packages`) and Chromium in `~/.cache/ms-playwright/`.

## How each skill was used

### diagram-design: inline SVG diagrams

The skill's own output is a standalone HTML page in its default palette. On this site the diagram
is an SVG file in `assets/diagrams/<project>/` instead, inlined into the page by the `diagram`
shortcode, so it uses the site's colour tokens and follows the day/night toggle.

What to keep from the skill:

- Pick the type from its guide (flowchart, architecture, sequence, …) and read that type's
  reference before drawing.
- Its rules: at most 9 nodes, 1 or 2 accent elements, orthogonal connectors with `r=8` elbows,
  arrow labels on a mask with a 6 to 10px gap, a separate attach point for each connector on an
  edge, arrows drawn before boxes, a legend strip at the bottom, `<title>` and `<desc>` with
  prefixed ids (`nj-route-title`).
- Leave room: about 1040 to 1100 wide, laid out on a 4px grid.

What changes for this site:

- **No hex colours or font names in the SVG.** Use the classes defined in
  [layouts/_partials/media-extras-css.html](layouts/_partials/media-extras-css.html):

  | Class | Role in the skill | Site token |
  | --- | --- | --- |
  | `mask` | paper (label and node backing) | `--ground` |
  | `mask-frame` | backing for labels inside a sequence `alt` frame | 3% `--text` over `--ground` |
  | `node` | default node | `--ground-raised`, `--line` stroke |
  | `node-focal` | accent node (1 or 2 per diagram) | `--brass` stroke and tint |
  | `node-store` | file or store | dashed `--line` |
  | `t-name` / `t-sub` / `t-label` / `t-tag` | node name / sublabel / arrow label / tag | `--body` 600 / `--mono` |
  | `t-accent` | label on an accent arrow | `--brass` |
  | `e`, `e-accent`, `e-dash` | arrow, headline arrow, optional/return | `--muted`, `--brass` |
  | `m`, `m-accent` | marker fills | `--muted`, `--brass` |
  | `lifeline`, `activation`, `frame`, `divider`, `rule`, `tag` | sequence and legend parts | `--line` |

- Marker ids are page-global once inlined, so prefix them per diagram (`nj-route-arrow`).
- Node boxes: draw a `mask` rect, then the styled rect, so arrows don't show through.

Diagrams made this way: [route-flow](assets/diagrams/nudgejudge/route-flow.svg) (flowchart),
[processes](assets/diagrams/nudgejudge/processes.svg) (architecture),
[extension-sequence](assets/diagrams/nudgejudge/extension-sequence.svg) (sequence with an `alt`
fragment), [matching](assets/diagrams/nudgejudge/matching.svg) (data flow).

### stack-diagram: tech stack with logos

Followed the skill as written, in a scratch folder outside the repo:

1. `fetch_icons.py` for each logo. When a registry has no match, use the official file from the
   project's repo as `name=URL` (Avalonia: `build/Assets/icon.svg`, Velopack: `artwork/Velopack_200.png`).
   Never redraw or recolour a logo. The project's own icon can be copied in by hand.
2. Fill `assets/template.html`, build with `build.py`, render with
   `render_png.py out.html stack.png --selector .canvas --scale 2`, which writes light and dark PNGs.
3. Look at the render and fix any arrow that crosses text.
4. Copy both PNGs to `assets/images/projects/<project>/stack-light.png` and `stack-dark.png` and show
   them with `themed-figure ... width="1920"`.

Don't commit the icon folder or the build files, only the two PNGs.

### humanizer: how the prose is written

Apply its rules while writing, then re-read each page against them:

- No em or en dashes in prose. Write ranges as "3 to 5 MB" (inside diagrams and stat tiles a hyphen
  or dash is fine).
- No "not X but Y" contrasts, one-line closers, staged openers ("Here's the thing"), forced triads,
  or words such as robust, seamless, pivotal, showcase.
- Bold only for a short lead-in to a list item or paragraph, not for decoration.
- Sentence-case headings that say what the section holds.
- First person for what I did, plain statements for how the thing works.
- **No invented facts.** Every number, claim and bit of backstory comes from the project's own docs,
  screenshots, or what I said. If a sentence needs a detail that isn't there, write a simpler sentence
  or ask. In the first draft this caught made-up lines such as "I use three browsers a day" and "my
  first version broke on…".

## Shortcodes

The site adds these in [layouts/_shortcodes/](layouts/_shortcodes/), on top of the theme's
`callout`, `stats`, `gallery` and Hugo's `figure`. Their CSS is emitted once per page by
[media-extras-css.html](layouts/_partials/media-extras-css.html).

```md
{{</* diagram src="diagrams/<project>/<name>.svg" caption="Markdown caption" */>}}
{{</* themed-figure light="images/projects/<project>/x-light.png" dark="images/projects/<project>/x-dark.png" alt="..." caption="..." */>}}
{{</* video src="videos/<project>-launch.mp4" poster="images/projects/<project>/brag-poster.jpg" title="..." caption="..." */>}}
```

- `themed-figure` resizes to WebP (1600px, or `width="..."`) and shows the version that matches the
  site theme. Use it whenever the app has light and dark screenshots.
- `video` expects H.264/AAC MP4 with the index at the start ("faststart") so it can play before it
  finishes downloading.
- `stat` is overridden to take an optional `unit`:
  `{{</* stat label="Check 66 rules" value="6.6" unit="µs" */>}}`. The theme uppercases stat values,
  which turns `µs` into `ΜS` and `ms` into `MS`, so always put the unit in `unit`. The same applies to
  any uppercased text, such as `##` headings: don't put `µ` or case-sensitive units in them.
- Raw HTML such as `<kbd>` works because `hugo.toml` sets `markup.goldmark.renderer.unsafe = true`.

## Assets

```
assets/
  diagrams/<project>/*.svg              diagram-design SVGs
  images/projects/<project>/            screenshots (light/dark pairs), brag stills, stack PNGs
  images/projects/<project>/original/   screenshots of earlier versions
  videos/<project>-launch.mp4           brag/launch video
```

- The built-in `figure` shortcode doesn't resize, so convert large PNG stills to WebP first
  (1600px wide, quality about 82). The NudgeJudge stills went from about 500 KB to about 40 KB each.
- Very wide, short screenshots (a log strip) go full width, not inside a `gallery`.
- Write `alt` text that says what the image shows, including the data in it.

## Page structure

**Project page** (`content/projects/<slug>.md`): front matter with `summary`, `featured`, `weight`,
`poster_text`, `role`, `year`, `status`, `tools`, `disciplines`, `toc: true`, `cover` (the brag
poster), `cover_alt`, `links`. Then:

1. Two short paragraphs: the problem and what it does.
2. Launch video.
3. At a glance (`stats`), with a line saying where the numbers come from.
4. Where it started (earlier version, if there is one).
5. What it does, with the main screenshot and a short list of features.
6. Stills from the launch video in a `gallery`.
7. How it works: one or two diagrams and a link to the write-up.
8. Tech stack: the stack diagram plus a table.
9. Screens: `themed-figure`s in a `gallery`.
10. My role (only what I actually did) and Status/next steps.

**Entries without a project page.** A project needs only `title` and `summary` to appear in the grid.
Two optional fields, handled by `layouts/_partials/project-card.html`, change where its title links:

- `link: false` shows the title as plain text, for an entry that has nothing to open yet.
- `href: "https://..."` links the title to that address in a new tab and adds a small arrow icon after it, for example
  for the GitHub repo. It wins over `link: false`.

The page is still built at `/projects/<slug>/` in both cases, but nothing in the grid links to it.

**Upcoming list** (`data/upcoming.yaml`): each item has `name` and `progress`. Optionally add
`href: "https://..."` (opens in a new tab with an arrow icon) or `page: blog/<slug>` (a content path,
for a write-up or project page). `href` wins if both are set. A `page` path that does not exist fails
the build.

**Blog post** (`content/blog/<slug>.md`): front matter with `title`, `summary`, `date`, `tags`,
`related_projects: [<project slug>]`, `toc: true`, `cover`, `cover_alt`. Then an intro with the
problem, Where it started, then one section per interesting technical problem, each with a diagram
or table where it helps, numbers from the project's docs, and the stack and what's next at the end.

## Checking a page

1. `hugo --quiet` must build with no errors (missing assets fail the build on purpose).
2. Build to a scratch folder with a local `-b http://localhost:<port>/`, serve it, and use
   Playwright to screenshot each `figure.dg` and the page in both themes (set
   `localStorage.theme` to `dark` and `light` before load, and `sessionStorage.entered = "1"` to skip
   the intro animation).
3. Look at every screenshot: no arrow through text, no clipped labels, figures readable.
4. At a 390px viewport, `document.documentElement.scrollWidth` must stay 390 (diagrams scroll
   inside their own box).
5. `grep -n '[—–]' content/...` returns nothing.
