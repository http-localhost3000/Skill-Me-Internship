# Breeze — Weather App

**Live demo:** https://http-localhost3000.github.io/Skill-Me-Internship/Week%201/

A calm, clean weather app built as the **Week 1 milestone** of the SkillMe Full Stack Engineer internship: the static layout with sample data, structured so real data can be plugged in during later weeks.

<p align="center">
  <img src="docs/desktop.png" alt="Breeze on a desktop screen: search bar, current weather card for Bengaluru, and a 7-day forecast row" width="720">
</p>
<p align="center">
  <img src="docs/mobile.png" alt="Breeze on a phone screen" width="240">
</p>

## Planning first

The week started on paper, before any code — a search bar at the top, one large current-weather card, then seven forecast cards:

<p align="center">
  <img src="docs/sketch.png" alt="Hand-drawn wireframe of Breeze: search bar at the top, a large current-weather card and seven forecast cards, with notes about flexbox, CSS variables and horizontal scrolling" width="640">
</p>

## Features (Week 1 scope)

- **Search form** — a real `<form>` with a visible label, a search input and a button, ready to be wired up to a weather API later.
- **Current weather card** — city name, date, large temperature, condition, daily high/low, plus wind speed and humidity tiles.
- **7-day forecast row** — seven cards sharing one `.forecast-card` class, spaced with `gap`, today highlighted with a modifier class.
- **Horizontally scrollable forecast** (stretch goal) — `overflow-x: auto` with scroll snapping and a thin scrollbar on small screens.
- **Entrance animations and hover lift** — subtle motion that respects `prefers-reduced-motion`.
- **Consistent icons** — weather and UI emoji render through the Noto Color Emoji web font, so they look the same on every platform, with system emoji as an offline fallback.

## Week 1 checklist

| Done-when item | Status |
| --- | --- |
| Search form has a visible label for the input | ✅ `<label for="city-input">` |
| Current-weather card shows city, temperature and conditions | ✅ plus wind and humidity |
| All 7 forecast cards share one CSS class and look consistent | ✅ `.forecast-card` |
| No inline styles in the HTML | ✅ all styling lives in `style.css` |

## Built with

- **Semantic HTML5** — `header`, `main`, `section`, `article`, `form`, `dl`, and a `ul` of forecast days.
- **CSS only** (no framework) — flexbox for every layout, custom properties for the whole design system (colours, spacing scale, radii, type scale, shadows, motion).
- **Vanilla JavaScript placeholder** — `script.js` documents where live data will plug in during a later milestone.

## Run it

No build step and no dependencies:

```bash
# either just open index.html in a browser, or serve the folder:
python -m http.server 8000
# then visit http://localhost:8000
```

## Project structure

```
Week 1/
├── index.html      # page structure: search, current weather, 7-day forecast
├── style.css       # design tokens + all styling (flexbox, CSS variables)
├── script.js       # placeholder for live data in a later week
└── docs/           # screenshots and planning sketch
```

## What's next

The layout is built for real data: class names like `.current-temp` and `.forecast-card` are the hooks a weather API fetch will fill in during an upcoming week.

---

Built by [Nitin Katkam](https://github.com/http-localhost3000) · SkillMe Full Stack Engineer Internship · Week 1
