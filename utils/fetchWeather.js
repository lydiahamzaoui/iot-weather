const axios = require("axios");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Source principale : Open-Meteo
async function fromOpenMeteo() {
  const { data } = await axios.get("https://api.open-meteo.com/v1/forecast", {
    params: { latitude: 36.75, longitude: 3.06, current: "temperature_2m,relative_humidity_2m" },
    timeout: 10000,
  });
  return {
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    timestamp: new Date(),
  };
}

// Source de secours : MET Norway (exige un User-Agent)
async function fromMetNo() {
  const { data } = await axios.get("https://api.met.no/weatherapi/locationforecast/2.0/compact", {
    params: { lat: 36.75, lon: 3.06 },
    headers: { "User-Agent": "hamzaoui-meteo/1.0 github.com/lydiahamzaoui/iot-weather" },
    timeout: 10000,
  });
  const d = data.properties.timeseries[0].data.instant.details;
  return {
    temperature: d.air_temperature,
    humidity: d.relative_humidity,
    timestamp: new Date(),
  };
}

async function fetchWeather() {
  for (let i = 1; i <= 3; i++) {
    try {
      return await fromOpenMeteo();
    } catch (err) {
      console.error(`Open-Meteo, essai ${i} : ${err.message}`);
      if (i < 3) await sleep(i * 2000);
    }
  }
  console.log("Bascule sur MET Norway");
  return fromMetNo();
}

module.exports = fetchWeather;
