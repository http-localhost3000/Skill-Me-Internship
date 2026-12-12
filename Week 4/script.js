// Breeze — Week 4: saved cities, resume state, and the hourly chart.
//
// Week 3 put live Open-Meteo data behind the dashboard. This week the app
// learns to remember: a Save city button stores the displayed city (name
// plus coordinates) as a chip in localStorage, chips reload their weather
// with one click straight from the stored coordinates, and the app reopens
// exactly where the visitor left off — same city, same °C/°F choice.
//
// The stretch goal adds a Today by hour bar chart rendered from the API's
// hourly=temperature_2m array.
//
// Every temperature is still stored in Celsius and converted only when
// rendering, so stored values and displayed values never drift apart.

const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_API_URL = 'https://api.open-meteo.com/v1/forecast';

const DEFAULT_CITY = 'Bengaluru';   // fetched automatically on first paint

// Week 4: everything the app remembers between visits. Each key holds one
// small JSON document — a favourites array, the last loaded place, and the
// chosen temperature unit.
const STORAGE_KEYS = {
  favourites: 'breeze.favourites',
  lastCity: 'breeze.lastCity',
  unit: 'breeze.unit',
};

const MAX_SAVED_CITIES = 8;   // keeps the chip row tidy; removal frees a slot

// The label given to a weather report loaded from the browser's geolocation,
// which has no city name to show.
const MY_LOCATION_LABEL = 'My location';

const SEARCH_PLACEHOLDER = 'Search a city — Bengaluru, Mumbai, Delhi…';

// Below this width the hourly chart's columns are too narrow for two hour
// labels side by side, so the labels thin out (see updateHourlyText).
const HOURLY_COMPACT_QUERY = '(max-width: 540px)';

const NETWORK_ERROR_MESSAGE =
  'Couldn’t reach the weather service — check your connection and try again.';

let weather = null;          // the live dashboard data, filled in by searches
let unit;                    // the active temperature unit: 'c' or 'f'
let fetchInFlight = false;   // true while a load is running
let currentTimezone = 'UTC'; // the IANA timezone for the current city


/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

// Open-Meteo reports conditions as WMO weather codes — numbers like 0
// (clear sky) or 61–65 (rain). One table maps every code to the label the
// card shows, the emoji, and the page-sky theme, so all three stay in
// step. Unknown codes fall back to a calm default so the UI never breaks.
const weatherCodeInfo = {
  0:  { label: 'Clear sky',              emoji: '☀️',  theme: 'sunny'  },
  1:  { label: 'Mostly sunny',           emoji: '🌤️', theme: 'sunny'  },
  2:  { label: 'Partly cloudy',          emoji: '⛅',   theme: 'cloudy' },
  3:  { label: 'Overcast',               emoji: '☁️',  theme: 'cloudy' },
  45: { label: 'Fog',                    emoji: '🌫️',  theme: 'cloudy' },
  48: { label: 'Freezing fog',           emoji: '🌫️',  theme: 'cloudy' },
  51: { label: 'Light drizzle',          emoji: '🌦️',  theme: 'rainy'  },
  53: { label: 'Drizzle',                emoji: '🌦️',  theme: 'rainy'  },
  55: { label: 'Heavy drizzle',          emoji: '🌧️',  theme: 'rainy'  },
  56: { label: 'Freezing drizzle',       emoji: '🌧️',  theme: 'rainy'  },
  57: { label: 'Heavy freezing drizzle', emoji: '🌧️',  theme: 'rainy'  },
  61: { label: 'Light rain',             emoji: '🌦️',  theme: 'rainy'  },
  63: { label: 'Rain',                   emoji: '🌧️',  theme: 'rainy'  },
  65: { label: 'Heavy rain',             emoji: '🌧️',  theme: 'rainy'  },
  66: { label: 'Freezing rain',          emoji: '🌧️',  theme: 'rainy'  },
  67: { label: 'Heavy freezing rain',    emoji: '🌧️',  theme: 'rainy'  },
  71: { label: 'Light snow',             emoji: '🌨️',  theme: 'cloudy' },
  73: { label: 'Snow',                   emoji: '🌨️',  theme: 'cloudy' },
  75: { label: 'Heavy snow',             emoji: '❄️',   theme: 'cloudy' },
  77: { label: 'Snow grains',            emoji: '❄️',   theme: 'cloudy' },
  80: { label: 'Light showers',          emoji: '🌦️',  theme: 'rainy'  },
  81: { label: 'Showers',                emoji: '🌧️',  theme: 'rainy'  },
  82: { label: 'Heavy showers',          emoji: '⛈️',   theme: 'rainy'  },
  85: { label: 'Snow showers',           emoji: '🌨️',  theme: 'cloudy' },
  86: { label: 'Heavy snow showers',     emoji: '❄️',   theme: 'cloudy' },
  95: { label: 'Thunderstorm',           emoji: '⛈️',   theme: 'rainy'  },
  96: { label: 'Thunderstorm with hail', emoji: '⛈️',   theme: 'rainy'  },
  99: { label: 'Thunderstorm with hail', emoji: '⛈️',   theme: 'rainy'  },
};

