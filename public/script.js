const $ = (id) => document.getElementById(id);
const TZ = "Africa/Algiers";
const fmt = (t, o) => new Date(t).toLocaleString("fr-FR", { timeZone: TZ, ...o });
const fullDate = (t) => fmt(t, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

async function api(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`Erreur ${res.status}`);
  return res.json();
}

/* Le ciel suit l'heure réelle d'Alger */
function paintSky() {
  let h = parseInt(new Date().toLocaleString("en-US", { timeZone: TZ, hour: "numeric", hour12: false }), 10) % 24;
  const skies = [
    [21, 5, "#070f24", "#16305c"], [5, 8, "#3b4a8f", "#f4a27a"],
    [8, 17, "#1f6fb5", "#8fd0ee"], [17, 21, "#4a3a86", "#f2855a"],
  ];
  const s = skies.find(([a, b]) => (a < b ? h >= a && h < b : h >= a || h < b));
  const root = document.documentElement.style;
  root.setProperty("--top", s[2]);
  root.setProperty("--bottom", s[3]);
  const day = h >= 6 && h < 18;
  const p = day ? (h - 6) / 12 : ((h - 18 + 24) % 24) / 12;
  const orb = $("orb");
  orb.className = "orb " + (day ? "sun" : "moon");
  orb.style.left = 12 + 76 * p + "%";
  orb.style.top = 62 - 50 * Math.sin(Math.PI * p) + "%";
}

function tween(el, to) {
  const from = parseFloat(el.textContent) || 0, t0 = performance.now();
  const step = (now) => {
    const k = Math.min((now - t0) / 900, 1);
    el.textContent = (from + (to - from) * (1 - Math.pow(1 - k, 3))).toFixed(1);
    if (k < 1) requestAnimationFrame(step); else el.textContent = to;
  };
  requestAnimationFrame(step);
}

function drawChart(readings) {
  const el = $("chart");
  if (!readings.length) { el.innerHTML = '<p class="empty">Aucune mesure sur les dernières 24 heures. Cliquez sur Fetch Now.</p>'; return; }
  const data = [...readings].reverse();
  const W = 900, H = 320, L = 44, R = 44, T = 16, B = 34;
  const t1 = Date.now(), t0 = t1 - 864e5;
  const temps = data.map((r) => r.temperature);
  const lo = Math.floor(Math.min(...temps)) - 1, hi = Math.ceil(Math.max(...temps)) + 1;
  const x = (t) => L + ((new Date(t) - t0) / (t1 - t0)) * (W - L - R);
  const yT = (v) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const yH = (v) => T + ((100 - v) / 100) * (H - T - B);
  const pts = (f) => data.map((r) => `${x(r.timestamp).toFixed(1)},${f(r).toFixed(1)}`);
  const area = `M${x(data[0].timestamp)},${H - B} L${pts((r) => yH(r.humidity)).join(" L")} L${x(data.at(-1).timestamp)},${H - B}Z`;
  let ticks = "";
  for (let k = 0; k <= 4; k++) {
    const t = t0 + k * 6 * 36e5, px = x(t);
    ticks += `<line class="grid" x1="${px}" x2="${px}" y1="${T}" y2="${H - B}"/><text x="${px}" y="${H - 10}" text-anchor="middle">${fmt(t, { hour: "2-digit", minute: "2-digit" })}</text>`;
  }
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbes de température et d'humidité sur 24 heures">
    ${ticks}
    <text x="${L - 8}" y="${T + 4}" text-anchor="end">${hi}°</text><text x="${L - 8}" y="${H - B}" text-anchor="end">${lo}°</text>
    <text x="${W - R + 8}" y="${T + 4}">100%</text><text x="${W - R + 8}" y="${H - B}">0%</text>
    <path d="${area}" fill="#5fd4ff" fill-opacity=".16" stroke="#5fd4ff" stroke-opacity=".5"/>
    <polyline points="${pts((r) => yT(r.temperature)).join(" ")}" fill="none" stroke="#ffb347" stroke-width="3" stroke-linejoin="round"/>
    ${data.map((r) => `<circle cx="${x(r.timestamp)}" cy="${yT(r.temperature)}" r="5" fill="#ffb347" stroke="#08121f" stroke-width="2"><title>${fullDate(r.timestamp)} : ${r.temperature} °C, ${r.humidity} %</title></circle>`).join("")}
  </svg>`;
  const min = Math.min(...temps), max = Math.max(...temps);
  $("summary").textContent = `${data.length} mesure${data.length > 1 ? "s" : ""} : de ${min} °C à ${max} °C, avec une humidité moyenne de ${Math.round(data.reduce((s, r) => s + r.humidity, 0) / data.length)} %.`;
}

function drawLog(all) {
  $("count").textContent = all.length ? `${all.length} mesure${all.length > 1 ? "s" : ""} gardée${all.length > 1 ? "s" : ""} en mémoire, de la plus récente à la plus ancienne.` : "Le journal est vide.";
  $("log").innerHTML = all.map((r) => `
    <div class="row"><span>${fullDate(r.timestamp)}</span><b>${r.temperature} °C</b>
    <span class="bar-wrap"><span class="bar"><i style="width:${r.humidity}%"></i></span>${r.humidity} %</span>
    <button class="del" data-id="${r._id}" aria-label="Supprimer cette mesure">×</button></div>`).join("");
}

async function refresh() {
  paintSky();
  try {
    const [last24, all] = await Promise.all([api("/api/readings/last24"), api("/api/readings")]);
    drawChart(last24);
    drawLog(all);
    if (!all.length) { $("time").textContent = "Aucune mesure pour l’instant. Lancez la première."; $("water").style.setProperty("--level", "0%"); return; }
    const c = await api("/api/readings/current");
    tween($("temp"), c.temperature);
    tween($("hum"), c.humidity);
    $("water").style.setProperty("--level", c.humidity + "%");
    $("time").textContent = `Mesure du ${fullDate(c.timestamp)}, heure d’Alger`;
  } catch (err) {
    $("status").textContent = `Chargement impossible. ${err.message}. Rechargez la page.`;
  }
}

$("fetchBtn").addEventListener("click", async () => {
  const btn = $("fetchBtn");
  btn.disabled = true;
  btn.classList.add("sending");
  $("status").textContent = "La station interroge le ciel…";
  try {
    await api("/api/readings/fetch-now", { method: "POST" });
    $("status").textContent = "Nouvelle mesure enregistrée.";
    await refresh();
  } catch (err) {
    $("status").textContent = `Collecte échouée. ${err.message}. Réessayez dans un instant.`;
  }
  btn.disabled = false;
  btn.classList.remove("sending");
});

$("log").addEventListener("click", async (e) => {
  const id = e.target.dataset.id;
  if (!id || !confirm("Supprimer cette mesure ?")) return;
  try { await api(`/api/readings/${id}`, { method: "DELETE" }); await refresh(); }
  catch (err) { $("status").textContent = `Suppression échouée. ${err.message}`; }
});

refresh();
setInterval(refresh, 60 * 1000);
