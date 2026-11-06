---
title: Sample Project
summary: Every feature a project page can use, each shown with the code that makes it.
featured: true
weight: 60
poster_text: "SP"
role: Technical Designer
year: 2025
status: Shipped
tools: [Unreal, C++]
engines: [Unreal]
disciplines: [Gameplay]
toc: true
cover: images/samples/sample-cover.png
cover_alt: A placeholder Art Deco skyline.
links:
  - label: Play the demo
    url: https://example.com
  - label: Source
    url: https://example.com
---

This page doubles as a reference, so you can copy what you need and delete the rest. The cover, role,
tools, links and "Technical write-ups" list all come from the front matter. The rest is the page
body, and a project can use everything a [sample post]({{< relref "blog/sample-post" >}}) shows.

## At a glance

`stats` puts the headline numbers near the top, where a recruiter skimming the page will see them.

{{< stats >}}
{{< stat label="Team" value="4" >}}
{{< stat label="Length" value="9 mo" >}}
{{< stat label="Engine" value="UE5" >}}
{{< stat label="Bugs caught" value="1,204" >}}
{{< /stats >}}

```md
{{</* stats */>}}
{{</* stat label="Team" value="4" */>}}
{{</* stat label="Length" value="9 mo" */>}}
{{</* /stats */>}}
```

## My role

Say what you did, not only what the team made. A short list is easier to scan than a paragraph.

- Designed the encounter system and built its data tables
- Wrote the debugger designers used to tune it
- Ran weekly playtests and turned the notes into tasks

## Screenshots

`gallery` lays out any number of `figure` shortcodes in a grid, and adds columns as room allows.

{{< gallery >}}
{{< figure src="images/samples/sample-level.png" alt="A placeholder skyline labelled Level." caption="Blockout" >}}
{{< figure src="images/samples/sample-combat.png" alt="A placeholder skyline labelled Combat." caption="Combat" >}}
{{< figure src="images/samples/sample-menu.png" alt="A placeholder skyline labelled Menu." caption="Menus" >}}
{{< figure src="images/samples/sample-pipeline.png" alt="A placeholder skyline labelled Pipeline." caption="Tooling" >}}
{{< /gallery >}}

```md
{{</* gallery */>}}
{{</* figure src="images/samples/sample-level.png" alt="What it shows" caption="Blockout" */>}}
{{</* figure src="images/samples/sample-combat.png" alt="What it shows" caption="Combat" */>}}
{{</* /gallery */>}}
```

## Video

`youtube` is built into Hugo. The id is the part of the URL after `v=`, and `title` is read aloud by
screen readers.

{{< youtube id="0RKpf3rK57I" title="Hugo in 100 Seconds" loading="lazy" >}}

```md
{{</* youtube id="0RKpf3rK57I" title="Hugo in 100 Seconds" loading="lazy" */>}}
```

## How it works

Pick the one or two problems that show how you think, and show the code that solved them.

### Scoring an action

{{< highlight cpp "linenos=inline,hl_lines=3" >}}
float UScorer::Score(const FAction& Action) const
{
    return Action.Value * Curve->GetFloatValue(Action.Distance);
}
{{< /highlight >}}

{{< callout type="tip" title="Why a curve" >}}
Designers can reshape it in the editor without asking for a new build.
{{< /callout >}}

### What went wrong

{{< details summary="The first version scored every action every frame" >}}
It held up for four units and fell over at forty. Scoring on a staggered timer fixed it, at the cost
of a tenth of a second of reaction time that nobody noticed in playtests.
{{< /details >}}

## Results

| Measure | Before | After |
| --- | --- | --- |
| Time to tune one encounter | 2 days | 3 hours |
| Scoring cost per frame | 4.1 ms | 0.6 ms |

{{< callout >}}
These numbers are placeholders. Replace them with your own, or cut the table.
{{< /callout >}}