const fallbackWeatherInfo = { label: 'Unsettled', emoji: '🌤️', theme: 'cloudy' };

function describeWeatherCode(code) {
  return weatherCodeInfo[code] ?? fallbackWeatherInfo;
}

// Map a weather code to an emoji for the card.
function getWeatherEmoji(code) {
  return describeWeatherCode(code).emoji;
}

// Map a weather code to a background theme for the page sky (stretch goal
// from Week 2, now driven by live codes).
function applyConditionTheme(code) {
  document.body.dataset.condition = describeWeatherCode(code).theme;
}

function toFahrenheit(celsius) {
  return Math.round((celsius * 9) / 5 + 32);
}

// The only place a temperature is converted: storage is always Celsius.
function formatTemp(celsius) {
  return unit === 'c' ? Math.round(celsius) : toFahrenheit(celsius);
}

function unitLabel() {
  return unit === 'c' ? '°C' : '°F';
}

// Format dates using the city's timezone so the weekday matches the city's
// actual day, not the visitor's local day. The API gives us YYYY-MM-DD
// dates that are already in the city's timezone, so we parse them as UTC
// midnight and format in the target timezone.
function formatLongDate(dateString) {
  // Parse as UTC to avoid local timezone interpretation
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: currentTimezone,
  });
}

function formatWeekday(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: currentTimezone,
  });
}

function formatWeekdayLong(dateString) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    timeZone: currentTimezone,
  });
}


/* --------------------------------------------------------------------------
   Storage: favourites, last city, unit (Week 4)
   -------------------------------------------------------------------------- */

// localStorage can throw (quota, private mode) and its JSON can be stale or
// hand-edited, so every read is wrapped in try/catch and validated before
// use. Bad or missing data simply falls back to the default.
function loadStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable (private mode, quota) — the app still works,
    // it just forgets between visits. Not worth an error toast.
  }
}

// Accept only well-formed favourite entries; anything else is dropped so a
// corrupted list can never crash the renderers.
function loadFavourites() {
  const stored = loadStored(STORAGE_KEYS.favourites, []);
  if (!Array.isArray(stored)) return [];
  return stored
    .filter((entry) => entry
      && typeof entry.label === 'string'
      && Number.isFinite(Number(entry.latitude))
      && Number.isFinite(Number(entry.longitude)))
    .map((entry) => ({
      label: entry.label,
      latitude: Number(entry.latitude),
      longitude: Number(entry.longitude),
    }));
}

// Two entries count as the same city when their coordinates are within
// about a kilometre OR their names match ignoring case — the geocoder can
// answer the same place with slightly different numbers depending on how
// it was searched, and a name typed in another case is still that city.
// 'My location' is a placeholder rather than a place, so for it only the
// coordinates decide: a new position is never mistaken for the saved one.
function isSameCity(a, b) {
  const nearEachOther = Math.abs(a.latitude - b.latitude) < 0.01
    && Math.abs(a.longitude - b.longitude) < 0.01;
  const isPlaceholder = a.label === MY_LOCATION_LABEL || b.label === MY_LOCATION_LABEL;
  const sameName = a.label.trim().toLowerCase() === b.label.trim().toLowerCase();
  return isPlaceholder ? sameName && nearEachOther : nearEachOther || sameName;
}

// Run onChange now and again whenever the viewport crosses the query, so a
// resized window or a phone turning landscape updates without a reload.
function watchMedia(query, onChange) {
  const media = window.matchMedia(query);
  onChange(media.matches);
  media.addEventListener?.('change', (event) => onChange(event.matches));
}

let favourites = loadFavourites();   // [{ label, latitude, longitude }]

// The unit restores before the first render, so temperatures never flash
// in °C and then switch.
const storedUnit = loadStored(STORAGE_KEYS.unit, 'c');
unit = storedUnit === 'f' ? 'f' : 'c';


/* --------------------------------------------------------------------------
   The API: city name → coordinates → weather JSON
   -------------------------------------------------------------------------- */

// Step 1 of the chain: turn a city name into a place with coordinates.
// No match (the results field is missing) comes back as null — that is the
// 'City not found' case, not an error.
async function getCoordinates(city) {
  const response = await fetch(`${GEOCODING_API_URL}?count=1&name=${encodeURIComponent(city)}`);
  if (!response.ok) {
    throw new Error(`Geocoding request failed with status ${response.status}`);
  }
  const json = await response.json();
  return json.results?.[0] ?? null;
}

