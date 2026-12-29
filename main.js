// =====================================
// SKYCAST - ULTIMATE WEATHER DASHBOARD
// =====================================

let selectedUnit = "C";
let latestPlace = null;
let latestData = null;

const statusText = document.getElementById("status");
const dashboard = document.getElementById("dashboard");

// Weather conditions
const weatherTypes = {
    0: ["Clear Sky", "☀️"],
    1: ["Mainly Clear", "🌤️"],
    2: ["Partly Cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Foggy", "🌫️"],
    48: ["Foggy", "🌫️"],
    51: ["Light Drizzle", "🌦️"],
    53: ["Drizzle", "🌦️"],
    55: ["Heavy Drizzle", "🌧️"],
    61: ["Light Rain", "🌦️"],
    63: ["Rainy", "🌧️"],
    65: ["Heavy Rain", "🌧️"],
    71: ["Light Snow", "🌨️"],
    73: ["Snowy", "❄️"],
    75: ["Heavy Snow", "❄️"],
    80: ["Rain Showers", "🌦️"],
    81: ["Rain Showers", "🌧️"],
    82: ["Heavy Showers", "⛈️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm", "⛈️"],
    99: ["Thunderstorm", "⛈️"]
};

// Get weather description
function getWeather(code) {
    return weatherTypes[code] || ["Unknown", "🌤️"];
}

// Convert temperature
function convertTemp(celsius) {
    if (selectedUnit === "F") {
        return Math.round((celsius * 9 / 5) + 32);
    }

    return Math.round(celsius);
}

// Format time
function formatTime(value) {
    return new Date(value).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit"
    });
}

// Format day
function formatDay(value) {
    return new Date(value + "T12:00:00")
        .toLocaleDateString("en-US", {
            weekday: "short"
        });
}

// Change background according to weather
function updateWeatherTheme(code, isDay) {

    document.body.classList.remove(
        "clear", "cloudy", "rainy", "night"
    );

    if (!isDay) {
        document.body.classList.add("night");
    }

    else if ([0, 1].includes(code)) {
        document.body.classList.add("clear");
    }

    else if ([2, 3, 45, 48].includes(code)) {
        document.body.classList.add("cloudy");
    }

    else {
        document.body.classList.add("rainy");
    }
}

// Fetch city weather
async function getWeatherData(city) {

    try {
        statusText.textContent = "Finding your city...";

        const geoResponse = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        if (!geoResponse.ok) {
            throw new Error("Unable to search for city.");
        }

        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            throw new Error("City not found. Try another name.");
        }

        const place = geoData.results[0];

        const { latitude, longitude } = place;

        statusText.textContent = "Fetching live weather...";

        const data = await fetchWeather(latitude, longitude);

        showWeather(place, data);

        statusText.textContent = "";

    }

    catch (error) {
        statusText.textContent = error.message;
        dashboard.hidden = true;
    }
}

