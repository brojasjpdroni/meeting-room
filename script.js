const CONFIG = {
  // Coordinate esempio: Genova
  weather: {
    latitude: 44.4056,
    longitude: 8.9463,
    timezone: "Europe/Rome"
  },

  rss: {
    // Per una pagina frontend statica spesso il feed RSS diretto ha problemi CORS.
    // Questo endpoint converte l'RSS in JSON.
    url: "https://api.rss2json.com/v1/api.json?rss_url=https://www.ansa.it/canale_tecnologia/notizie/tecnologia_rss.xml"
  },

  newsRotationMs: 12000
};

let newsItems = [];
let newsIndex = 0;

/* =========================
   OROLOGI
========================= */

function updateClock() {
  const now = new Date();

  const italyTime = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  }).format(now);

  const italyDate = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Europe/Rome",
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric"
  }).format(now);

  document.getElementById("italy-time").textContent = italyTime;
  document.getElementById("italy-date").textContent = capitalize(italyDate);

  const beijingTime = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(now);

  const beijingDate = new Intl.DateTimeFormat("it-IT", {
    timeZone: "Asia/Shanghai",
    day: "2-digit",
    month: "short"
  }).format(now);

  document.getElementById("beijing-time").textContent = beijingTime;
  document.getElementById("beijing-date").textContent = capitalize(beijingDate);

  const nyTime = new Intl.DateTimeFormat("it-IT", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(now);

  const nyDate = new Intl.DateTimeFormat("it-IT", {
    timeZone: "America/New_York",
    day: "2-digit",
    month: "short"
  }).format(now);

  document.getElementById("ny-time").textContent = nyTime;
  document.getElementById("ny-date").textContent = capitalize(nyDate);
}

/* =========================
   NEWS RSS
========================= */

async function loadNews() {
  const loader = document.getElementById("news-loader");
  const card = document.getElementById("news-card");

  try {
    const response = await fetch(CONFIG.rss.url);
    if (!response.ok) {
      throw new Error("Errore nel caricamento news");
    }

    const data = await response.json();

    if (!data.items || !data.items.length) {
      throw new Error("Nessuna news disponibile");
    }

    newsItems = data.items.slice(0, 10);

    loader.classList.add("hidden");
    card.classList.remove("hidden");

    renderNews();
    setInterval(rotateNews, CONFIG.newsRotationMs);
  } catch (error) {
    loader.textContent = "Impossibile caricare le news al momento.";
    console.error(error);
  }
}

function renderNews() {
  if (!newsItems.length) return;

  const item = newsItems[newsIndex];
  const title = document.getElementById("news-title");
  const description = document.getElementById("news-description");
  const link = document.getElementById("news-link");

  title.textContent = cleanText(item.title || "Aggiornamento tecnologia");
  description.textContent = truncateText(
    cleanText(stripHtml(item.description || "")) || "Apri la notizia per maggiori dettagli.",
    220
  );
  link.href = item.link || "#";
}

function rotateNews() {
  if (!newsItems.length) return;
  newsIndex = (newsIndex + 1) % newsItems.length;
  renderNews();
}

/* =========================
   METEO
========================= */

async function loadWeather() {
  const loader = document.getElementById("weather-loader");
  const grid = document.getElementById("weather-grid");

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${CONFIG.weather.latitude}&longitude=${CONFIG.weather.longitude}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=${encodeURIComponent(CONFIG.weather.timezone)}&forecast_days=4`;

  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Errore meteo");
    }

    const data = await response.json();
    const daily = data.daily;

    if (!daily || !daily.time || !daily.time.length) {
      throw new Error("Dati meteo non disponibili");
    }

    const cards = daily.time.map((date, index) => {
      const name = formatDayName(date, index);
      const max = Math.round(daily.temperature_2m_max[index]);
      const min = Math.round(daily.temperature_2m_min[index]);
      const weatherCode = daily.weathercode[index];

      return `
        <div class="weather-day">
          <div class="weather-name">${name}</div>
          <div class="weather-icon">${weatherIcon(weatherCode)}</div>
          <div class="weather-temp">${max}°</div>
          <div class="weather-range">Min ${min}° / Max ${max}°</div>
        </div>
      `;
    }).join("");

    grid.innerHTML = cards;
    loader.classList.add("hidden");
    grid.classList.remove("hidden");
  } catch (error) {
    loader.textContent = "Impossibile caricare il meteo al momento.";
    console.error(error);
  }
}

function formatDayName(dateString, index) {
  if (index === 0) return "Oggi";
  if (index === 1) return "Domani";

  const date = new Date(dateString);
  const label = new Intl.DateTimeFormat("it-IT", {
    weekday: "long"
  }).format(date);

  return capitalize(label);
}

function weatherIcon(code) {
  if ([0].includes(code)) return "☀️";
  if ([1, 2].includes(code)) return "🌤️";
  if ([3].includes(code)) return "☁️";
  if ([45, 48].includes(code)) return "🌫️";
  if ([51, 53, 55, 56, 57].includes(code)) return "🌦️";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "🌧️";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "❄️";
  if ([95, 96, 99].includes(code)) return "⛈️";
  return "🌡️";
}

/* =========================
   HELPERS
========================= */

function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function stripHtml(html) {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.textContent || div.innerText || "";
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trim() + "...";
}

function cleanText(text) {
  return text
    .replace(/\s+/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();
}

/* =========================
   INIT
========================= */

updateClock();
setInterval(updateClock, 1000);

loadNews();
loadWeather();