// Step 2: turn coordinates into the forecast JSON. Open-Meteo already
// sends Celsius temperatures, km/h wind and 'YYYY-MM-DD' daily dates when
// timezone=auto, so little conversion is needed. The timezone field tells
// us which IANA timezone the dates belong to.
async function getWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
    hourly: 'temperature_2m',   // stretch goal: today's hourly bar chart
    timezone: 'auto',
  });

  const response = await fetch(`${FORECAST_API_URL}?${params}`);
  if (!response.ok) {
    throw new Error(`Forecast request failed with status ${response.status}`);
  }
  return response.json();
}

// Convert the API's parallel arrays into the same shape Week 2's renderers
// expect. This is the only place Open-Meteo's field names appear, so a
// future data source changes nothing downstream. Store the timezone so
// date formatting shows the city's actual day, and keep the place's own
// coordinates so the Save button and duplicate checks work offline of the
// geocoder.
function toWeatherShape(json, place) {
  const { current, daily, timezone } = json;
  
  // Update the global timezone for date formatting
  currentTimezone = timezone;

  return {
    current: {
      city: place.label,
      date: current.time.split('T')[0],   // '2026-12-09T14:45' → the date part
      condition: describeWeatherCode(current.weather_code).label,
      code: current.weather_code,
      tempC: Math.round(current.temperature_2m),
      highC: Math.round(daily.temperature_2m_max[0]),
      lowC: Math.round(daily.temperature_2m_min[0]),
      windKph: Math.round(current.wind_speed_10m),
      humidity: Math.round(current.relative_humidity_2m),
    },
    daily: daily.time.map((date, index) => ({
      date,
      condition: describeWeatherCode(daily.weather_code[index]).label,
      code: daily.weather_code[index],
      highC: Math.round(daily.temperature_2m_max[index]),
      lowC: Math.round(daily.temperature_2m_min[index]),
    })),
    place: {
      label: place.label,
      latitude: place.latitude,
      longitude: place.longitude,
    },
    hourly: buildHourlyShape(json.hourly, current.time),
  };
}

// Stretch goal: the forecast API's hourly array starts at today's midnight
// in the city's timezone, so its first 24 entries are today. The current
// hour is found by matching the current time's 'YYYY-MM-DDTHH' prefix, so
// the chart can highlight it and dim the hours already past.
function buildHourlyShape(hourly, currentTime) {
  if (!hourly?.time?.length || !hourly.temperature_2m?.length) return null;

  const hours = hourly.time.slice(0, 24).map((time, index) => ({
    time,
    tempC: Math.round(hourly.temperature_2m[index]),
  }));
  if (!hours.length) return null;

  const stamp = String(currentTime).slice(0, 13);   // '2026-12-09T14'
  const nowIndex = hours.findIndex((hour) => hour.time.slice(0, 13) === stamp);
  return { hours, nowIndex: nowIndex === -1 ? null : nowIndex };
}

// 'City, Country' — the geocoding result already has properly cased names.
// Skip the country when searching a country or city-state returns the same name twice.
function formatPlaceName(place) {
  return place.country && place.country.toLowerCase() !== place.name.toLowerCase()
    ? `${place.name}, ${place.country}`
    : place.name;
}


/* --------------------------------------------------------------------------
   Element references — the hooks into the HTML shell
   -------------------------------------------------------------------------- */

const cityElement = document.querySelector('.current-city');
const dateElement = document.querySelector('.current-date');
const tempValueElement = document.querySelector('.current-temp-value');
const unitElement = document.querySelector('.current-unit');
const conditionElement = document.querySelector('.current-condition');
const rangeHighElement = document.querySelector('.range-high');
const rangeLowElement = document.querySelector('.range-low');
const iconElement = document.querySelector('.current-icon');
const windElement = document.querySelector('.wind-value');
const humidityElement = document.querySelector('.humidity-value');
const forecastRowElement = document.querySelector('#forecast-row');

const searchForm = document.querySelector('.search-form');
const searchInput = document.querySelector('.search-input');
const searchField = document.querySelector('.search-field');
const searchButton = document.querySelector('.search-button');
const locationButton = document.querySelector('.location-button');
const searchError = document.querySelector('#search-error');
const searchErrorChip = searchError.querySelector('.search-error-chip');
const searchErrorBadge = searchError.querySelector('.search-error-badge');
const searchErrorTitle = searchError.querySelector('.search-error-title');
const searchErrorText = searchError.querySelector('.search-error-text');
const searchErrorClose = searchError.querySelector('.search-error-close');
const searchErrorProgress = searchError.querySelector('.search-error-progress');
const statusElement = document.querySelector('.app-status');
const statusText = document.querySelector('.status-text');

