---
title: Godot engine contributions
summary: Editor improvements for the Godot engine. One is merged into Godot 4.6, two are in review, and my fork carries more, including a ruler for the running game and an S2H shader-debugging integration.
featured: true
weight: 20
poster_text: "GD"
role: Contributor
year: 2025 to present
status: 1 merged, 2 in review
tools: [C++, Godot, GDScript, GLSL]
engines: [Godot]
disciplines: [Tools]
toc: true
cover: images/projects/godot/springarm-poster.jpg
cover_alt: The Godot editor with a SpringArm3D selected; its yellow arm runs from a capsule to the camera, and the Inspector shows the new Editor Preview setting with its tooltip.
links:
  - label: My pull requests
    url: https://github.com/godotengine/godot/pulls?q=is%3Apr+author%3Akushagra10025
  - label: My fork
    url: https://github.com/kushagra10025/godot
---

I use Godot for personal projects, and when the editor gets in my way I fix it in my own fork. The
fixes that would help other people go upstream as pull requests. They're mostly editor-side quality
of life: small things a technical designer runs into every day.

This page lists what I've sent to Godot and what lives only in my fork. The
[write-up]({{< relref "blog/extending-the-godot-editor" >}}) goes into how the fork-only tools work.

## At a glance

{{< stats >}}
{{< stat label="Pull requests" value="4" >}}
{{< stat label="Merged, in Godot 4.6" value="1" >}}
{{< stat label="In review" value="2" >}}
{{< stat label="Fork branches" value="4" >}}
{{< /stats >}}

Counts are from my pull requests on
[godotengine/godot](https://github.com/godotengine/godot/pulls?q=is%3Apr+author%3Akushagra10025) and
the feature branches in my fork.

## Upstream pull requests

### Shortcut tooltips on the main screen buttons

[#109234](https://github.com/godotengine/godot/pull/109234), merged for Godot 4.6.

The 2D, 3D, Script, Game and AssetLib buttons at the top of the editor each have a shortcut, but
nothing told you what it was. Their tooltips now show it, such as *Open 2D Editor (Ctrl+F1)*. The
fix creates the shortcuts before the buttons, so `add_main_plugin` can attach each one as it adds
the button. It resolves [proposal #6266](https://github.com/godotengine/godot-proposals/issues/6266).

{{< video src="videos/godot-shortcut-tooltips.mp4" poster="images/projects/godot/tooltips-poster.jpg" title="Shortcut tooltips on the editor's main screen buttons" caption="Hovering each main screen button shows its shortcut." >}}

### SpringArm3D preview in the editor

[#106549](https://github.com/godotengine/godot/pull/106549), in review.

A `SpringArm3D` moves its child, usually a camera, to the end of the arm or to the first thing the
arm hits. That only happens while the game runs, so in the editor the camera sits wherever you left
it, and you have to run the game to see the real framing. The PR adds an **Editor Preview** property.
When it's on, the arm runs its spring update in the editor's physics process and moves the child
live, and the running game behaves as before.

My first version moved the child when the scene was saved. A reviewer pointed out that Godot doesn't
change a scene on save, and that a property would fit better, so I rewrote it. The property version
also fixed the undo problem the first one had.

{{< video src="videos/godot-springarm-preview.mp4" poster="images/projects/godot/springarm-poster.jpg" title="SpringArm3D Editor Preview" caption="With Editor Preview on, the camera follows the end of the spring arm as I change it in the editor." >}}

### Axis labels for the curve editor

[#114413](https://github.com/godotengine/godot/pull/114413), in review.

A `Curve` in the Inspector shows numbers on both axes but not what they mean. The first version of
this PR added `domain_label` and `value_label` properties to the `Curve` resource. A reviewer
suggested the labels belong on the exported property instead, because the code that reads the
curve decides what its axes mean, and a label stored on the resource can drift from that.

The current version reads the labels from the property's hint string:

```gdscript
@export_custom(PROPERTY_HINT_RESOURCE_TYPE, "Curve[Time(s);Velocity (m/s)]")
var acceleration_curve: Curve
```

`EditorPropertyResource` strips the bracketed part off the class name, stores it on the resource as
metadata, and the curve editor draws the two labels along the axes.

{{< gallery >}}
{{< figure src="images/projects/godot/curve-labels-v1.png" alt="A curve editor with TIME under the horizontal axis and VELOCITY up the vertical axis, above Domain Label and Value Label fields in the Inspector." caption="First version: labels stored on the Curve resource." >}}
{{< figure src="images/projects/godot/curve-labels-hint.png" alt="A curve editor with Time(s) under the horizontal axis and Velocity (m/s) up the vertical axis, with no label fields on the resource." caption="Current version: labels from the export hint." >}}
{{< /gallery >}}

### Batch rename in the FileSystem dock

[#123279](https://github.com/godotengine/godot/pull/123279), closed.

The Scene dock has had batch rename for years, but the FileSystem dock renames one file at a time.
This PR turned the Scene dock's `RenameDialog` into a reusable `BatchRenameDialog` and added it to the
FileSystem dock's context menu (Shift+F2) for files, with undo. It was closed because Godot doesn't
take feature PRs from contributors with three or fewer merged PRs. I hadn't read that rule. The
branch stays in my fork.

{{< video src="videos/godot-batch-rename.mp4" poster="images/projects/godot/batch-rename-poster.jpg" title="Batch rename in the FileSystem dock" caption="Selecting several files in the FileSystem dock and renaming them in one go." >}}

{{< figure src="images/projects/godot/batch-rename-menu.png" alt="The FileSystem dock context menu for two selected scenes, with a new Batch Rename entry and the Shift+F2 shortcut." caption="The new Batch Rename entry." >}}

## Fork-only work

These live on branches in [my fork](https://github.com/kushagra10025/godot) and I use them in my own
projects.

- **Runtime tool refactor.** The Game view's node picker was one class that also owned the camera
  override, pan and zoom. I split it into a tool manager, a shared camera context and separate
  tools, so a new tool is one small class.
- **Game view ruler.** The first tool built on that: drag in the running game to measure the distance
  between two points in metres.
- **Shader To Human integration.** EA SEED's [S2H](https://github.com/electronicarts/ShaderToHuman)
  library prints numbers and draws widgets from inside a shader. I'm wiring it into Godot as a
  post-process pass for a personal project.
- **SpringArm, curve labels and batch rename** stay in the fork too, so I can use them before or
  without an upstream merge.

## How it works

{{< diagram src="diagrams/godot/runtime-tools.svg" caption="The editor tells the running game which tool is active. `RuntimeToolManager` forwards input and frame updates to that one tool, and every tool shares the camera state in `RuntimeViewContext`." >}}

The [write-up]({{< relref "blog/extending-the-godot-editor" >}}) covers the refactor, how the ruler
decides where to put its ends, and the planned S2H flow.

## Tech stack

| Part | Used for |
| --- | --- |
| C++ | Engine and editor changes |
| Godot's SCons build | Building the editor from my fork |
| GDScript | Test scenes, and the hint syntax for curve labels |
| GLSL compute shaders | The S2H overlay pass (planned) |

## My role

I wrote each PR and fork branch, and reworked the two open PRs after review.

## Status

The shortcut tooltips ship in Godot 4.6. SpringArm preview and curve labels are waiting on review.
The ruler measures in 3D; 2D measuring isn't written yet. The S2H integration is in progress, and
the write-up describes its planned flow.
