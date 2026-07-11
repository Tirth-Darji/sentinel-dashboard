# Tirth Dashboard

A fully local Chrome new-tab / start page. No build step, no npm, no
frameworks, no CDN — just `index.html`, `style.css`, and a handful of small
JS modules under `js/`.

## Setup

1. Unzip this folder anywhere on disk.
2. In Chrome, go to `chrome://settings/onStartup` (or use an extension like
   "New Tab Redirect") and point it at the local path to `index.html`,
   e.g. `file:///home/you/tirth-dashboard/index.html`.
3. That's it — everything else (tasks, bookmarks, shortcuts, layout,
   background) is created and saved automatically on first load.

Opening `index.html` by double-clicking it also works fine for trying it out.

## Data & storage

- Tasks, shortcuts, bookmarks, layout, title, and wallpaper choice are all
  saved in **LocalStorage**, scoped to whichever folder you open the file
  from.
- If you ever upload a custom background photo, that image specifically is
  stored in **IndexedDB** instead (LocalStorage's ~5–10MB quota is too small
  for photos; IndexedDB has much more headroom). It's automatically
  downscaled to at most 1920px on its longest side and re-encoded as JPEG
  before saving, so a giant phone photo never bloats storage or slows down
  rendering.
- **Export / Import** (footer, right side): writes/reads a single `.json`
  backup of everything above. Use this before clearing browser data, moving
  to a new machine, or just as a periodic backup — none of the built-in
  storage survives "Clear browsing data."

## Architecture notes

**Layout Edit Mode** doesn't use freeform pixel dragging. The four widgets
(Calendar, Quick Access, Tasks, Bookmarks) live in four fixed grid slots;
dragging one widget onto another **swaps** their slots. This was a
deliberate trade-off — freeform coordinates are easy to break (widgets
overlapping, drifting off-screen, forcing a scrollbar) especially across
different monitor sizes, while a slot-swap model is impossible to break and
still lets you fully rearrange the dashboard. "Reset Layout" restores the
original four-slot arrangement without touching your tasks or bookmarks.

**Built-in wallpapers are pure CSS** (gradients), not image files — this
keeps the whole project dependency-free and the wallpapers render instantly
with zero decode cost. Uploading your own photo is still fully supported via
the Background panel.

**No external fonts.** Per the "no CDN dependencies" requirement, the type
system is built entirely from fonts already on your system: a serif display
face for headings, a monospace face for the clock/countdowns/status text,
and the system UI sans-serif for body copy.

**Performance.** The clock ticks once a second; task-deadline countdowns
recompute once a minute (and only patch the small badge text, not the whole
list). Nothing else runs on a timer. There's no virtual DOM, no polling, and
no animation loop — the whole thing should sit close to 0% idle CPU.