// Week 4: the Save city button, the saved-cities dropdown and the hourly chart
const saveButton = document.querySelector('.save-button');
const savedDropdown = document.querySelector('#saved-dropdown');
const savedToggle = savedDropdown.querySelector('.saved-toggle');
const savedCount = savedDropdown.querySelector('.saved-count');
const savedMenu = document.querySelector('#saved-menu');
const savedMenuLimit = savedDropdown.querySelector('.saved-menu-limit');
const savedEmpty = savedDropdown.querySelector('.saved-empty');
const savedList = document.querySelector('#saved-list');
const hourlySection = document.querySelector('.hourly');
const hourlyChart = document.querySelector('#hourly-chart');


/* --------------------------------------------------------------------------
   Rendering
   -------------------------------------------------------------------------- */

function renderCurrent(data) {
  const current = data.current;
  const emoji = getWeatherEmoji(current.code);

  cityElement.textContent = current.city;
  dateElement.textContent = formatLongDate(current.date);
  tempValueElement.textContent = formatTemp(current.tempC);
  unitElement.textContent = unitLabel();
  conditionElement.textContent = current.condition;
  rangeHighElement.textContent = `H ${formatTemp(current.highC)}°`;
  rangeLowElement.textContent = `L ${formatTemp(current.lowC)}°`;
  iconElement.textContent = emoji;
  windElement.textContent = `${current.windKph} km/h`;
  humidityElement.textContent = `${current.humidity}%`;
}

function renderForecast(days) {
  forecastRowElement.replaceChildren();

  for (const day of days) {
    const card = document.createElement('li');
    card.className = 'forecast-card';
    card.setAttribute('role', 'listitem');   // keeps list meaning despite the flex layout

    // The day matching the current weather's date is "today"
    if (day.date === weather.current.date) {
      card.classList.add('forecast-card--today');
    }

    // Everything interpolated here is a date or a label from our own code
    // table — the city name goes through textContent, so nothing raw from
    // the network reaches innerHTML.
    card.innerHTML = `
      <span class="forecast-day"><abbr title="${formatWeekdayLong(day.date)}">${formatWeekday(day.date)}</abbr></span>
      <span class="forecast-icon" role="img" aria-label="${day.condition}">${getWeatherEmoji(day.code)}</span>
      <span class="forecast-temps">
        <span class="forecast-high">
          <span class="sr-only">High </span><span class="forecast-high-value">${formatTemp(day.highC)}°</span>
        </span>
        <span class="forecast-low">
          <span class="sr-only">Low </span><span class="forecast-low-value">${formatTemp(day.lowC)}°</span>
        </span>
      </span>
    `;

    forecastRowElement.append(card);
  }
}

// Stretch goal: today's temperatures as a bar chart. Every bar's height is
// mapped linearly between the day's low and high, so a flat day still
// shows readable variation (the 14% floor) and the curve shape is honest.
// The chart is one role="img" with a sentence of alt text — 24 bars would
// be noise to a screen reader.
function renderHourly(data) {
  if (!data?.hourly) {
    hourlySection.hidden = true;
    return;
  }

  hourlySection.hidden = false;

  const { hours, nowIndex } = data.hourly;
  const temps = hours.map((hour) => hour.tempC);
  const low = Math.min(...temps);
  const high = Math.max(...temps);
  const span = Math.max(high - low, 1);

  hourlyChart.replaceChildren();

  hours.forEach((hourData, index) => {
    const height = 14 + Math.round(((hourData.tempC - low) / span) * 86);   // 14–100%
    const isNow = index === nowIndex;
    const isPast = nowIndex !== null && index < nowIndex;

    const column = document.createElement('div');
    column.className = 'hourly-col'
      + (isPast ? ' hourly-col--past' : '')
      + (isNow ? ' hourly-col--now' : '');

    // Only numbers computed here are interpolated — every piece of text is
    // filled in by updateHourlyText() below.
    column.innerHTML = `
      <div class="hourly-bar-area">
        ${isNow ? `<span class="hourly-now-temp" style="bottom: calc(${height}% + 8px)"></span>` : ''}
        <div class="hourly-bar" style="height: ${height}%; animation-delay: ${index * 14}ms"></div>
      </div>
      <span class="hourly-hour" aria-hidden="true"></span>
    `;

    hourlyChart.append(column);
  });

  updateHourlyText();
}

