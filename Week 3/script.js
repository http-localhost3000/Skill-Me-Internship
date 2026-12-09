// Breeze — Week 3: live weather from the Open-Meteo API.
//
// Week 2 rendered the dashboard from a hand-written sampleWeather object.
// This week the page fetches real data: a city name is turned into
// coordinates by the geocoding API, and those coordinates into weather by
// the forecast API. The response is converted into the exact shape Week 2's
// renderers already expect — only the data source changed.
//
// Every temperature is still stored in Celsius and converted only when
// rendering, so stored values and displayed values never drift apart.

const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_API_URL = 'https://api.open-meteo.com/v1/forecast';

const DEFAULT_CITY = 'Bengaluru';   // fetched automatically on first paint

const NETWORK_ERROR_MESSAGE =
  'Couldn’t reach the weather service — check your connection and try again.';

let weather = null;          // the live dashboard data, filled in by searches
let unit = 'c';              // the active temperature unit: 'c' or 'f'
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
// date formatting shows the city's actual day.
function toWeatherShape(json, cityLabel) {
  const { current, daily, timezone } = json;
  
  // Update the global timezone for date formatting
  currentTimezone = timezone;

  return {
    current: {
      city: cityLabel,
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
  };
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
const searchErrorTitle = searchError.querySelector('.search-error-title');
const searchErrorText = searchError.querySelector('.search-error-text');
const searchErrorClose = searchError.querySelector('.search-error-close');
const searchErrorProgress = searchError.querySelector('.search-error-progress');
const statusElement = document.querySelector('.app-status');
const statusText = document.querySelector('.status-text');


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

function render() {
  if (!weather) return;   // nothing fetched yet — the page waits for the API

  applyConditionTheme(weather.current.code);
  renderCurrent(weather);
  renderForecast(weather.daily);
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
    updateUnitToggle();
    animateUnitChange();   // every temperature re-renders, smoothly
  });
}


/* --------------------------------------------------------------------------
   Search errors: floating transparent glassmorphic toast in the top-right corner
   -------------------------------------------------------------------------- */

let errorHideTimer = null;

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

function showSearchError(message) {
  clearTimeout(errorHideTimer);
  errorHideTimer = null;
  searchError.classList.remove('search-error--closing');

  const { title, detail } = splitErrorMessage(message);
  searchErrorTitle.textContent = title;
  searchErrorText.textContent = detail;

  // Keep the error visible if no weather is loaded yet; otherwise auto-dismiss
  // when the progress bar animation finishes (paused while hovering).
  const isSticky = !document.body.classList.contains('has-weather');
  searchError.dataset.sticky = String(isSticky);
  searchError.hidden = false;

  // Restart the entrance and progress animations cleanly on repeated errors
  searchErrorChip.style.animation = 'none';
  searchErrorProgress.style.animation = 'none';
  void searchErrorChip.offsetWidth;
  searchErrorChip.style.animation = '';
  searchErrorProgress.style.animation = '';

  searchField.classList.remove('search-field--error');
  void searchField.offsetWidth;   // force a reflow so the shake replays on every failed submit
  searchField.classList.add('search-field--error');
  // Pull focus back to the field only if the visitor was interacting with
  // the page. When nothing is focused — a failed first load — focusing it
  // would pop up the keyboard on phones.
  if (document.activeElement !== document.body) searchInput.focus();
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
}

function endLoading() {
  fetchInFlight = false;
  document.body.classList.remove('is-loading');
  statusText.textContent = '';
  searchButton.disabled = false;
  locationButton.disabled = false;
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
    weather = toWeatherShape(json, place.label);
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
  loadWeather(async () => ({ latitude, longitude, label: 'My location' }));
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

updateUnitToggle();
searchCity(DEFAULT_CITY);
