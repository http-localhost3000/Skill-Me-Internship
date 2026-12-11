# Breeze — Weather App · Week 4

**Live website:** https://http-localhost3000.github.io/Skill-Me-Internship/

Week 4 of the SkillMe Full Stack internship: the live weather dashboard learns to **remember**. Save your favourite cities as one-click chips, reopen the app exactly where you left off, and read the rest of today hour by hour — all persisted in `localStorage`, no backend, no accounts.

<p align="center">
  <img src="docs/Desktop.png" alt="Breeze on a desktop screen: search bar, saved-city chips for Bengaluru, Mumbai, Delhi and London, a current weather card with a Saved checkmark, a Today by hour bar chart and a 7-day forecast" width="720">
</p>
<p align="center">
  <img src="docs/Mobile.png" alt="Breeze on a phone screen: saved-city chips in a single sideways-scrolling row above the current weather card" width="240">
</p>

## What Week 4 added

- **Save city button** — sits next to the displayed city's name. Clicking it stores the city's label and coordinates; once saved it becomes a calm, disabled "Saved ✓" pill, so removal has exactly one home: the chips.
- **Saved-city chips** — real `<button>` elements under the search bar (keyboard focus, Enter and Space come for free). Clicking a chip loads that city's weather **directly from the stored coordinates**, skipping the geocoding step entirely. Each chip has a small × to remove it, with an enlarged invisible tap target for thumbs.
- **Persistence with localStorage** — three keys (`breeze.favourites`, `breeze.lastCity`, `breeze.unit`), written on every change and read on page open. All `JSON.parse` calls are wrapped in `try/catch`, and every entry is validated before use, so stale or hand-corrupted data falls back to safe defaults instead of crashing the renderers.
- **Duplicate prevention** — two cities match when their coordinates are within ~1 km **or** their names agree ignoring case, so "bombay" can't sneak past a saved "Mumbai, India". "My location" is a placeholder rather than a place, so saving a new GPS position **replaces** the old entry instead of stacking chips with the same name. The list is capped at 8; a full list gets a calm blue "Saved cities are full" toast (a new info variant of the Week 3 error toast — no shake, no red).
- **Resume where you left off** — the last loaded city (label + coordinates) and the chosen °C/°F unit are stored. On reopen the unit is restored *before* the first render, so nothing flashes in the wrong scale, and the last city is fetched straight from its stored coordinates. With empty storage the app falls back to Bengaluru like Week 3.
- **Stretch goal: Today by hour** — the Open-Meteo `hourly=temperature_2m` array (today's 24 hours in the city's timezone) rendered as a CSS bar chart: heights mapped linearly between the day's low and high, past hours dimmed, the current hour highlighted with its temperature floating above. The chart is one `role="img"` with a plain-language summary, tooltips on every bar, and °F-aware labels that reword on toggle without rebuilding the bars.
- **Mobile pass** — at phone width the chips become a single sideways-scrolling row (so a full list never pushes the weather down the page), the search placeholder shortens to fit, and the hourly chart thins its hour labels out because columns get too narrow for two side by side. No horizontal scrolling at 375px — the forecast row's sideways scroll is the only overflow, as intended.
- **Accessibility polish** — visible `:focus-visible` rings on every new control (kept inside the chip scroller), a removed chip hands keyboard focus to the chip that took its place (or the Save button when the list empties), and save/remove confirmations are announced through the existing polite status line, so screen readers hear "Mumbai, India saved" without focus being moved.
- **Storage that can't break the app** — favourites from storage are filtered for well-formed entries, private-mode/quota failures degrade to "works but forgets", and the Save button re-arms correctly after a failed search, keeping whatever city is still on screen savable.

## Week 4 checklist

| Done-when item | Status |
| --- | --- |
| Saved cities remain after closing and reopening the browser | ✅ chips, last city and unit all restored after reload |
| Clicking a saved city loads its weather without typing | ✅ chips fetch straight from stored coordinates; Enter/Space work too |
| The same city cannot be saved twice | ✅ ~1 km coordinate match or case-insensitive name match; the Saved button disables itself |
| The app is usable on a phone-sized screen with no horizontal scrolling | ✅ tested at 375px — page never scrolls sideways; chips and forecast scroll inside their own rows |
| The live URL works and is linked in the README | ✅ GitHub Pages, linked above |

Also verified in the browser: a full list shows the "Saved cities are full" info toast and stays at 8; corrupted `localStorage` (bad JSON, wrong types) falls back to defaults; with `setItem` throwing (private mode) the app still runs, it just doesn't persist.

## Built with

- **localStorage + JSON** — one small document per key, every read in `try/catch` and validated before use
- `navigator.geolocation` (Week 3) now feeding saved cities too — a new position replaces the old "My location" chip
- `matchMedia` listeners so phone-width text and chart labels adapt live to viewport changes
- Pure CSS for the bar chart: flex columns, percentage heights, `prefers-reduced-motion` respected

## Run it locally

Any static server from the repo root, e.g. `python -m http.server 8000`, then open `http://localhost:8000/Week 4/`.