// All the text in the chart: tooltips, hour labels and the alt sentence.
// It lives apart from the bars so a °C ⇄ °F toggle or a narrower viewport
// updates the wording without rebuilding the bars and replaying their
// entrance animation.
function updateHourlyText() {
  const data = weather?.hourly;
  if (!data) return;

  const { hours, nowIndex } = data;
  const temps = hours.map((hour) => hour.tempC);
  const columns = hourlyChart.children;

  hourlyChart.setAttribute(
    'aria-label',
    `Today's temperature by hour, from ${formatTemp(Math.min(...temps))}° to ${formatTemp(Math.max(...temps))}°.`
  );

  // One label every six hours, plus the current hour. On a phone the
  // columns are too narrow for two labels side by side, so the current hour
  // takes over the nearest tick instead of crowding it.
  const ticks = new Set(hours.map((_, index) => index).filter((index) => index % 6 === 0));
  if (nowIndex !== null) {
    if (window.matchMedia(HOURLY_COMPACT_QUERY).matches) {
      for (const tick of ticks) {
        if (Math.abs(tick - nowIndex) <= 2) ticks.delete(tick);
      }
    }
    ticks.add(nowIndex);
  }

  hours.forEach((hourData, index) => {
    const column = columns[index];
    if (!column) return;
    const temp = formatTemp(hourData.tempC);
    const time = hourData.time.split('T')[1] ?? '';

    column.querySelector('.hourly-bar').title = `${time} · ${temp}°`;
    column.querySelector('.hourly-hour').textContent = ticks.has(index) ? time : '';
    if (index === nowIndex) column.querySelector('.hourly-now-temp').textContent = `${temp}°`;
  });
}

function render() {
  if (!weather) return;   // nothing fetched yet — the page waits for the API

  applyConditionTheme(weather.current.code);
  renderCurrent(weather);
  renderForecast(weather.daily);
  renderHourly(weather);
  renderFavourites();
  updateSaveButton();
}


/* --------------------------------------------------------------------------
   Unit toggle (°C / °F)
   -------------------------------------------------------------------------- */

