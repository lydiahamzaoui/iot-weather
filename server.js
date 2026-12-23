const express = require("express");
const mongoose = require("mongoose");
const path = require("path");
const Reading = require("./models/Reading");
const fetchWeather = require("./utils/fetchWeather");
const readingRoutes = require("./routes/readingRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/WeatherDB";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", readingRoutes);

async function fetchAndStore() {
  try {
    const r = await Reading.create(await fetchWeather());
    console.log(`Mesure enregistrée : ${r.temperature} °C, ${r.humidity} %`);
  } catch (err) {
    console.error("Collecte échouée :", err.message);
  }
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("MongoDB connecté");
    app.listen(PORT, () => console.log(`Serveur sur le port ${PORT}`));
    fetchAndStore(); // une mesure au démarrage
    setInterval(fetchAndStore, 60 * 60 * 1000);
  })
  .catch((err) => {
    console.error("Connexion MongoDB impossible :", err.message);
    process.exit(1);
  });
