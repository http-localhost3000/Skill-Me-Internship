# Breeze — Weather App · Week 4

**Live website:** https://http-localhost3000.github.io/Skill-Me-Internship/  
**Demo video:** https://drive.google.com/file/d/1_T0T5bK4F2bK9H5N1zEj9UwvHvTLbSOX/view?usp=sharing

Week 4 of the SkillMe Full Stack internship: the live weather dashboard learns to **remember**. Save your favourite cities in a one-click dropdown, reopen the app exactly where you left off, and read the rest of today hour by hour — all persisted in `localStorage`, no backend, no accounts.

<p align="center">
  <img src="docs/01-desktop-dashboard.png" alt="Breeze on a desktop screen: search bar, Use my location and Saved dropdown pills, current weather card with top-right Save city button, Today by hour bar chart, and 7-day forecast" width="720">
</p>
<p align="center">
  <img src="docs/06-mobile-view.png" alt="Breeze on a 375px phone screen: responsive search and action pills, top-right Saved button on the weather card, hourly chart, and 7-day forecast with no horizontal overflow" width="240">
</p>

## What Week 4 added

- **Save city button** — positioned in the top-right corner of the current weather card. Clicking it stores the city's label and coordinates, turns it into a calm disabled "Saved ✓" pill (preventing duplicates), and shows a top-right emerald glassmorphic confirmation toast.
- **Saved cities dropdown** — a frosted-glass **Saved** pill beside **Use my location** with a live count badge and a dropdown menu built from real `<button>` elements (keyboard focus, Enter/Space, and `Escape` work cleanly). Clicking a city loads its weather **directly from the stored coordinates**, skipping the geocoding step; each row has a `×` button to remove it with a matching rose toast notification.
- **Persistence with localStorage** — three keys (`breeze.favourites`, `breeze.lastCity`, `breeze.unit`), written on every change and read on page open. All `JSON.parse` calls are wrapped in `try/catch`, and every entry is validated before use, so stale or hand-corrupted data falls back to safe defaults instead of crashing the renderers.
- **Duplicate prevention** — two cities match when their coordinates are within ~1 km **or** their names agree ignoring case, so "bombay" can't sneak past a saved "Mumbai, India". "My location" is a placeholder rather than a place, so saving a new GPS position **replaces** the old entry instead of stacking duplicate entries. The list is capped at 8; a full list shows a calm blue info toast.
- **Resume where you left off** — the last loaded city (label + coordinates) and the chosen °C/°F unit are stored. On reopen the unit is restored *before* the first render, so nothing flashes in the wrong scale, and the last city is fetched straight from its stored coordinates while always starting at the top of the page. With empty storage the app falls back to Bengaluru like Week 3.
- **Stretch goal: Today by hour** — the Open-Meteo `hourly=temperature_2m` array (today's 24 hours in the city's timezone) rendered as a CSS bar chart: heights mapped linearly between the day's low and high, past hours dimmed, the current hour highlighted with its temperature floating above. The chart is one `role="img"` with a plain-language summary, tooltips on every bar, and °F-aware labels that reword on toggle without rebuilding the bars.
- **Mobile pass** — tested at 375px with zero horizontal scrolling: the **Saved** dropdown centers cleanly beneath the action pills, the search placeholder shortens to fit, and the hourly chart thins its hour labels out on narrow viewports.
- **Accessibility polish** — visible `:focus-visible` rings on every control, `Escape` closes the dropdown and returns focus to the trigger, removing a city moves focus cleanly to the next row, and save/remove/info toasts announce politely via `role="status"` / `aria-live="polite"` without moving focus.
- **Storage that can't break the app** — favourites from storage are filtered for well-formed entries, private-mode/quota failures degrade to "works but forgets", and the Save button re-arms correctly after a failed search, keeping whatever city is still on screen savable.

## Feature screenshots (`docs/`)

| File | Feature showcased |
| --- | --- |
| [docs/01-desktop-dashboard.png](docs/01-desktop-dashboard.png) | Desktop dashboard with top-right **Save city**, **Today by hour** chart & **7-day forecast** |
| [docs/02-save-city-toast.png](docs/02-save-city-toast.png) | Saving a city with emerald top-right toast & **Saved** counter (`1`) |
| [docs/03-saved-cities-dropdown.png](docs/03-saved-cities-dropdown.png) | Open **Saved cities** dropdown with active city highlight & remove buttons |
| [docs/04-remove-city-toast.png](docs/04-remove-city-toast.png) | Removing a city with rose top-right toast notification |
| [docs/05-persisted-fahrenheit-reload.png](docs/05-persisted-fahrenheit-reload.png) | Reloaded session restoring last city, `°F` unit & saved cities from `localStorage` |
| [docs/06-mobile-view.png](docs/06-mobile-view.png) | 375px mobile responsive view with no horizontal scrolling |
| [docs/07-mobile-saved-dropdown.png](docs/07-mobile-saved-dropdown.png) | 375px mobile view with **Saved cities** dropdown open |
| [docs/demo.mp4](docs/demo.mp4) | Continuous walkthrough video of all Week 4 features |

## Week 4 checklist

| Done-when item | Status |
| --- | --- |
| Saved cities remain after closing and reopening the browser | ✅ dropdown list, last city and unit all restored after reload |
| Clicking a saved city loads its weather without typing | ✅ rows fetch straight from stored coordinates; Enter/Space work too |
| The same city cannot be saved twice | ✅ ~1 km coordinate match or case-insensitive name match; the Saved button disables itself |
| The app is usable on a phone-sized screen with no horizontal scrolling | ✅ tested at 375px — page never scrolls sideways; forecast scrolls inside its own row |
| The live URL works and is linked in the README | ✅ GitHub Pages, linked above |

Also verified in the browser: a full list shows the "Saved cities are full" info toast and stays at 8; corrupted `localStorage` (bad JSON, wrong types) falls back to defaults; with `setItem` throwing (private mode) the app still runs, it just doesn't persist.

## Built with

- **localStorage + JSON** — one small document per key, every read in `try/catch` and validated before use
- `navigator.geolocation` (Week 3) now feeding saved cities too — a new position replaces the old "My location" entry
- `matchMedia` listeners so phone-width text and chart labels adapt live to viewport changes
- Pure CSS for the bar chart: flex columns, percentage heights, `prefers-reduced-motion` respected

## Project structure

```
Week 4/
├── index.html      # shells and hooks + Save city button, Saved dropdown and hourly chart
├── style.css       # Week 3 design system + top-right Save card grid, dropdown, toasts and bar chart
├── script.js       # localStorage persistence, duplicate check, dropdown, hourly chart and top scroll reset
└── docs/           # feature screenshots, mobile views and walkthrough demo video
```

## Run it locally

Any static server from the repo root, e.g. `python -m http.server 8000`, then open `http://localhost:8000/Week 4/`.

---

Built by [Nitin Katkam](https://github.com/http-localhost3000) · SkillMe Full Stack Engineer Internship · Week 4
