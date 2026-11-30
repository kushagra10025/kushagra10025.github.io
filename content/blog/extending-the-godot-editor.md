---
title: "Extending the Godot editor: runtime tools, a ruler and shader printf"
summary: How I split the Game view's node picker into a small tool system, built a ruler that measures inside the running game, and how I plan to bring EA SEED's Shader To Human into Godot.
date: 2026-11-06
tags: [godot, cpp, editor-tools, shaders, tooling]
related_projects: [godot-contributions]
toc: true
cover: images/projects/godot/springarm-poster.jpg
cover_alt: The Godot editor with a SpringArm3D selected and its arm drawn from a capsule to the camera.
---

I use Godot for personal projects and keep a fork of it for the editor changes I want. Some of those
go upstream as pull requests; the [project page]({{< relref "projects/godot-contributions" >}}) lists
them with videos. This post is about the fork-only work, which needed more than a small patch:

- a refactor of the Game view's runtime tools, so new tools are easy to add
- a ruler that measures distances inside the running game
- a planned integration of [Shader To Human](https://github.com/electronicarts/ShaderToHuman) (S2H),
  EA SEED's library for printing values from inside a shader

The first two are on the
[game-view-ruler-tool](https://github.com/kushagra10025/godot/tree/game-view-ruler-tool) branch. The
S2H branch isn't public yet, so its section describes the flow as planned, and I'll update it once
the code is up.

## Where it started

Godot 4.4 added a Game view: the running game embedded in the editor, with a toolbar that can take
over the camera and pick nodes by clicking them in the game. I wanted a ruler there. When you build
levels you keep asking how far apart two things are, and the answer you want is the one in the
running game, with physics and scripts applied.

The picker was one class, `RuntimeNodeSelect`. Besides selection, it held the camera override, 2D
pan and zoom, 3D free-look and orbit, and input routing. A ruler needs all of that except selection,
so adding it next to the picker meant either copying the camera code or splitting the class. I
split it.

## A tool system for the running game

Everything here runs inside the game process, in `scene/debugger/scene_debugger.cpp`, and the editor
talks to it through debugger messages. The refactor took three commits between 18 and 20 August
2025 and turned one class into four:

| Class | Holds |
| --- | --- |
| `RuntimeToolManager` | The registered tools, the active one, and the node type (2D or 3D). Connects to the root window's input and the `SceneTree` frame signals once, and forwards them. |
| `RuntimeViewContext` | The camera override, 2D pan and zoom, and the 3D cursor with orbit, pan and free-look. Shared by every tool. |
| `RuntimeTool` | The base class: four virtual hooks and nothing else. |
| `RuntimeNodeSelect`, `RuntimeRulerTool` | The two tools. |

{{< diagram src="diagrams/godot/runtime-tools.svg" caption="The Game view sends the active tool's class name to the running game. `SceneDebugger` passes it on, and `RuntimeToolManager` forwards input and frame updates only to that tool." >}}

The base class is small on purpose:

```cpp
class RuntimeTool : public Object {
	GDCLASS(RuntimeTool, Object);
	friend class RuntimeToolManager;

protected:
	virtual void _setup(const Dictionary &p_settings) {}
	virtual void _window_input_event(const Ref<InputEvent> &p_event) {}
	virtual void _process_frame() {}
	virtual void _physics_frame() {}
};
```

Adding a tool is a class with those hooks plus one line where the debugger starts up:

```cpp
RuntimeToolManager::get_singleton()->register_tool(memnew(RuntimeNodeSelect));
RuntimeToolManager::get_singleton()->register_tool(memnew(RuntimeRulerTool));
RuntimeToolManager::get_singleton()->set_active_tool(RuntimeNodeSelect::get_class_static());
```

Tools are keyed by class name, so the editor switches with one new message,
`runtime_tool_active_tool_select`, which carries the name. Other code that needs a particular tool
asks for it by type, `get_tool<RuntimeNodeSelect>()`, which is how the existing selection messages
still reach the picker. On the editor side the Game view toolbar gets a ruler button in the same
button group as the select modes, so only one can be active.

The whole branch changes five files, adding 1,208 lines and removing 619. Most of that is code moving
out of `RuntimeNodeSelect` into the manager and the view context.

## The ruler

The ruler is a 3D tool. Hold the left mouse button in the running game and drag: a line runs from
where you pressed to the cursor, with the distance in metres at its midpoint. Release and it's gone.
The camera controls from the view context keep working while it's active, so you can orbit to a
better angle between measurements.

It's built from ordinary nodes, created once and added to the scene tree only while you drag:

- a line drawn with `ImmediateMesh`, in an unshaded yellow material
- a second copy of the line at 15% opacity with depth testing off, so the part hidden behind walls
  still shows faintly
- a `Label3D` that always faces the camera, keeps a fixed size on screen, and ignores depth, showing
  the distance to three decimals

### Where the ends land

Each physics frame, the ruler moves its free end to the point under the cursor. Finding that point
is the interesting part, because the cursor isn't always over something.

{{< diagram src="diagrams/godot/ruler-placement.svg" caption="Placing a ruler end. The ray comes from the override camera when the editor has taken over, otherwise from the game's own camera." >}}

1. **Physics hit.** A ray from the camera through the cursor is tested against the physics world.
   On a hit, the end goes to the contact point, offset along the surface normal by the node's bounds
   so it sits on the surface instead of in it. This logic is adapted from the 3D editor's
   `_get_instance_position`, which places nodes you drag into the viewport.
2. **Floor plane.** With no hit, the ray is tested against the plane y = 0. That point is used if it's
   within 50 m, or always with an orthographic camera.
3. **Camera plane.** Otherwise the end goes 5 m along the ray, so the ruler never jumps to infinity.

Supporting the orthographic case meant one change outside the debugger: the camera override in
`viewport.cpp` now reports its projection, so the ruler can tell which kind of camera it's casting
from.

### Not done yet

The 2D path has an input hook but no measuring code yet, so the ruler only measures in 3D.

## What review taught me

Two of my upstream PRs changed shape after review, and both changes made them better.

- **SpringArm3D preview.** I first updated the arm's child when the scene was saved. A reviewer
  pointed out that Godot doesn't change your scene on save, so it would read as a bug. An
  `editor_preview` property that runs the spring in the editor's physics process fits Godot's model,
  and it also fixed an undo problem the first version had.
- **Curve labels.** I first stored axis labels on the `Curve` resource. The better place is the
  exported property's hint, because the code that reads the curve is what knows its units. The PR
  now parses `Curve[Time(s);Velocity (m/s)]` from the hint string.

## Shader To Human in Godot (planned)

This section is a draft of the integration flow. The code isn't published yet, and details will
change once it is.

### What S2H is

[Shader To Human](https://github.com/electronicarts/ShaderToHuman) is a small HLSL library from EA's
SEED team that works like printf for shaders. Inside a pixel or compute shader you can print
numbers and text, draw lines, circles and arrows, and even draw buttons and sliders that react to
the mouse. Its README says it aims at ease of integration, about one file and a few lines of code,
with no buffer or content setup, and that it doesn't aim for complex UI or minimal performance cost.
It's free for commercial use.

The library is four include files: `s2h.hlsl` (2D printing, drawing and UI), `s2h_3d.hlsl`,
`s2h_scatter.hlsl`, and `s2h_glsl.hlsl`, a set of `#define`s that maps HLSL names (`float2`, `lerp`,
`frac`) to GLSL so the same files compile as GLSL through a preprocessor.

It offers two ways to draw:

- **Gather.** Every pixel runs the same print calls with a `ContextGather` and asks "am I inside
  this character?". The result is a premultiplied colour, `ui.dstColor`, that you blend over your
  image. This is the main API.
- **Scatter.** A few threads write the pixels of the text themselves, through a callback you
  provide. Useful when you're not looping over pixels.

### Why a compute pass

Godot's material shaders use Godot's own shading language, which isn't GLSL, so S2H wouldn't compile
there without a port. Godot's `RenderingDevice` compute shaders are plain GLSL 450, though, and
`CompositorEffect` (Godot 4.3 and later) runs a callback at a chosen point in the frame with access to
the colour buffer. That matches S2H's own compute example almost line for line: one thread per pixel,
gather the UI, blend it over the image.

{{< diagram src="diagrams/godot/s2h-flow.svg" caption="The planned flow. A script feeds values and mouse state to a `CompositorEffect`, which dispatches a compute shader built with the S2H includes over the frame's colour buffer." >}}

### The flow

1. **Add the includes.** Copy S2H's `include/` folder into the project and include `s2h_glsl.hlsl`
   before `s2h.hlsl` in the compute shader.
2. **Pass values in.** A script on the debugged scene collects what to show (a velocity, a timer,
   an AI state) plus the mouse position and buttons, and hands them to the effect, which uploads
   them as push constants or a small uniform buffer each frame.
3. **Dispatch.** In `_render_callback`, the effect gets the colour image from the render scene
   buffers and dispatches the shader in 8 by 8 groups over the viewport.
4. **Draw and blend.** Each thread runs the S2H calls and blends the result over the pixel:

   ```glsl
   ContextGather ui;
   s2h_init(ui, vec2(px) + 0.5);
   ui.mouseInput = params.mouse;  // x, y, left, right
   s2h_setCursor(ui, vec2(10.0, 10.0));
   s2h_setScale(ui, 2.0);
   s2h_printTxt(ui, _S, _p, _e, _e, _d, _COLON);
   s2h_printFloat(ui, params.speed);

   vec4 c = imageLoad(color_image, px);
   // dstColor is premultiplied
   c.rgb = c.rgb * (1.0 - ui.dstColor.a) + ui.dstColor.rgb;
   imageStore(color_image, px, c);
   ```

5. **Keep UI state.** Sliders need to remember a drag between frames. S2H returns that as one `int4`
   from `s2h_deinit`, which comes out the same in every thread, so one thread writes it to a small
   storage buffer and the next frame reads it back into the context.

### Open questions

- Whether Godot's shader file importer resolves S2H's `#include` chain as it is, or the files need
  flattening first.
- Where in the frame to draw. Before tonemapping the text gets tonemapped too; after it, the colour
  buffer is no longer linear, which is what S2H's blending assumes.
- Tables and function plots don't work in S2H's GLSL path yet, according to its README, so those
  are out until that changes.

## What's next

- Publish the S2H branch and replace the draft above with the real code.
- 2D measuring for the ruler.
