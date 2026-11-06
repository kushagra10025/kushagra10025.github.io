---
title: NudgeJudge
summary: A browser router for the desktop. It becomes your default browser and sends every link to the browser, profile or private window your rules pick.
featured: true
weight: 10
poster_text: "NJ"
role: Designer and developer
year: 2026
status: Early development
tools: [C#, .NET 10, Avalonia, TypeScript, WXT]
disciplines: [Tools]
toc: true
cover: images/projects/nudgejudge/brag-poster.jpg
cover_alt: The NudgeJudge logo above the line "It picks the right one for every link", with a YouTube link routed to the first of four browser tiles.
links:
  - label: Source on GitHub
    url: https://github.com/kushagra10025/Nudge-Judge
  - label: Releases
    url: https://github.com/kushagra10025/Nudge-Judge/releases
---

Your operating system lets you pick one default browser. If you keep work in a Chrome profile,
personal browsing in Firefox and banking in a private window, that one default is wrong for most of
the links you click. NudgeJudge registers itself as the default browser and then picks the right one for
each link: by the URL, by the app you clicked it in, by the time of day, or all three.

It runs on Linux and Windows. macOS support is planned but not built yet.

{{< video src="videos/nudgejudge-launch.mp4" poster="images/projects/nudgejudge/brag-poster.jpg" title="NudgeJudge launch video" caption="The 31-second launch video. Every app screen in it is the real Avalonia UI, rendered headlessly from the app's own views and rule engine." >}}

## At a glance

{{< stats >}}
{{< stat label="Link to browser" value="22" unit="ms" >}}
{{< stat label="Check 66 rules" value="6.6" unit="µs" >}}
{{< stat label="Tray memory" value="3-5" unit="MB" >}}
{{< stat label="Tests" value="1,038" >}}
{{< /stats >}}

Timings are from the native build on one Linux laptop. Tray memory is private memory. The test count
is 966 core tests plus 72 headless UI tests, not counting the extension's unit tests.

## Where it started

I first built NudgeJudge for my own use, as a Windows-only tool with a plain rule editor and a
redirect log. Rules ran top-down, each with URL or process conditions, and a fallback chooser
caught the rest. I showed it to a few friends, they liked it, and so I polished it into the app on
this page.

{{< figure src="images/projects/nudgejudge/original/main_window.webp" alt="The original NudgeJudge on Windows: a Redirect Log window beside a Rule Editor with two rules, YouTube to Firefox and Godot to Edge, each using a URL Contains condition." caption="The original version, built for my own machine." >}}

{{< figure src="images/projects/nudgejudge/original/chooser.webp" alt="The original chooser for a gmail.com link, offering Firefox or Edge, with buttons to open in the selected browser, use the system default or cancel." caption="The original chooser" >}}

{{< figure src="images/projects/nudgejudge/original/logs.webp" alt="The original redirect log listing five links with their source, PID, matched rule and the browser they launched in." caption="The original redirect log" >}}

The polished version runs on Linux as well as Windows, and adds:

- match types beyond "URL contains"
- time-of-day conditions
- browser scanning with profiles and private windows
- a chooser that queues links and remembers answers as rules
- the browser extension

The [write-up]({{< relref "blog/building-nudgejudge#where-it-started" >}}) compares the two
versions side by side.

## What it does

You add rules, NudgeJudge checks every link against them from top to bottom, and the first match
picks the browser. A link no rule catches opens a small chooser. Press 1 to 9 to pick a browser,
and **Always** turns that choice into a rule.

{{< themed-figure light="images/projects/nudgejudge/rules-light.png" dark="images/projects/nudgejudge/rules-dark.png" alt="The Rules page with the link tester open: a YouTube link from Teams passes rules 1 to 3 and is caught by rule 4, which sends it to Chrome Work." caption="The Rules page with the link tester open. The route diagram shows the link passing rules 1 to 3 and diverting at rule 4." >}}

- **Rules with real conditions.** Match by wildcard, exact domain, path prefix or regular
  expression. Combine conditions with all/any, negate them, nest them in groups.
- **Knows where a link came from.** "Opened from" conditions match the app you clicked in, so
  *YouTube from Teams* can go to the work profile while every other YouTube link goes to Firefox.
- **Time of day.** `Mon-Fri 09:00-17:00` sends the issue tracker to the work browser during office
  hours and to the personal one after.
- **A browser extension** for Chrome, Edge, Brave, Vivaldi and Firefox routes links clicked
  *inside* a browser too, with a modifier-click or the right-click menu.
- **Profiles and private windows.** Each browser entry is a program plus arguments, and a scan
  finds installed browsers, their profiles and their private modes.
- **Every URL is untrusted.** Strict validation, no shell, ReDoS-safe matching and owner-only
  config files.

## From the launch video

{{< gallery >}}
{{< figure src="images/projects/nudgejudge/brag-conditions.webp" alt="A list of condition types beside the real rule editor: wildcard, path prefix, regex, exact domain, opened from, time of day and groups." caption="Every condition type in one rule" >}}
{{< figure src="images/projects/nudgejudge/brag-time-am.webp" alt="The rule tester at Tuesday 10:30 routing an Atlassian link to Chrome Work through rule 1." caption="Tue 10:30: rule 1 sends the tracker to Chrome Work" >}}
{{< figure src="images/projects/nudgejudge/brag-time-pm.webp" alt="The same link at Tuesday 19:30 falling through to rule 2 and opening in Firefox." caption="Tue 19:30: the same link falls to rule 2, Firefox" >}}
{{< figure src="images/projects/nudgejudge/brag-chooser.webp" alt="The chooser for a Figma link from Slack, with Chrome Work selected and Always save rule chosen." caption="No rule matched: pick once, and it becomes a rule" >}}
{{< figure src="images/projects/nudgejudge/brag-extension.webp" alt="A browser page where Ctrl+Alt+click on a link sends it to Chrome Work." caption="Ctrl+Alt+click inside a browser" >}}
{{< figure src="images/projects/nudgejudge/brag-performance.webp" alt="Three figures: 22 ms link to browser, 6.6 microseconds to check 66 rules, 3 to 5 MB in the tray." caption="The numbers, measured on the native build" >}}
{{< /gallery >}}

## How it works

Every link goes through one router. It validates the URL, passes it straight through when routing is
paused, and otherwise either matches a rule or asks.

{{< diagram src="diagrams/nudgejudge/route-flow.svg" caption="The path of one link. The chooser's **Always** option saves a rule, so the same link matches next time." >}}

The app is split into processes so that the part that waits in the tray stays small. A launch routes
its own link before the UI loads, a resident tray host of a few MB handles later links, and the
Avalonia window runs in its own process that exits when you close it.

{{< diagram src="diagrams/nudgejudge/processes.svg" caption="Short-lived processes do the work. Only the tray host stays resident." >}}

The [technical write-up]({{< relref "blog/building-nudgejudge" >}}) goes through the rule engine,
the 20 ms launch path, the process split, the extension's native messaging and the security model in
detail.

## Tech stack

{{< themed-figure light="images/projects/nudgejudge/stack-light.png" dark="images/projects/nudgejudge/stack-dark.png" width="1920" alt="Stack diagram: apps send links to NudgeJudge in a .NET 10 Native AOT group with Velopack and Avalonia UI; NudgeJudge launches Chrome or Firefox; the WXT extension in the browser reaches NudgeJudge over native messaging; GitHub Actions publishes to GitHub Releases, which Velopack updates from." caption="C# on .NET 10 with Avalonia UI, published as Native AOT. The extension is TypeScript built with WXT. Updates ship through Velopack and GitHub Releases." >}}

| Part | Built with |
| --- | --- |
| Core library (rules, routing, IPC, config) | C#, .NET 10, no UI dependencies |
| Desktop UI | Avalonia 12 (Fluent), CommunityToolkit.Mvvm, strict MVVM |
| Tray host | A separate native executable, no Avalonia |
| Browser extension | WXT, TypeScript, Manifest V3 in every browser |
| Updates | Velopack, from GitHub Releases |
| Tests | xUnit core tests, Avalonia headless UI tests |

## Screens

{{< gallery >}}
{{< themed-figure light="images/projects/nudgejudge/getstarted-light.png" dark="images/projects/nudgejudge/getstarted-dark.png" alt="The Get started page: browsers found, Add your first rule as the next step, and Make default." caption="Get started walks through setup in three steps" >}}
{{< themed-figure light="images/projects/nudgejudge/chooser-light.png" dark="images/projects/nudgejudge/chooser-dark.png" alt="The chooser window with two queued links and four browser choices." caption="The chooser queues links that arrive together as tabs" >}}
{{< themed-figure light="images/projects/nudgejudge/activity-light.png" dark="images/projects/nudgejudge/activity-dark.png" alt="The Activity page listing routed links, the app each came from and the rule that sent it." caption="Activity shows every link and the rule that sent it" >}}
{{< themed-figure light="images/projects/nudgejudge/browsers-light.png" dark="images/projects/nudgejudge/browsers-dark.png" alt="The Browsers page listing Firefox, Chrome, a Chrome work profile and a Firefox private window." caption="Browsers: profiles, private windows, custom flags" >}}
{{< themed-figure light="images/projects/nudgejudge/settings-light.png" dark="images/projects/nudgejudge/settings-dark.png" alt="The Settings page showing NudgeJudge registered as the default browser." caption="Settings, opening on the default-browser card" >}}
{{< /gallery >}}

The screenshots follow this site's day and night switch: the app has a light and a dark theme, and
the page shows the matching one.

## My role

- Designed the system architecture: the router, the rule engine, the process split and the
  single-instance IPC.
- Built the core library (`NudgeJudge.Core`), which holds the rules, routing, browser discovery,
  default-browser registration, IPC and the extension's native messaging host.
- Used Claude to help generate the test suite and refine the UI presentation.

## Status

The rule engine, browser scanning, default-browser registration, start on login, single-instance
mode and the native build all work on Linux and Windows. Next on the list:

1. Hardening config saves on Windows (write-through renames, retries when antivirus holds the file).
2. Optional handlers beyond `http` and `https`, such as `mailto:`.
3. Publishing the extension to the Chrome, Edge and Firefox stores.
4. A first full run of the packaging pipeline, then a Flatpak.
5. macOS: browser discovery, default-browser registration and a menu-bar icon.
