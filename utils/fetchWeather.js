const axios = require("axios");

// Alger par défaut
const URL = "https://api.open-meteo.com/v1/forecast";

async function fetchWeather() {
  const { data } = await axios.get(URL, {
    params: { latitude: 36.75, longitude: 3.06, current: "temperature_2m,relative_humidity_2m" },
    timeout: 10000,
  });
  return {
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    timestamp: new Date(), // heure de la collecte
  };
}

module.exports = fetchWeather;
