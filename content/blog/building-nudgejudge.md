---
title: "Building NudgeJudge: a browser router that opens links in 20 ms"
summary: How NudgeJudge becomes the default browser, matches a link against its rules in microseconds, opens it in about 20 ms, idles in the tray at a few MB, and takes links from inside the browser over native messaging.
date: 2026-11-06
tags: [dotnet, avalonia, performance, security, tooling]
related_projects: [nudgejudge]
toc: true
cover: images/projects/nudgejudge/brag-time-am.webp
cover_alt: The NudgeJudge rule tester at Tuesday 10:30, routing an Atlassian link to Chrome Work, next to the words "Work links open at work".
---

A common setup: work in a Chrome profile, personal browsing in Firefox, banking in a private
window. The operating system only lets you choose one default browser, so a link clicked in Teams,
Slack or a terminal opens in that one browser whichever kind of link it is, and you copy it across
by hand.

NudgeJudge fixes that by becoming the default browser itself. When an app opens a link, NudgeJudge
checks it against an ordered list of rules and opens it in the browser, profile or private window
the first matching rule names. When nothing matches, a small chooser asks once and can remember the
answer as a rule.

{{< themed-figure light="images/projects/nudgejudge/rules-light.png" dark="images/projects/nudgejudge/rules-dark.png" alt="The Rules page with the link tester open: a YouTube link from Teams passes rules 1 to 3 and is caught by rule 4, which sends it to Chrome Work." caption="The Rules page. The tester at the bottom draws the route a link takes past each rule." >}}

This post covers the parts I found interesting to build: the router, the rule engine, getting a
link into a browser in about 20 ms, keeping the idle process at a few MB, and letting a browser
extension talk to a desktop app without opening a port. It's built with C# on .NET 10 and Avalonia,
and runs on Linux and Windows. The [project page]({{< relref "projects/nudgejudge" >}}) has the
launch video and screenshots.

## Where it started

NudgeJudge didn't start as a product. I built the first version for my own use, on Windows. It looked like this:

{{< figure src="images/projects/nudgejudge/original/main_window.webp" alt="The original NudgeJudge on Windows: a Redirect Log window with Time, URL, Source, PID, Matched Rule and Action columns, beside a Rule Editor with two rules, YouTube to Firefox and Godot to Edge, each using a URL Contains condition." caption="The original, built for my own use: a redirect log and a rule editor in one plain window." >}}

The core idea was already there. Rules ran top-down and the first enabled match won. A rule had
conditions joined by All (AND), on the URL or on the process that opened it. A Fallback tab handled
links no rule caught, and the log recorded where each link came from and what happened to it.

{{< figure src="images/projects/nudgejudge/original/chooser.webp" alt="The original chooser: No rule matched this URL, https://gmail.com, requested by NudgeJudge.exe, with Firefox and Edge options and buttons to open in the selected browser, use the system default or cancel." caption="The first chooser: pick a browser for gmail.com, once" >}}

{{< figure src="images/projects/nudgejudge/original/logs.webp" alt="The original redirect log with five entries: YouTube launched in Firefox, two Godot links in Edge by the Godot rule, and gmail.com sent to the picker and then to Firefox as a fallback." caption="The redirect log, PID column and all" >}}

I showed it to a few friends, they liked it, and so I polished it into something other people
could use. That meant running on Linux as well as Windows, handling more browsers and profiles than
Firefox and Edge, and an interface that doesn't lead with a table of PIDs. Most of this post is
about what that polish took.

| | The original | Now |
| --- | --- | --- |
| Platforms | Windows | Linux and Windows |
| Link conditions | URL contains a word | Wildcard, exact domain, path prefix, regex, all/any groups, negation |
| Other conditions | Process | Opened from (with friendly app names), time of day |
| No match | Chooser for one link, or the system default | Chooser with queued tabs, number keys, and "remember as a rule" |
| Log | Redirect log with PIDs | Activity, with "create rule from this entry" |

## Becoming the default browser

The OS needs to believe NudgeJudge is a browser, and each OS checks that differently.