const unitButtons = document.querySelectorAll('.unit-button');
const unitToggle = document.querySelector('.unit-toggle');

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Count the displayed number from its current value up/down to the new one,
// so a unit change feels like one smooth motion instead of a hard swap.
function tweenTemp(element, to, prefix = '', suffix = '°') {
  const from = parseInt(element.textContent.replace(/[^0-9-]/g, ''), 10);
  if (Number.isNaN(from) || from === to || prefersReducedMotion()) {
    element.textContent = `${prefix}${to}${suffix}`;
    return;
  }

  const duration = 500;
  const start = performance.now();
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  function frame(now) {
    const t = Math.min((now - start) / duration, 1);
    const value = Math.round(from + (to - from) * easeOut(t));
    element.textContent = `${prefix}${value}${suffix}`;
    if (t < 1) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

// A tiny fade for elements whose text just changed (the °C ⇄ °F label)
function pulse(element) {
  if (!element.animate || prefersReducedMotion()) return;
  element.animate(
    [{ opacity: 0.35, transform: 'translateY(2px)' }, { opacity: 1, transform: 'none' }],
    { duration: 280, easing: 'ease-out' }
  );
}

// Re-render every unit-dependent value — the same job render() does for
// temperatures, but the numbers tween to their targets instead of snapping.
// Starting each tween from the currently displayed number also means that
// toggling mid-animation simply retargets, it never jumps.
function animateUnitChange() {
  unitElement.textContent = unitLabel();
  pulse(unitElement);

  tweenTemp(tempValueElement, formatTemp(weather.current.tempC), '', '');
  tweenTemp(rangeHighElement, formatTemp(weather.current.highC), 'H ');
  tweenTemp(rangeLowElement, formatTemp(weather.current.lowC), 'L ');

  const cards = forecastRowElement.querySelectorAll('.forecast-card');
  weather.daily.forEach((day, index) => {
    const card = cards[index];
    if (!card) return;
    tweenTemp(card.querySelector('.forecast-high-value'), formatTemp(day.highC));
    tweenTemp(card.querySelector('.forecast-low-value'), formatTemp(day.lowC));
  });

  // The chart's tooltips, labels and alt sentence carry temperatures too —
  // the bars themselves keep their height (Celsius and Fahrenheit map to
  // the same curve), so only the wording is refreshed.
  updateHourlyText();
}

function updateUnitToggle() {
  unitToggle.dataset.active = unit;
  for (const button of unitButtons) {
    const isActive = button.dataset.unit === unit;
    button.classList.toggle('unit-button--active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  }
}

for (const button of unitButtons) {
  button.addEventListener('click', () => {
    if (!weather || button.dataset.unit === unit) return;   // nothing loaded yet
    unit = button.dataset.unit;
    saveStored(STORAGE_KEYS.unit, unit);   // Week 4: reopen with the same unit
    updateUnitToggle();
    animateUnitChange();   // every temperature re-renders, smoothly
  });
}


/* --------------------------------------------------------------------------
   Search errors: floating transparent glassmorphic toast in the top-right corner
   -------------------------------------------------------------------------- */

let errorHideTimer = null;

const TOAST_ICONS = {
  error: '<svg class="search-error-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12.5"/><circle cx="12" cy="16" r="0.6" fill="currentColor" stroke="none"/></svg>',
  info: '<svg class="search-error-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="11" x2="12" y2="16"/><circle cx="12" cy="8" r="0.6" fill="currentColor" stroke="none"/></svg>',
  success: '<svg class="search-error-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.8-5.2"/></svg>',
  removed: '<svg class="search-error-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12"/><path d="M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/></svg>',
};

const TOAST_VARIANTS = ['search-error--info', 'search-error--success', 'search-error--removed'];

function splitErrorMessage(message) {
  const [rawTitle, ...rest] = message.split(' — ');
  const rawDetail = rest.join(' — ');
  const detail = rawDetail
    ? rawDetail.charAt(0).toUpperCase() + rawDetail.slice(1)
    : '';
  return { title: rawTitle, detail };
}

function finishClearSearchError() {
  clearTimeout(errorHideTimer);
  errorHideTimer = null;
  searchError.classList.remove('search-error--closing');
  // Only the text goes — clearing textContent on the whole toast would
  // destroy its icon and close button, breaking every later error message.
  searchErrorTitle.textContent = '';
  searchErrorText.textContent = '';
  searchError.hidden = true;
}

// variant 'error' (default) shakes the search field and paints the badge
// red; 'info', 'success', and 'removed' stay calm — no shake, no focus
// stealing, and polite live-region announcements.
function showSearchError(message, variant = 'error') {
  clearTimeout(errorHideTimer);
  errorHideTimer = null;
  searchError.classList.remove('search-error--closing', ...TOAST_VARIANTS);
  if (variant !== 'error') searchError.classList.add(`search-error--${variant}`);

  const isError = variant === 'error';
  searchError.setAttribute('role', isError ? 'alert' : 'status');
  searchError.setAttribute('aria-live', isError ? 'assertive' : 'polite');
  searchErrorBadge.innerHTML = TOAST_ICONS[variant] ?? TOAST_ICONS.error;

  const { title, detail } = splitErrorMessage(message);
  searchErrorTitle.textContent = title;
  searchErrorText.textContent = detail;

  // Keep the error visible if no weather is loaded yet; otherwise auto-dismiss
  // when the progress bar animation finishes (paused while hovering).
  const isSticky = !document.body.classList.contains('has-weather');
  searchError.dataset.sticky = String(isSticky);
  searchError.hidden = false;

  // Restart the entrance and progress animations cleanly on repeated toasts
  searchErrorChip.style.animation = 'none';
  searchErrorProgress.style.animation = 'none';
  void searchErrorChip.offsetWidth;
  searchErrorChip.style.animation = '';
  searchErrorProgress.style.animation = '';

  if (isError) {
    searchField.classList.remove('search-field--error');
    void searchField.offsetWidth;   // force a reflow so the shake replays on every failed submit
    searchField.classList.add('search-field--error');
    // Pull focus back to the field only if the visitor was interacting with
    // the page. When nothing is focused — a failed first load — focusing it
    // would pop up the keyboard on phones.
    if (document.activeElement !== document.body) searchInput.focus();
  }
}

function clearSearchError() {
  searchField.classList.remove('search-field--error');
  if (searchError.hidden || searchError.classList.contains('search-error--closing')) return;

  if (prefersReducedMotion()) {
    finishClearSearchError();
    return;
  }

  searchError.classList.add('search-error--closing');
  errorHideTimer = setTimeout(finishClearSearchError, 340);
}


/* --------------------------------------------------------------------------
   Loading state: status line, disabled buttons, dimmed dashboard
   -------------------------------------------------------------------------- */

// The buttons disable so double submits can't stack requests. The field
// itself stays usable — disabling it would drop the keyboard focus.
function beginLoading() {
  fetchInFlight = true;
  document.body.classList.add('is-loading');
  statusText.textContent = 'Loading weather data…';
  searchButton.disabled = true;
  locationButton.disabled = true;
  saveButton.disabled = true;   // the displayed city is about to change
}

function endLoading() {
  fetchInFlight = false;
  document.body.classList.remove('is-loading');
  statusText.textContent = '';
  searchButton.disabled = false;
  locationButton.disabled = false;
  // Also on a failed load: whatever is still on screen decides whether the
  // Save button is armed again or stays in its "Saved" state.
  updateSaveButton();
}


/* --------------------------------------------------------------------------
   Loading the dashboard: find the place → fetch → render
   -------------------------------------------------------------------------- */

// The one path every load takes, city search and location button alike.
// findPlace is an async function that returns { latitude, longitude,
// label } for the place to load, or null when a city can't be found.
// Only one load runs at a time, and weather is only replaced once the new
// data is complete, so a failed load keeps the previous forecast up.
async function loadWeather(findPlace) {
  if (fetchInFlight) return;

  clearSearchError();
  beginLoading();
  try {
    const place = await findPlace();
    if (!place) {
      showSearchError('City not found — check the spelling and try again.');
      return;
    }

    const json = await getWeather(place.latitude, place.longitude);
    weather = toWeatherShape(json, place);
    // Week 4: remember where the visitor ended up, so the next visit opens
    // on the same city without a geocoding round-trip.
    saveStored(STORAGE_KEYS.lastCity, {
      label: place.label,
      latitude: place.latitude,
      longitude: place.longitude,
    });
    document.body.classList.add('has-weather');
    render();
    searchInput.value = '';   // on a failed lookup the text stays for fixing
  } catch (error) {
    console.error(error);
    showSearchError(NETWORK_ERROR_MESSAGE);
  } finally {
    endLoading();
  }
}

// A city search: the geocoding API turns the name into coordinates.
function searchCity(city) {
  loadWeather(async () => {
    const place = await getCoordinates(city);
    if (!place) return null;
    return { latitude: place.latitude, longitude: place.longitude, label: formatPlaceName(place) };
  });
}

// The location button: the browser supplies the coordinates directly, so
// the geocoding step is skipped.
function loadWeatherHere(latitude, longitude) {
  loadWeather(async () => ({ latitude, longitude, label: MY_LOCATION_LABEL }));
}

// Stretch goal: ask the browser where the visitor is. The permission
// prompt comes before any loading state, so the search field never locks
// up while the prompt waits for an answer.
function useMyLocation() {
  if (fetchInFlight) return;

  if (!('geolocation' in navigator)) {
    showSearchError('This browser can’t share your location — search for a city instead.');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => loadWeatherHere(position.coords.latitude, position.coords.longitude),
    (error) => showSearchError(locationErrorMessage(error)),
    { timeout: 10000 }
  );
}

// A refusal needs a different fix from a position the browser can't work out.
function locationErrorMessage(error) {
  return error.code === error.PERMISSION_DENIED
    ? 'Location access is blocked — allow it in your browser and try again.'
    : 'Couldn’t get your location — search for a city instead.';
}


/* --------------------------------------------------------------------------
   Saved cities: Save button + chips (Week 4)
   -------------------------------------------------------------------------- */

const STAR_ICON = '<svg class="save-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.8l5.9-.8z"/></svg>';
const CHECK_ICON = '<svg class="save-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>';
const PIN_ICON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.4-6.5-10.2a6.5 6.5 0 1 1 13 0C18.5 15.6 12 21 12 21z"/><circle cx="12" cy="10.6" r="2.3"/></svg>';
const CROSS_ICON = '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="17" y1="7" x2="7" y2="17"/><line x1="7" y1="7" x2="17" y2="17"/></svg>';

// The Save button mirrors the list: a star pill while the displayed city
// isn't saved, then a calm "Saved" pill that disables itself — removal
// belongs to the chips, so there is exactly one way to unsave.
function updateSaveButton() {
  if (!weather) return;

  const isSaved = favourites.some((fav) => isSameCity(fav, weather.place));
  saveButton.disabled = isSaved;
  saveButton.classList.toggle('save-button--saved', isSaved);
  saveButton.innerHTML = isSaved
    ? `${CHECK_ICON}<span>Saved</span>`
    : `${STAR_ICON}<span>Save city</span>`;
  saveButton.setAttribute('aria-label', isSaved
    ? `${weather.place.label} is saved`
    : `Save ${weather.place.label} to your saved cities`);
}

function addCurrentCity() {
  if (!weather || fetchInFlight) return;
  const place = weather.place;

  // The disabled Saved button already guards this, but keep the check so
  // the rule holds even if the button is activated some other way.
  if (favourites.some((fav) => isSameCity(fav, place))) return;

  // 'My location' stands for wherever the visitor was, not one place, so
  // saving a new position replaces the old entry instead of stacking chips
  // that all say the same thing.
  const kept = place.label === MY_LOCATION_LABEL
    ? favourites.filter((fav) => fav.label !== MY_LOCATION_LABEL)
    : favourites;

  if (kept.length >= MAX_SAVED_CITIES) {
    showSearchError('Saved cities are full — remove a city to make room.', 'info');
    return;
  }

  favourites = [...kept, {
    label: place.label,
    latitude: place.latitude,
    longitude: place.longitude,
  }];
  saveStored(STORAGE_KEYS.favourites, favourites);
  renderFavourites();
  updateSaveButton();
  showSearchError(`${place.label} saved — added to your saved cities.`, 'success');
}

function removeFavourite(target) {
  favourites = favourites.filter((fav) => !isSameCity(fav, target));
  saveStored(STORAGE_KEYS.favourites, favourites);
  renderFavourites();
  updateSaveButton();   // removing the displayed city re-arms the Save button
  showSearchError(`${target.label} removed — cleared from your saved cities.`, 'removed');
}

function setSavedMenuOpen(open) {
  savedMenu.hidden = !open;
  savedToggle.setAttribute('aria-expanded', String(open));
}

// A removed row takes its own buttons — and the keyboard focus on them —
// with it. Hand focus to the row that took this one's place so a keyboard
// user carries on from the same spot instead of being dropped on <body>.
function focusAfterRemove(index) {
  const remaining = savedList.querySelectorAll('.saved-chip-remove');
  const next = remaining[Math.min(index, remaining.length - 1)];
  if (next) {
    next.focus();
  } else {
    savedToggle.focus();
  }
}

// Dropdown rows use real <button> elements, so keyboard focus and Enter/Space
// come for free. Each row holds two buttons side by side: load (the label)
// and the small × that removes it. The city name goes through textContent, so
// nothing from storage is ever interpolated raw.
function renderFavourites() {
  const count = favourites.length;
  savedCount.hidden = count === 0;
  savedCount.textContent = String(count);
  savedMenuLimit.textContent = `${count} / ${MAX_SAVED_CITIES}`;
  savedEmpty.hidden = count > 0;
  savedList.hidden = count === 0;
  savedToggle.setAttribute(
    'aria-label',
    count === 0 ? 'Saved cities (none saved)' : `Saved cities (${count} saved)`
  );

  savedList.replaceChildren();

  favourites.forEach((fav, index) => {
    const chip = document.createElement('li');
    const isCurrent = Boolean(weather && isSameCity(fav, weather.place));
    chip.className = isCurrent ? 'saved-chip saved-chip--active' : 'saved-chip';

    const loadButton = document.createElement('button');
    loadButton.type = 'button';
    loadButton.className = 'saved-chip-load';
    if (isCurrent) loadButton.setAttribute('aria-current', 'true');
    loadButton.innerHTML = `${PIN_ICON}<span class="saved-chip-name"></span>`;
    loadButton.querySelector('.saved-chip-name').textContent = fav.label;
    loadButton.addEventListener('click', () => {
      setSavedMenuOpen(false);
      loadWeather(async () => ({ ...fav }));   // stored coordinates — no geocoding
    });

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'saved-chip-remove';
    removeButton.innerHTML = CROSS_ICON;
    removeButton.setAttribute('aria-label', `Remove ${fav.label} from saved cities`);
    removeButton.addEventListener('click', (event) => {
      event.stopPropagation();
      const hadFocus = document.activeElement === removeButton;
      removeFavourite(fav);
      if (hadFocus) focusAfterRemove(index);
    });

    chip.append(loadButton, removeButton);
    savedList.append(chip);
  });
}

savedToggle.addEventListener('click', () => {
  setSavedMenuOpen(savedMenu.hidden);
});

document.addEventListener('click', (event) => {
  if (!savedMenu.hidden && !savedDropdown.contains(event.target)) {
    setSavedMenuOpen(false);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !savedMenu.hidden) {
    setSavedMenuOpen(false);
    savedToggle.focus();
  }
});

saveButton.addEventListener('click', addCurrentCity);


/* --------------------------------------------------------------------------
   Events: the search form and the location button
   -------------------------------------------------------------------------- */

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();   // no page reload — we fetch and update in place

  const city = searchInput.value.trim();
  if (!city) {
    showSearchError('Type a city name first — try “Bengaluru” or “Mumbai”.');
    return;
  }

  searchCity(city);
});

locationButton.addEventListener('click', useMyLocation);

// As soon as the visitor starts typing again, clicks dismiss, or the timer ends,
// the error fades out smoothly
searchInput.addEventListener('input', clearSearchError);
searchErrorClose.addEventListener('click', clearSearchError);
searchErrorProgress.addEventListener('animationend', clearSearchError);
searchErrorChip.addEventListener('animationend', (event) => {
  if (event.animationName === 'error-toast-out') finishClearSearchError();
});


/* --------------------------------------------------------------------------
   First paint
   -------------------------------------------------------------------------- */

// Always open at the top of the page on reload/hard refresh instead of
// letting the browser jump back to a previous scroll position once cards load.
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

updateUnitToggle();
renderFavourites();

// Week 4: reopen where the visitor left off. The last loaded city comes
// straight from storage by coordinates, skipping the geocoding step; the
// unit was already restored above. When storage is empty — or held
// something invalid — fall back to the Week 3 default city.
const lastCity = loadStored(STORAGE_KEYS.lastCity, null);
const lastCityIsValid = lastCity
  && typeof lastCity.label === 'string'
  && Number.isFinite(Number(lastCity.latitude))
  && Number.isFinite(Number(lastCity.longitude));

if (lastCityIsValid) {
  loadWeather(async () => ({
    label: lastCity.label,
    latitude: Number(lastCity.latitude),
    longitude: Number(lastCity.longitude),
  }));
} else {
  searchCity(DEFAULT_CITY);
}

// Phone-width text: the full placeholder only fits on wider screens, and
// the chart thins its hour labels out when the columns get narrow.
watchMedia('(max-width: 600px)', (narrow) => {
  searchInput.placeholder = narrow ? 'Search a city' : SEARCH_PLACEHOLDER;
});
watchMedia(HOURLY_COMPACT_QUERY, () => updateHourlyText());
