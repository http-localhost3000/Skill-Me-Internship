# Breeze — Weather App · Week 2

**Live website:** https://http-localhost3000.github.io/Skill-Me-Internship/Week%202/  
**Demo video:** https://drive.google.com/file/d/1XZS4FRftiFmefxQezkuFOVWSd4bup86F/view?usp=sharing

Week 2 of the SkillMe Full Stack internship: the Week 1 layout is now **rendered entirely from data** by vanilla JavaScript, with a working °C/°F toggle and a live search field. This is the "separate data from display" step on the way to a real weather API.

<p align="center">
  <img src="docs/desktop.png" alt="Breeze on a desktop screen: golden sunny theme, search bar, current weather card with a °C/°F toggle, and a 7-day forecast" width="720">
</p>
<p align="center">
  <img src="docs/mobile.png" alt="Breeze on a phone screen" width="240">
</p>

## What Week 2 added

- **`sampleWeather` data object** — one `current` object and a `daily` array of 7 days. Edit a value, refresh, and the page changes: the HTML holds no weather data at all.
- **Data-driven rendering** — `renderCurrent(data)` and `renderForecast(days)` fill the cards from the data using template literals. The 7 forecast cards are created by JavaScript, not written in HTML.
- **`getWeatherEmoji(condition)`** — maps conditions like `sunny`, `cloudy` and `rain` to emoji, with a calm fallback for unknown values.
- **°C/°F toggle** — a `unit` variable, a `toFahrenheit(c)` helper, and a full re-render on change. Temperatures are always stored in Celsius and converted only when rendering.
- **Live search field** — submitting prevents the page reload, updates the city name on the card, and rejects empty input with an inline message.
- **Stretch goal** — the page background shifts with the current condition: golden for sunny, grey-blue for cloudy, deeper blue for rain. JavaScript sets `data-condition` on `<body>`, CSS variables do the rest.
- **Dynamic dates** — day names are computed from real dates with `toLocaleDateString`, and the forecast card matching the current date is highlighted as today.
- **Accessibility touches** — screen-reader "High/Low" labels on forecast temperatures, `aria-pressed` state on the toggle, `role="alert"` on the search error.

## Week 2 checklist

| Done-when item | Status |
| --- | --- |
| Changing a value in `sampleWeather` changes the page after a refresh | ✅ verified in the browser |
| Forecast cards are created by JavaScript, not written in HTML | ✅ the HTML has an empty `<ul>` |
| The unit toggle converts every temperature on the page correctly | ✅ current temp, H/L and all 14 forecast temps |
| Submitting an empty search shows a message instead of doing nothing | ✅ inline message, no page reload |

## Built with

- Plain **HTML5 + CSS + vanilla JavaScript** — no frameworks, no build tools
- Objects and arrays as the data model, template literals for rendering, DOM methods for output
- Event handling for the form submit and the unit toggle
- Everything else from Week 1: semantic HTML, flexbox, CSS custom properties

## Run it

No build step and no dependencies:

```bash
# either just open index.html in a browser, or serve the folder:
python -m http.server 8000
# then visit http://localhost:8000
```

## Project structure

```
Week 2/
├── index.html      # shells and hooks — no weather values, no forecast cards
├── style.css       # Week 1 design system + toggle, error and sky themes
├── script.js       # sampleWeather, renderers, emoji + conversion helpers, events
└── docs/           # screenshots
```

## What's next

`script.js` is organised so the data source can be swapped: a later week replaces `sampleWeather` with live API data and the rendering stays exactly the same.

---

Built by [Nitin Katkam](https://github.com/http-localhost3000) · SkillMe Full Stack Engineer Internship · Week 2
