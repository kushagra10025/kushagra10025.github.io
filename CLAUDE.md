# Portfolio site (Hugo)

Hugo 0.169 extended site using the theme in `themes/kp_portfolio_theme_v1/`. Don't edit the theme;
put overrides and new shortcodes in the site's own `layouts/`.

## Writing blog posts and project pages

Read [AUTHORING.md](AUTHORING.md) first. It records the skills, conventions and checks used for the
NudgeJudge pages, which are the reference examples:
[content/blog/building-nudgejudge.md](content/blog/building-nudgejudge.md) and
[content/projects/nudgejudge.md](content/projects/nudgejudge.md).

Skills to use:

- **diagram-design** for every explanatory diagram. Follow its type references and connector rules,
  but write the result as an SVG in `assets/diagrams/<project>/` using the classes from
  `layouts/_partials/media-extras-css.html` (no hex colours, no font names, prefixed marker and
  title ids), and embed it with `{{</* diagram */>}}`. Skip the skill's style-guide onboarding gate:
  the site tokens are the style guide.
- **stack-diagram** for the tech-stack diagram with logos. Work in the scratchpad, render light and
  dark PNGs, look at them, then copy only the two PNGs into `assets/images/projects/<project>/` and
  embed with `{{</* themed-figure */>}}`.
- **humanizer** rules for all prose: no em/en dashes, no "not X but Y", no closers or filler words,
  sentence-case headings. Never invent facts, numbers, motives or backstory; use only the project's
  docs, its screenshots, and what the user said, and ask when something is missing.

Media:

- Light/dark app screenshots go through `themed-figure`. Videos through `video` (H.264 MP4,
  faststart). Convert large stills to WebP before using Hugo's `figure`.
- Stat tiles and `##` headings are uppercased by the theme. Put units in the `stat` shortcode's
  `unit` parameter (`value="6.6" unit="µs"`), and keep `µ` and case-sensitive units out of headings.
- Use the newest `brag-output-*` folder in the project for the launch video, poster and stills.

Before finishing, build with `hugo --quiet`, then screenshot the pages in both themes with
Playwright and look at every diagram (see "Checking a page" in AUTHORING.md).
