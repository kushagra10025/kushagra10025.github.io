---
title: A sample post
summary: Every writing feature a post can use, each shown with the code that makes it.
date: 2026-10-30
tags: [tooling]
related_projects: [sample-project]
toc: true
cover: images/samples/sample-cover.png
cover_alt: A placeholder Art Deco skyline.
---

This post doubles as a reference. Each section shows a feature, then the code that made it, so you
can copy what you need and delete the rest.

## Table of contents

The panel beside this post lists its `##` and `###` headings. Turn it on in the front matter:

```yaml
toc: true
```

It sticks to the side as you scroll, and moves above the text on a small screen. A post without any
headings doesn't show it.

### Linking to a heading

Every heading has an anchor made from its text, so [this link](#callouts) jumps to Callouts. To link
to another page, use `relref`, which fails the build if the page doesn't exist:
[the sample project]({{< relref "projects/sample-project" >}}).

```md
[the sample project]({{</* relref "projects/sample-project" */>}})
```

## Callouts

Use `callout` for an aside the reader shouldn't miss. Its body is Markdown.

{{< callout >}}
A note, the default type, for **extra context**.
{{< /callout >}}

{{< callout type="tip" title="Validate early" >}}
A tip with its own title. Running checks on submit is cheaper than finding problems in the build.
{{< /callout >}}

{{< callout type="warning" >}}
A warning, for anything that can lose work. Any type other than `note`, `tip` or `warning` fails the
build.
{{< /callout >}}

```md
{{</* callout type="tip" title="Validate early" */>}}
A tip with its own title.
{{</* /callout */>}}
```

## Images

`figure` is built into Hugo. Paths are relative to `assets/`, and the caption is optional.

{{< figure src="images/samples/sample-pipeline.png" alt="A placeholder skyline labelled Pipeline." caption="A caption sits under the image." >}}

```md
{{</* figure src="images/samples/sample-pipeline.png" alt="What it shows" caption="A caption." */>}}
```

## Code

A fenced block is highlighted at build time, with no JavaScript:

```python
def validate(asset):
    return asset.name.islower()
```

The `highlight` shortcode adds line numbers and picks out the lines that matter:

{{< highlight python "linenos=inline,hl_lines=2-3" >}}
def validate(asset):
    if not asset.name.islower():
        raise ValueError(f"{asset.name} must be lower case")
    return True
{{< /highlight >}}

```md
{{</* highlight python "linenos=inline,hl_lines=2-3" */>}}
def validate(asset):
    ...
{{</* /highlight */>}}
```

## Collapsible sections

`details` is also built in. It keeps long logs and side notes out of the way until they're wanted.

{{< details summary="See the full validator output" >}}
Checked 1,204 assets in 3.2 seconds.

- 1,198 passed
- 6 failed, each reported to the person who last changed the file
{{< /details >}}

```md
{{</* details summary="See the full validator output" */>}}
The body is Markdown.
{{</* /details */>}}
```

## Markdown

Everything below is plain Markdown, with no shortcodes.

### Text and lists

Text can be **bold**, *italic*, ~~struck through~~ or `inline code`, and footnotes collect at the
end of the post.[^source]

- Unordered lists
- Keep their order loose

1. Ordered lists
2. Count each step

- [x] Task lists can show what's done
- [ ] And what isn't

### Quotes

> A score only helps if the person reading it knows what it means.

### Tables

Wide tables scroll sideways on a small screen, instead of the page.

| Check | Runs on | Blocks submit | Typical time |
| --- | --- | --- | --- |
| Naming | Every file | Yes | 2 ms |
| Budgets | Meshes and textures | Yes | 40 ms |
| References | Scenes | No | 1.2 s |

---

The line above is a horizontal rule, written as `---`.

[^source]: Footnotes are written as `[^source]` in the text, with the note anywhere in the file.