// Fetch weather using coordinates
async function fetchWeather(latitude, longitude) {

    const params = new URLSearchParams({
        latitude,
        longitude,

        current:
            "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m",

        hourly:
            "temperature_2m,weather_code",

        daily:
            "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max",

        timezone: "auto",
        forecast_days: "7"
    });

    const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?${params}`
    );

    if (!response.ok) {
        throw new Error("Weather service unavailable.");
    }

    return await response.json();
}

// Display weather
function showWeather(place, data) {

    latestPlace = place;
    latestData = data;

    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;

    dashboard.hidden = false;

    // Background theme
    updateWeatherTheme(
        current.weather_code,
        current.is_day
    );

    // City information
    document.getElementById("city").textContent =
        `${place.name}${place.country ? ", " + place.country : ""}`;

    document.getElementById("date").textContent =
        new Date(current.time).toLocaleString("en-US", {
            weekday: "long",
            day: "numeric",
            month: "long",
            hour: "numeric",
            minute: "2-digit"
        });

    // Current temperature
    const weather = getWeather(current.weather_code);

    document.getElementById("temp").textContent =
        convertTemp(current.temperature_2m);

    document.getElementById("condition").textContent =
        weather[0];

    document.getElementById("weatherIcon").textContent =
        weather[1];

    document.getElementById("feels").textContent =
        `Feels like ${convertTemp(current.apparent_temperature)}°${selectedUnit}`;

    // Weather details
    document.getElementById("humidity").textContent =
        current.relative_humidity_2m + "%";

    document.getElementById("wind").textContent =
        current.wind_speed_10m + " km/h";

    document.getElementById("pressure").textContent =
        Math.round(current.surface_pressure) + " hPa";

    document.getElementById("uv").textContent =
        daily.uv_index_max[0];

    // Sunrise and sunset
    document.getElementById("sunrise").textContent =
        formatTime(daily.sunrise[0]);

    document.getElementById("sunset").textContent =
        formatTime(daily.sunset[0]);

    // Hourly forecast
    const hourlyBox = document.getElementById("hourly");

    hourlyBox.innerHTML = "";

    const currentIndex = hourly.time.findIndex(
        time => time >= current.time
    );

    const startIndex = currentIndex === -1
        ? 0
        : currentIndex;

    hourly.time.slice(startIndex, startIndex + 8)
        .forEach((time, index) => {

            const actualIndex = startIndex + index;

            const hourWeather = getWeather(
                hourly.weather_code[actualIndex]
            );

            hourlyBox.innerHTML += `
                <div class="hour">
                    <p>${formatTime(time)}</p>
                    <span>${hourWeather[1]}</span>
                    <h3>${convertTemp(
                        hourly.temperature_2m[actualIndex]
                    )}°${selectedUnit}</h3>
                    <p>${hourWeather[0]}</p>
                </div>
            `;
        });

    // Weekly forecast
    const weeklyBox = document.getElementById("weekly");

    weeklyBox.innerHTML = "";

    daily.time.forEach((day, index) => {

        const dayWeather = getWeather(
            daily.weather_code[index]
        );

        const dayName = index === 0
            ? "Today"
            : formatDay(day);

        weeklyBox.innerHTML += `
            <div class="day">
                <strong>${dayName}</strong>

                <span>
                    ${dayWeather[1]} ${dayWeather[0]}
                </span>

                <strong>
                    ${convertTemp(daily.temperature_2m_max[index])}°
                    /
                    ${convertTemp(daily.temperature_2m_min[index])}°
                </strong>
            </div>
        `;
    });
}

// Search city
document.getElementById("searchForm")
    .addEventListener("submit", function(event) {

        event.preventDefault();

        const city = document.getElementById("cityInput")
            .value.trim();

        if (city) {
            getWeatherData(city);
        }
    });

// Celsius and Fahrenheit switch
document.getElementById("unitBtn")
    .addEventListener("click", function() {

        selectedUnit = selectedUnit === "C" ? "F" : "C";

        if (latestData) {
            showWeather(latestPlace, latestData);
        }
    });

// Refresh weather
document.getElementById("refreshBtn")
    .addEventListener("click", function() {

        if (latestPlace?.name === "Your Location") {
            loadMyLocation();
        }

        else {
            getWeatherData(
                latestPlace?.name || "Jabalpur"
            );
        }
    });

// Detect current location
async function loadMyLocation() {

    if (!navigator.geolocation) {
        statusText.textContent =
            "Location is not supported by your browser.";

        return;
    }

    statusText.textContent = "Detecting your location...";

    navigator.geolocation.getCurrentPosition(

        async (position) => {

            try {

                const { latitude, longitude } =
                    position.coords;

                const data = await fetchWeather(
                    latitude,
                    longitude
                );

                showWeather({
                    name: "Your Location",
                    country: ""
                }, data);

                statusText.textContent = "";

            }

            catch (error) {

                statusText.textContent = error.message;
            }
        },

        () => {

            statusText.textContent =
                "Please allow location access.";
        }
    );
}

// Location button
document.getElementById("locationBtn")
    .addEventListener("click", loadMyLocation);

// Start dashboard with Jabalpur weather
getWeatherData("Jabalpur");