- **Linux.** NudgeJudge installs `~/.local/share/applications/nudgejudge.desktop` and makes it the
  `x-scheme-handler/http` and `https` default with `xdg-mime`. It deliberately does not claim
  `text/html`, so a local HTML file still opens in a real browser.
- **Windows.** NudgeJudge registers per user under HKCU, with no admin rights, as a browser with
  Capabilities, then opens *Default apps*. Windows only lets the user pick the default, so the user
  clicks "Set default" there and NudgeJudge checks again when its window comes back into focus.

The status check runs whenever the main window comes forward. It catches a half registration (only
HTTP or only HTTPS) and a stale one, where the app has moved since it registered. Until NudgeJudge
is the default, the sidebar says **Not receiving links**, because nothing else in the app matters
until links arrive.

## One router for every link

Links reach NudgeJudge from three places: the command line of the launch the OS started, links that
later launches forward over the single-instance channel, and the browser extension. All three end up
in `LinkRouter.Route(string)`.

{{< diagram src="diagrams/nudgejudge/route-flow.svg" caption="The path of one link through `LinkRouter`. Only a valid URL with routing switched on reaches the rules." >}}

The router does three things in order:

1. **Validate.** Only absolute `http` and `https` URLs with a host get through: at most 8,192
   characters, no whitespace, no control characters. Anything else is rejected and logged.
2. **Pass through when routing is off.** The **Routing** switch at the foot of the sidebar pauses
   the rules without deleting them, and every link goes to the primary browser.
3. **Match or ask.** The first matching rule picks the browser. With no match, the link goes to the
   chooser.

Links that arrive in a burst queue as tabs in the chooser. Number keys pick a browser, <kbd>Esc</kbd>
skips, and the choice can apply once, for N hours, until the next restart, or permanently. "Until
restart" needs to know when the machine rebooted: on Linux that's the kernel's `boot_id`, on other
platforms it's worked out from uptime.

## Rules with real conditions

Early versions had one pattern per rule, and configs from then are still upgraded on load. One
pattern can't express a rule like *YouTube links opened from Teams go to the work profile, every
other YouTube link goes to Firefox.* So a rule now has a name and a list of conditions joined by
**all** or **any**. Each condition can be negated,
holds any number of OR'd alternatives, and conditions nest in groups up to three levels deep.

A link condition uses one of four match types:

| Match type | Example | Notes |
| --- | --- | --- |
| Wildcard | `*.atlassian.net` | A leading `*.` also matches the bare domain |
| Exact domain | `www.youtube.com` | |
| Path prefix | `github.com/acme` | Matches `/acme` and `/acme/…`, not `/acmecorp` |
| Regular expression | `^https://([a-z0-9-]+\.)*mybank\.example/` | Matched against the full URL |

Two more condition kinds match things outside the URL.

### Where the link came from

An "opened from" condition needs to know which app the link was clicked in, and the OS doesn't say.
NudgeJudge walks up its own process tree, past openers and shells like `xdg-open`, `gio`, `sh` and
`OpenWith.exe`, until it reaches the app that started the chain. On Linux it reads the parent chain
from `/proc`. On Windows it uses a Toolhelp snapshot and checks that a parent PID hasn't been
recycled by an unrelated process.

The chain is sometimes broken because the opener already exited. Then NudgeJudge falls back to the
app that owns the foreground window on Windows, or to the `CHROME_DESKTOP` variable that Electron
apps leave in the environment on Linux. Friendly names come from the program's file description on
Windows or its `.desktop` file on Linux. Detection is best effort: when it can't tell, the link
still routes, and "opened from" conditions simply don't match.

### Time of day

Time conditions accept hours (`09:00-17:00`, `9am-5pm`), days (`Mon-Fri`, `weekends`) or both. The
end time is exclusive, and overnight windows work: `Fri 22:00-02:00` covers Friday night into early
Saturday. The editor prints how it read each value under the field, which catches the obvious slip:
`9-5` reads as "Every day, 09:00 to 05:00 the next day (overnight)", because times without am/pm are
24-hour.

