// Breeze — Week 2: the dashboard is rendered from data.
//
// The sampleWeather object below is the single source of truth for what
// the page shows: edit a value, refresh, and the page updates. A later
// week will replace this object with live API data — the rendering stays
// exactly the same, only the data source changes.
//
// Every temperature is stored in Celsius and converted only when
// rendering, so stored values and displayed values never drift apart.

const sampleWeather = {
  current: {
    city: 'Bengaluru',
    date: '2026-12-06',
    condition: 'mostly sunny',
    tempC: 26,
    highC: 28,
    lowC: 17,
    windKph: 12,
    humidity: 58,
  },
  daily: [
    { date: '2026-12-06', condition: 'mostly sunny', highC: 28, lowC: 17 },
    { date: '2026-12-07', condition: 'sunny', highC: 29, lowC: 17 },
    { date: '2026-12-08', condition: 'partly cloudy', highC: 27, lowC: 16 },
    { date: '2026-12-09', condition: 'cloudy', highC: 25, lowC: 16 },
    { date: '2026-12-10', condition: 'rain', highC: 24, lowC: 15 },
    { date: '2026-12-11', condition: 'sunny', highC: 27, lowC: 16 },
    { date: '2026-12-12', condition: 'mostly sunny', highC: 28, lowC: 17 },
  ],
};

let unit = 'c'; // the active temperature unit: 'c' or 'f'


/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

// Map a condition to a weather emoji. Unknown conditions fall back to a
// calm default so the UI never shows an empty icon.
const conditionEmoji = {
  'sunny': '☀️',
  'mostly sunny': '🌤️',
  'partly cloudy': '⛅',
  'cloudy': '☁️',
  'fog': '🌫️',
  'rain': '🌧️',
};

function getWeatherEmoji(condition) {
  const key = condition.toLowerCase().trim();
  return conditionEmoji[key] ?? '🌤️';
}

// Map a condition to a background theme for the page sky (stretch goal)
const conditionThemes = {
  'sunny': 'sunny',
  'mostly sunny': 'sunny',
  'partly cloudy': 'cloudy',
  'cloudy': 'cloudy',
  'fog': 'cloudy',
  'rain': 'rainy',
};

function applyConditionTheme(condition) {
  const key = condition.toLowerCase().trim();
  document.body.dataset.condition = conditionThemes[key] ?? 'cloudy';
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

// Parse 'YYYY-MM-DD' as a local date, not UTC, so the weekday name is
// always right no matter which timezone the visitor is in.
function toDate(dateString) {
  return new Date(`${dateString}T00:00:00`);
}

function formatLongDate(dateString) {
  return toDate(dateString).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function formatWeekday(dateString) {
  return toDate(dateString).toLocaleDateString('en-IN', { weekday: 'short' });
}

function formatWeekdayLong(dateString) {
  return toDate(dateString).toLocaleDateString('en-IN', { weekday: 'long' });
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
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


/* --------------------------------------------------------------------------
   Rendering
   -------------------------------------------------------------------------- */

function renderCurrent(data) {
  const current = data.current;
  const emoji = getWeatherEmoji(current.condition);

  cityElement.textContent = current.city;
  dateElement.textContent = formatLongDate(current.date);
  tempValueElement.textContent = formatTemp(current.tempC);
  unitElement.textContent = unitLabel();
  conditionElement.textContent = capitalize(current.condition);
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

    // The day matching the current weather's date is "today"
    if (day.date === sampleWeather.current.date) {
      card.classList.add('forecast-card--today');
    }

    // Data here comes from our own object, so a template literal is safe.
    // When live API data arrives in a later week, it gets sanitised first.
    card.innerHTML = `
      <span class="forecast-day"><abbr title="${formatWeekdayLong(day.date)}">${formatWeekday(day.date)}</abbr></span>
      <span class="forecast-icon" role="img" aria-label="${day.condition}">${getWeatherEmoji(day.condition)}</span>
      <span class="forecast-temps">
        <span class="forecast-high">${formatTemp(day.highC)}°</span>
        <span class="forecast-low">${formatTemp(day.lowC)}°</span>
      </span>
    `;

    forecastRowElement.append(card);
  }
}

function render() {
  applyConditionTheme(sampleWeather.current.condition);
  renderCurrent(sampleWeather);
  renderForecast(sampleWeather.daily);
}


/* --------------------------------------------------------------------------
   Unit toggle (°C / °F)
   -------------------------------------------------------------------------- */

const unitButtons = document.querySelectorAll('.unit-button');

function updateUnitToggle() {
  for (const button of unitButtons) {
    const isActive = button.dataset.unit === unit;
    button.classList.toggle('unit-button--active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  }
}

for (const button of unitButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.unit === unit) return;
    unit = button.dataset.unit;
    updateUnitToggle();
    render();   // every temperature on the page is re-rendered in the new unit
  });
}


/* --------------------------------------------------------------------------
   Search: update the city from the form, reject empty input
   -------------------------------------------------------------------------- */

const searchForm = document.querySelector('.search-form');
const searchInput = document.querySelector('.search-input');
const searchField = document.querySelector('.search-field');
const searchError = document.querySelector('#search-error');

function showSearchError(message) {
  searchError.textContent = message;
  searchError.hidden = false;
  searchField.classList.add('search-field--error');
  searchInput.focus();
}

function clearSearchError() {
  searchError.textContent = '';
  searchError.hidden = true;
  searchField.classList.remove('search-field--error');
}

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();   // no page reload — we update the card in place

  const city = searchInput.value.trim();
  if (!city) {
    showSearchError('Type a city name first — try “Bengaluru” or “Mumbai”.');
    return;
  }

  clearSearchError();
  sampleWeather.current.city = city;
  render();   // same re-render path the unit toggle uses
  searchInput.value = '';
});

// As soon as the visitor starts typing again, the error goes away
searchInput.addEventListener('input', clearSearchError);


/* --------------------------------------------------------------------------
   First paint
   -------------------------------------------------------------------------- */

render();
