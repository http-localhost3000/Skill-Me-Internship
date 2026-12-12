# Breeze — Weather App

**Live website:** https://http-localhost3000.github.io/Skill-Me-Internship/  
**Latest walkthrough (Week 4):** https://drive.google.com/file/d/1_T0T5bK4F2bK9H5N1zEj9UwvHvTLbSOX/view?usp=sharing

**Breeze** is a calm, responsive weather dashboard built progressively across four weekly milestones during the **SkillMe Full Stack Engineer Internship** — evolving from a static HTML/CSS layout to a live, persistent web app powered by the Open-Meteo API, vanilla JavaScript, and `localStorage` (no frameworks, no build tools, no API keys).

<p align="center">
  <img src="Week%204/docs/01-desktop-dashboard.png" alt="Breeze Weather App desktop view showing search bar, Use my location and Saved dropdown pills, current weather card with top-right Save city button, Today by hour bar chart, and 7-day forecast" width="720">
</p>
<p align="center">
  <img src="Week%204/docs/06-mobile-view.png" alt="Breeze Weather App mobile view at 375px width with zero horizontal scrolling" width="240">
</p>

## 4-Week Progression

| Week | Milestone | Key Features | Live Demo | Video |
| --- | --- | --- | --- | --- |
| **[Week 1](Week%201/README.md)** | Static Layout & Design System | Semantic HTML5, flexbox layout, CSS custom properties, planning sketch | [Open Week 1](https://http-localhost3000.github.io/Skill-Me-Internship/Week%201/) | — |
| **[Week 2](Week%202/README.md)** | Data-Driven UI & Interactivity | `sampleWeather` rendering, animated °C/°F toggle, search validation, condition sky themes | [Open Week 2](https://http-localhost3000.github.io/Skill-Me-Internship/Week%202/) | [Watch](https://drive.google.com/file/d/1XZS4FRftiFmefxQezkuFOVWSd4bup86F/view?usp=sharing) |
| **[Week 3](Week%203/README.md)** | Live Weather API & States | Open-Meteo geocoding + forecast APIs, WMO codes, timezone dates, geolocation, glassmorphic error toast | [Open Week 3](https://http-localhost3000.github.io/Skill-Me-Internship/Week%203/) | [Watch](https://drive.google.com/file/d/1yWG-S3eXBsMuQLzxZJQLLymdDhZ9eY5a/view?usp=drive_link) |
| **[Week 4](Week%204/README.md)** | Persistence, Polish & Deployment | `localStorage` saved cities dropdown, top-right Save button & toasts, resume last city/unit, 375px pass, hourly CSS bar chart | [Open Week 4](https://http-localhost3000.github.io/Skill-Me-Internship/Week%204/) | [Watch](https://drive.google.com/file/d/1_T0T5bK4F2bK9H5N1zEj9UwvHvTLbSOX/view?usp=sharing) |

## Highlights (Final App)

- **Live forecasts without API keys** — two-step Open-Meteo pipeline (geocoding → forecast) plus browser geolocation (`Use my location`) to skip geocoding.
- **Saved cities & persistence** — save/remove cities with duplicate protection (~1 km coordinate match or case-insensitive name), one-click coordinate loading from a frosted-glass **Saved** dropdown, and automatic restore of your last city and `°C`/`°F` unit via `localStorage`.
- **Today by hour CSS bar chart** — 24-hour temperature curve in the city's local timezone built with pure CSS flex columns and `°C`/`°F`-aware labels.
- **Accessible & mobile-ready** — tested at `375px` with zero horizontal scrolling, real `<button>` controls, visible `:focus-visible` outlines, `Escape`/focus management, and polite/assertive ARIA live toasts.

## Tech Stack

- **HTML5** (semantic landmarks, accessible forms, ARIA live regions)
- **CSS3** (custom properties, Flexbox & CSS Grid, glassmorphism, responsive media queries, `prefers-reduced-motion`)
- **Vanilla JavaScript (ES6+)** (`fetch` + `async/await`, `localStorage`, Geolocation API, `matchMedia`)
- **Open-Meteo API** (Geocoding + Forecast)

## Run Locally

Serve the repository root with any static HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` (redirects to `Week 4/`) or navigate directly to `Week 1/`–`Week 4/`.

---

Built by [Nitin Katkam](https://github.com/http-localhost3000) · SkillMe Full Stack Engineer Internship