{{< gallery >}}
{{< figure src="images/projects/nudgejudge/brag-time-am.webp" alt="The rule tester at Tuesday 10:30 routing an Atlassian link through rule 1 to Chrome Work." caption="Tuesday 10:30: rule 1, Chrome Work" >}}
{{< figure src="images/projects/nudgejudge/brag-time-pm.webp" alt="The same link at Tuesday 19:30 failing rule 1's time condition and matching rule 2, Firefox." caption="Tuesday 19:30: the same link falls to rule 2, Firefox" >}}
{{< /gallery >}}

## Matching in microseconds

The router sits between every link and the browser, so matching has to be cheap. Before the
performance work, every pattern was translated into a regex, and NudgeJudge matched one link against 66 rules in **264 µs**,
allocating 75 KB. It now takes **6.6 µs** and allocates 64 bytes. Four changes did most of that.

{{< diagram src="diagrams/nudgejudge/matching.svg" caption="Three of the four match types never touch a regex engine. Only real regular expressions do." >}}

**No regex for domains, wildcards or path prefixes.** These compile to plain string comparisons, at
about 13 to 36 ns per rule. A `*` glob is matched by checking its prefix and suffix, then finding
the pieces in between from left to right. Hosts are lower-cased once per link and compared
ordinally. To make sure the rewrite didn't change behaviour, a test runs 544 pattern and URL pairs
through both the old regex translation and the new matcher and requires identical results.

**The link is parsed once.** Host, Unicode host and path are worked out once per link in a
`LinkInput`, not once per pattern. The full URL string is only built if a regex needs it.

**Rules compile once, and only when matching reaches them.** The compiled form is cached on the rule
along with a copy of the conditions it came from, so a rule edited in place is noticed and
recompiled. Compilation is lazy: a link that matches rule 1 never builds the regexes further down.
That matters at startup, where building the first regex costs tens of milliseconds. The router also
keeps the whole rule list ready-compiled and drops it when the config raises `Changed`.

**The router skips the per-rule report.** The tester needs to know what every rule did so it can
draw the route diagram, so it calls `Match`. The router calls `FindMatch`, which returns only the
winning rule.

User regexes still run, at about 0.1 to 0.3 µs each, and they dominate the time when a rule set has
many of them. They stay on .NET's non-backtracking engine. In a benchmark the compiled backtracking
engine wasn't faster for typical URL patterns, and switching would give up the guarantee that a
pattern can't hang (more on that under [security](#treating-every-url-as-untrusted)).

## Opening a link in 20 ms

A link handler that takes a second and a half to open a link is worse than no link handler. That's
where I started: about **1.4 s** from the OS starting NudgeJudge to the browser process starting.

| Measured on one Linux laptop | Before | Now |
| --- | --- | --- |
| Launch to browser start, native build | ~1.4 s | **22 ms** (median of 15 runs) |
| Launch to browser start, `dotnet run` build | ~1.4 s | 249 ms |
| A later launch handing its link to the running instance | | 15 to 44 ms |
| Matching one link against 66 rules | 264 µs, 75 KB | **6.6 µs, 64 B** |

The laptop's CPU governor was on `powersave` with a load average around 4, so treat these as rough.
Launch times include about 5 ms for the test "browser", which is a shell script that records when it
started.

**Route before the UI exists.** `Main` builds only the routing half of the app, `CoreServices`
(config, rules, activity log and router), and opens the browser before Avalonia starts. If every
link matched a rule and the app isn't staying in the tray, the process exits without ever loading
the UI.

**Native AOT.** `NudgeJudge.Desktop` publishes as an ahead-of-time compiled executable. The JIT
build spends about 0.27 s of CPU compiling on every launch. The native build uses about 0.02 s in
total.

**Remove the small costs.** The config store used to hash the file to notice changes made by
another process, which loaded OpenSSL for about 3 ms. It now keeps the last-read bytes and compares
those. Concurrent GC is off, so the runtime doesn't create a background GC thread for a process that
usually lives 20 ms.

**Write the log after the browser starts.** The activity log is saved with an `fsync`, which keeps
the process alive another 40 to 100 ms. None of that delays the link, because the browser has
already started.

