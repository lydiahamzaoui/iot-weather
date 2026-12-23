const router = require("express").Router();
const mongoose = require("mongoose");
const Reading = require("../models/Reading");
const fetchWeather = require("../utils/fetchWeather");

const handle = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    console.error(err.message);
    res.status(500).json({ error: "Erreur du serveur" });
  });

router.post("/readings/fetch-now", handle(async (req, res) => {
  res.status(201).json(await Reading.create(await fetchWeather()));
}));

router.get("/readings/current", handle(async (req, res) => {
  const reading = await Reading.findOne().sort({ timestamp: -1 });
  if (!reading) return res.status(404).json({ error: "Aucune mesure" });
  res.json(reading);
}));

router.get("/readings/last24", handle(async (req, res) => {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  res.json(await Reading.find({ timestamp: { $gte: since } }).sort({ timestamp: -1 }));
}));

router.get("/readings", handle(async (req, res) => {
  res.json(await Reading.find().sort({ timestamp: -1 }));
}));

router.delete("/readings/:id", handle(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: "ID invalide" });
  const deleted = await Reading.findByIdAndDelete(req.params.id);
  if (!deleted) return res.status(404).json({ error: "Mesure introuvable" });
  res.json({ message: "Mesure supprimée" });
}));

module.exports = router;
