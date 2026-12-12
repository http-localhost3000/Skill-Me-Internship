# Breeze — Weather App · Week 3

**Live website:** https://http-localhost3000.github.io/Skill-Me-Internship/Week%203/  
**Demo video:** https://drive.google.com/file/d/1yWG-S3eXBsMuQLzxZJQLLymdDhZ9eY5a/view?usp=drive_link

Week 3 of the SkillMe Full Stack internship: the Week 2 dashboard now runs on **live data from the Open-Meteo API** — no API key needed. Search any city and get its real current weather and 7-day forecast, with proper loading, not-found and network-error states.

<p align="center">
  <img src="docs/Desktop.png" alt="Breeze on a desktop screen: search bar with a Use my location button, current weather card for Bengaluru with a °C/°F toggle, and a 7-day forecast" width="720">
</p>
<p align="center">
  <img src="docs/Mobile.jpeg" alt="Breeze on a phone screen" width="240">
</p>

## What Week 3 added

- **Two-step API chain** — `getCoordinates(city)` turns a city name into coordinates via the geocoding API, then `getWeather(lat, lon)` turns coordinates into forecast JSON. Both check `response.ok` and return parsed JSON.
- **Adapter to the Week 2 shape** — `toWeatherShape()` converts Open-Meteo's parallel arrays into the exact object shape Week 2's renderers already consume, so `renderCurrent` and `renderForecast` kept working almost unchanged. It's the only place API field names appear.
- **WMO weather codes** — `describeWeatherCode(code)` maps every Open-Meteo code number (0 = clear sky, 61–65 = rain, 95+ = thunderstorm…) to the label, emoji and page-sky theme. `getWeatherEmoji` is code-based now, with a calm fallback for unknown codes.
- **Search any city** — the form triggers the full pipeline: geocode, fetch, convert, render. The card shows "City, Country" straight from the geocoding answer.
- **Loading state** — a status line announces the fetch, the Search and Use my location buttons disable (so double submits can't stack requests), and the dashboard dims while waiting — the previous forecast stays readable underneath. One `loadWeather()` pipeline serves both the search and the location button.
- **Error states** — a made-up city gets a "City not found" message (a missing `results` field counts as not found); a dead network gets a friendly "couldn't reach the weather service" message. Both appear in a top-right transparent glassmorphic toast that fades out smoothly on dismiss or timeout, and the last good data never blanks out. If the very first load fails, the empty dashboard steps aside instead of leaving a hollow card behind. Everything is wrapped in `try/catch`.
- **°C/°F toggle still works** — temperatures are still stored in Celsius and converted only when rendering, so Week 2's toggle and tween animation run unchanged on live data.
- **Stretch goal: Use my location** — `navigator.geolocation` supplies coordinates directly, skipping the geocoding step. Blocked permission, an unavailable position and unsupported browsers each get a message in the top-right error toast.

## Week 3 checklist

| Done-when item | Status |
| --- | --- |
| Searching a real city shows its actual current temperature and 7 forecast days | ✅ tested with Pune and Mumbai, cross-checked against the raw API JSON |
| Searching a made-up city shows a 'City not found' message | ✅ top-right glass toast; the previous forecast stays on screen |
| A loading message appears while data is being fetched | ✅ status line + dimmed dashboard + disabled controls |
| A network failure shows an error message instead of a blank or broken page | ✅ tested with the network blocked; friendly message, data intact |
| The °C/°F toggle still works with live data | ✅ 29 °C ⇄ 84 °F across the current card and every forecast card |

## Built with

- **fetch + async/await** — chaining two Open-Meteo endpoints (geocoding → forecast), `URLSearchParams` for the query strings
- `response.ok` checks and `try/catch` around every request path
- The geolocation API for the stretch goal
- Everything from Week 2: data-driven rendering, objects and arrays as the data model, template literals, DOM methods
- Plain **HTML5 + CSS + vanilla JavaScript** — still no frameworks, no build tools, no API key

## Run it

No build step and no dependencies:

```bash
# either just open index.html in a browser, or serve the folder:
python -m http.server 8000
# then visit http://localhost:8000
```

Serving over localhost (or any https) also makes the "Use my location" button work — browsers only allow geolocation on secure origins.

## Project structure

```
Week 3/
├── index.html      # shells and hooks + the location button and status line
├── style.css       # Week 2 design system + loading/dimmed/disabled states
├── script.js       # API chain, WMO code table, adapter, renderers, events
└── docs/           # screenshots
```

## What's next

The adapter keeps the API at arm's length from the UI: swapping in another data source (or caching responses) touches one function, and the dashboard wouldn't notice.

---

Built by [Nitin Katkam](https://github.com/http-localhost3000) · SkillMe Full Stack Engineer Internship · Week 3