What's left of the 20 ms is mostly runtime start-up and loading ICU, which international domain
names and locale formatting need.

## Keeping the tray process small

NudgeJudge can keep running in the tray so later links don't pay any start-up cost. Originally it
did this by hiding the Avalonia window, which left about **32 MB** of private memory and
127 MB resident sitting there all day to wait for links.

{{< diagram src="diagrams/nudgejudge/processes.svg" caption="Who runs when. The launch and native host processes live for a few milliseconds; the UI process lives as long as a window is open." >}}

The fix was to split the app into processes:

- **The launch** (`NudgeJudge.Desktop`) routes its own link first. If "keep running in tray" is on
  and it becomes the primary instance, it starts the tray host, hands over the single-instance lock,
  and exits.
- **The tray host** (`NudgeJudge.Tray`) is a separate, small native executable with no Avalonia. It
  owns the tray icon (Win32 `Shell_NotifyIcon`, or StatusNotifierItem and dbusmenu over D-Bus) and
  the single-instance server, and it routes links with the same `CoreServices`. It holds about
  **3 to 5 MB** of private memory.
- **The UI process** starts only when a window is needed. The host runs `NudgeJudge.Desktop --ui`
  with the first order on its command line, so the chooser or main window appears immediately. The
  process exits when its windows close and gives its memory back.

The tray host has to be its own executable. A native binary keeps type data for all of its code in
private memory, in the `.hydrated` section, and in `NudgeJudge.Desktop` that section is 9 MB, most
of it Avalonia's.

The two processes share settings through `config.json`. The host re-reads it before routing each
link, when the tray menu opens, and when the UI process exits.

There's a cost: a link that needs the chooser now has to start the UI process, so the chooser
appears about 0.2 s after the link instead of instantly. The router raises `ChoiceRequested` before
it writes the activity log, so the UI process starts while that write and its `fsync` are still
running. Links that match a rule aren't affected at all.

## Links from inside the browser

NudgeJudge only sees links that *other apps* open. A link clicked inside a browser never leaves it.
The companion extension closes that gap, but only on an explicit gesture: <kbd>Ctrl</kbd>+<kbd>Alt</kbd>+click
on Linux, <kbd>Alt</kbd>+<kbd>Shift</kbd>+click on Windows, or **Open with NudgeJudge** in the
right-click menu. Ordinary clicks are never touched.

The interesting part was how the extension reaches the app. I considered two other options first:

| Option | Why not |
| --- | --- |
| Custom URL scheme (`nudgejudge://…`) | The browser asks for confirmation on every link (in Chrome, once per site) |
| Localhost HTTP server | Any web page can post to it, and it needs a port open all the time |

I went with [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging).
The browser starts a program the app registered and exchanges length-prefixed JSON with it over
stdin and stdout. Only the extension IDs listed in the registration can reach it, and there's no
prompt, no open port and no resident process.

{{< diagram src="diagrams/nudgejudge/extension-sequence.svg" caption="A modifier-click from a page. The native host is a ~20 ms native process that answers and exits." >}}

The extension sends `{ "v": 1, "type": "open", "url": "…" }`. The browser starts
`NudgeJudge.Desktop --native-host`, which reads the rules and answers one of two ways:

- **`stay`** when the rules pick the browser the link is already in. The link then opens in place as
  usual. "The same browser" means the same browser family started with no extra arguments; a
  private window or a named profile never counts, because the host can't tell which profile the
  click came from.
- **`sent`** otherwise. The host hands the link to the running NudgeJudge over the single-instance
  channel, or starts NudgeJudge with it if nothing is running, then exits.

The host never opens a browser itself, which keeps the browser's stdio pipe out of whatever browser
the link goes to. When it has to start NudgeJudge, it starts it fully detached: its own session on
Linux, outside the browser's job object on Windows, inheriting no handles. Otherwise closing the
browser could take NudgeJudge down with it. The extension also only acts on trusted events
(`event.isTrusted`), so a page can't script a fake gesture.

The extension itself is built with [WXT](https://wxt.dev) in plain TypeScript, with no UI framework,
and it's Manifest V3 in every browser, Firefox included, so there's one permission model to reason
about.

## Treating every URL as untrusted

Any app on the machine can hand NudgeJudge a URL, so none of them is trusted.

- **No shell, ever.** Browsers start with an explicit argument list
  (`ProcessStartInfo.ArgumentList`), so neither the URL nor a browser's argument template can inject
  a command. A validated URL always starts with `http(s):`, so a browser can't read it as a flag.
- **ReDoS protection.** Domain, wildcard and path-prefix patterns never reach a regex engine. Real
  regexes run on `RegexOptions.NonBacktracking`, which matches in linear time, with a 512-character
  pattern limit and a 50 ms timeout per match. Lookarounds, backreferences and atomic groups are
  rejected when the rule is saved.
- **Locked-down single-instance channel.** On Linux it's a Unix socket in an owner-only directory,
  mode `0600`, with the peer's uid checked through `SO_PEERCRED`. On Windows it's a per-user named
  pipe with a current-user ACL and a check against pipe squatting. Both sides check a fresh random
  session token, stored in a `0600` file and compared in constant time, and every URL is validated
  again on arrival.
- **Imports are reviewed.** Rules and browsers can be exported and imported as JSON. An imported
  browser that isn't a recognised browser, is a script, isn't installed, or carries risky flags such
  as `--remote-debugging-port` or `--disable-web-security` is marked *Needs review*. No link opens
  in it until the user saves it from the browser editor.

## Saving config without losing it

The tray host and the UI process can both write `config.json`, so every write follows the same
steps. The writer takes an exclusive lock on a sidecar file, and waiters queue on a second file so a
process writing in a burst can't keep grabbing the lock back. If another process changed the config
since this one last read it, the store reloads first and applies its change on top, finding rules
and browsers by id rather than list position. The new contents go to a temp file, are flushed, and
are renamed over the old file. On Linux the directory is fsynced too, so the rename survives a power
cut.

When something does go wrong, nothing is thrown away. A config that won't parse is kept as
`config.json.broken-<timestamp>` and the app starts from defaults. A config from a newer version is
opened read-only, so the newer version's settings stay intact.

Windows still has two known gaps here. `File.Move` doesn't ask for write-through, and antivirus or
indexers can briefly hold a fresh file open so the rename fails. The planned fixes are
`MoveFileExW` with `MOVEFILE_WRITE_THROUGH` and a short retry with backoff on sharing violations.

## The stack

{{< themed-figure light="images/projects/nudgejudge/stack-light.png" dark="images/projects/nudgejudge/stack-dark.png" width="1920" alt="Stack diagram: apps send links to NudgeJudge in a .NET 10 Native AOT group with Velopack and Avalonia UI; NudgeJudge launches Chrome or Firefox; the WXT extension reaches NudgeJudge over native messaging; GitHub Actions publishes to GitHub Releases, which Velopack updates from." caption="Everything that ships, and how it connects." >}}

- `NudgeJudge.Core` is a plain .NET library with no UI dependencies: the rule engine, router,
  config store, browser discovery, default-browser registration, IPC and the native messaging host.
- `NudgeJudge` is the Avalonia UI library, strict MVVM with CommunityToolkit.Mvvm. View models only
  reach windows through interfaces.
- `NudgeJudge.Desktop` is the executable, published as Native AOT.
- `NudgeJudge.Tray` is the small resident tray host.
- Velopack checks GitHub Releases for updates and installs them as small deltas when it can.
- 966 core tests in xUnit and 72 Avalonia headless UI tests that drive the real views.

## What's next

The roadmap, roughly in order: hardening config saves on Windows, optional handlers beyond `http`
and `https` such as `mailto:`, publishing the extension to the Chrome, Edge and Firefox stores, a
first full run of the packaging pipeline followed by a Flatpak, and macOS support.

I designed the architecture and built the core library myself. Claude helped generate the test
suite and refine the UI presentation. The source is on
[GitHub](https://github.com/kushagra10025/Nudge-Judge).
