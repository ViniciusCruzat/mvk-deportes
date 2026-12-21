"use strict";
// Deportes y cripto — deportes.mvk.cl
// Contenido y estilo tomados del cubo-pro de Edir (pantallas: reloj, Bitcoin, UFC, UFC en vivo,
// fútbol chileno, Champions), más lo propio de esta página (indicadores, box, NBA, fútbol del día).
// Todo corre en el navegador: las fuentes (ESPN, CoinGecko, Boxerbook, mindicador, Open-Meteo) permiten consultas directas.

const ZONA = "America/Santiago";
const SECCIONES = [
  ["reloj", "Reloj y clima"],
  ["cripto", "Bitcoin y Ethereum"],
  ["indicadores", "UF, dólar y otros (Chile)"],
  ["ufc", "UFC (y UFC en vivo)"],
  ["futbolcl", "Fútbol chileno: mis equipos"],
  ["champions", "Champions League"],
  ["futbol", "Fútbol del día (ligas)"],
  ["box", "Box"],
  ["nba", "NBA"],
];
const LIGAS = [
  ["uefa.champions", "Champions League"], ["uefa.europa", "Europa League"],
  ["eng.1", "Premier League"], ["esp.1", "LaLiga"], ["ita.1", "Serie A"],
  ["ger.1", "Bundesliga"], ["fra.1", "Ligue 1"], ["por.1", "Portugal"],
  ["ned.1", "Países Bajos"], ["usa.1", "MLS"], ["mex.1", "Liga MX"],
  ["arg.1", "Argentina"], ["bra.1", "Brasil"], ["chi.1", "Chile"],
  ["conmebol.libertadores", "Libertadores"], ["conmebol.sudamericana", "Sudamericana"],
  ["fifa.world", "Mundial"], ["fifa.worldq.conmebol", "Eliminatorias"],
];
// Equipos de la Primera División chilena (id de ESPN -> nombre corto), del cubo-pro
const EQUIPOS = [
  ["2688", "Colo-Colo"], ["4139", "U. de Chile"], ["885", "U. Católica"], ["4138", "Audax Italiano"],
  ["4133", "Cobresal"], ["8186", "Coquimbo Unido"], ["8110", "D. Concepción"], ["19195", "D. Limache"],
  ["4129", "Everton"], ["4134", "Huachipato"], ["4137", "La Serena"], ["6072", "O'Higgins"],
  ["4422", "Palestino"], ["5362", "U. de Concepción"], ["10144", "U. La Calera"], ["7427", "Ñublense"],
];
const LIGAS_CL = [["chi.1", "Primera División"], ["conmebol.libertadores", "Copa Libertadores"],
  ["conmebol.sudamericana", "Copa Sudamericana"], ["chi.copa_chi", "Copa Chile"]];
const CIUDADES = [
  ["santiago", "Santiago Centro", -33.4489, -70.6693], ["macul", "Macul", -33.4869, -70.5986],
  ["nunoa", "Ñuñoa", -33.4569, -70.5975], ["providencia", "Providencia", -33.4314, -70.6093],
  ["lascondes", "Las Condes", -33.4087, -70.5665], ["vitacura", "Vitacura", -33.3903, -70.5745],
  ["lobarnechea", "Lo Barnechea", -33.3557, -70.5183], ["huechuraba", "Huechuraba", -33.3694, -70.6364],
  ["laflorida", "La Florida", -33.5225, -70.5987], ["puentealto", "Puente Alto", -33.6117, -70.5758],
  ["maipu", "Maipú", -33.511, -70.758], ["sanbernardo", "San Bernardo", -33.5921, -70.6996],
  ["colina", "Colina", -33.2044, -70.675], ["valparaiso", "Valparaíso", -33.0472, -71.6127],
  ["vinadelmar", "Viña del Mar", -33.0246, -71.5518], ["rancagua", "Rancagua", -34.1701, -70.7406],
  ["talca", "Talca", -35.4264, -71.6554], ["concepcion", "Concepción", -36.827, -73.0498],
  ["temuco", "Temuco", -38.7359, -72.5904], ["puertomontt", "Puerto Montt", -41.4693, -72.9424],
  ["laserena", "La Serena", -29.9027, -71.2519], ["antofagasta", "Antofagasta", -23.6509, -70.3975],
  ["iquique", "Iquique", -20.2141, -70.1524], ["puntaarenas", "Punta Arenas", -53.1638, -70.9171],
];
const INDICADORES = [["uf", "UF"], ["dolar", "Dólar observado"], ["euro", "Euro"], ["utm", "UTM"], ["ipc", "IPC (mensual)"]];
const PREDETERMINADO = {
  reloj: true, cripto: true, indicadores: true, ufc: true, futbolcl: true, champions: true, futbol: true, box: true, nba: true,
  indicadoresLista: ["uf", "dolar"],
  ligas: ["uefa.champions", "eng.1", "esp.1", "ita.1", "ger.1", "fra.1", "chi.1", "arg.1", "bra.1", "conmebol.libertadores"],
  equipos: ["2688", "4139", "885"], ciudad: "santiago",
  monedas: "bitcoin,ethereum", divisa: "usd", boxSoloTitulos: true, segundos: 12,
};

// ---------- Configuración: link (?cfg=) > guardada en el equipo > predeterminada ----------
// Solo se aceptan claves conocidas con valores de la lista: un link ajeno no puede meter otra cosa
function limpiarConfig(x) {
  const c = {}; if (!x || typeof x !== "object" || Array.isArray(x)) return c;
  for (const [k] of SECCIONES) if (typeof x[k] === "boolean") c[k] = x[k];
  const lista = (v, permitidos) => Array.isArray(v) ? v.filter(s => permitidos.includes(s)) : undefined;
  const ligas = lista(x.ligas, LIGAS.map(l => l[0])); if (ligas) c.ligas = ligas;
  const ind = lista(x.indicadoresLista, INDICADORES.map(l => l[0])); if (ind) c.indicadoresLista = ind;
  const eq = lista(x.equipos, EQUIPOS.map(l => l[0])); if (eq) c.equipos = eq;
  if (CIUDADES.some(ci => ci[0] === x.ciudad)) c.ciudad = x.ciudad;
  if (typeof x.monedas === "string") {
    const m = x.monedas.replace(/\s/g, "").toLowerCase();
    if (/^[a-z0-9-]+(,[a-z0-9-]+)*$/.test(m) && m.length <= 200) c.monedas = m;
  }
  if (x.divisa === "usd" || x.divisa === "clp") c.divisa = x.divisa;
  if (typeof x.boxSoloTitulos === "boolean") c.boxSoloTitulos = x.boxSoloTitulos;
  const s = parseInt(x.segundos, 10); if (s >= 3 && s <= 600) c.segundos = s;
  return c;
}
function leerConfig() {
  let cfg = { ...PREDETERMINADO };
  try { Object.assign(cfg, limpiarConfig(JSON.parse(localStorage.getItem("dep-config") || "{}"))); } catch {}
  const p = new URLSearchParams(location.search);
  if (p.get("cfg")) {
    try { Object.assign(cfg, limpiarConfig(JSON.parse(decodeURIComponent(escape(atob(p.get("cfg"))))))); } catch {}
  }
  return cfg;
}
let cfg = leerConfig();
const enPantalla = () => document.body.classList.contains("pantalla");
if (new URLSearchParams(location.search).get("pantalla") === "1") document.body.classList.add("pantalla");

// ---------- Utilidades ----------
const fmtHora = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false });
const fmtDia = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, weekday: "short", day: "numeric", month: "short" });
const fmtFechaLarga = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });
function fechaChile(d = new Date(), sumarDias = 0) {
  const x = new Date(d.getTime() + sumarDias * 86400000);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(x).map(o => [o.type, o.value]));
  return `${p.year}${p.month}${p.day}`;
}
function esHoy(iso) { return fechaChile(new Date(iso)) === fechaChile(); }
function cuando(iso) {
  const d = new Date(iso);
  return esHoy(iso) ? fmtHora.format(d) : `${fmtDia.format(d)} ${fmtHora.format(d)}`;
}
// "hoy", "mañana", "en 4 días", "ayer", "hace 3 días"
function enDias(iso) {
  const a = fechaChile(new Date(iso)), h = fechaChile();
  const f = s => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
  const n = Math.round((f(a) - f(h)) / 86400000);
  return n === 0 ? "hoy" : n === 1 ? "mañana" : n === -1 ? "ayer" : n > 0 ? `en ${n} días` : `hace ${-n} días`;
}
const mayus = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const urlImg = u => (typeof u === "string" && u.startsWith("https://a.espncdn.com/")) ? u : "";
const img = (u, cls = "") => urlImg(u) ? `<img class="${cls}" src="${esc(urlImg(u))}" alt="" loading="lazy">` : "";
const nf0 = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 });
const nf = (n, d = 2) => Number(n).toLocaleString("es-CL", { minimumFractionDigits: d, maximumFractionDigits: d });

async function json(url, ms = 15000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
// Caché en el equipo. Si la fuente falla, se usa lo último guardado.
async function jsonGuardado(url, minutos, transformar = d => d) {
  const k = "dep-cache2:" + url;
  try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.t < minutos * 60000) return c.d; } catch {}
  try {
    const d = transformar(await json(url));
    try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch { limpiarCache(); }
    return d;
  } catch (e) { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c) return c.d; throw e; }
}
function limpiarCache(prefijo = "dep-cache") { Object.keys(localStorage).filter(k => k.startsWith(prefijo)).forEach(k => localStorage.removeItem(k)); }
limpiarCache("dep-cache:"); // caché de la versión anterior (otro formato)

// Una "pantalla" (como las del cubo): tema de color, encabezado con título y etiqueta, y cuerpo
function pantalla(tema, titulo, etiqueta, cuerpo, extra = "") {
  return `<section class="pant ${tema}" ${extra}><div class="cab"><div class="ti">${titulo}</div>${etiqueta ? `<div class="etq">${etiqueta}</div>` : ""}</div><div class="cuerpo">${cuerpo}</div></section>`;
}
const pastilla = (txt, cls = "") => `<span class="pastilla ${cls}">${txt}</span>`;
const EN_VIVO = pastilla("● EN VIVO", "roja");

// ---------- Reloj y clima (Open-Meteo, como el cubo) ----------
const CLIMA = { 0: ["☀️", "Despejado"], 1: ["🌤️", "Mayormente despejado"], 2: ["⛅", "Parcialmente nublado"], 3: ["☁️", "Nublado"],
  45: ["🌫️", "Niebla"], 48: ["🌫️", "Niebla"], 51: ["🌦️", "Llovizna"], 53: ["🌦️", "Llovizna"], 55: ["🌦️", "Llovizna"],
  61: ["🌧️", "Lluvia débil"], 63: ["🌧️", "Lluvia"], 65: ["🌧️", "Lluvia fuerte"], 71: ["🌨️", "Nieve"], 73: ["🌨️", "Nieve"], 75: ["🌨️", "Nieve"],
  80: ["🌦️", "Chubascos"], 81: ["🌧️", "Chubascos"], 82: ["⛈️", "Chubascos fuertes"], 95: ["⛈️", "Tormenta"], 96: ["⛈️", "Tormenta"], 99: ["⛈️", "Tormenta"] };
async function seccionReloj() {
  const ci = CIUDADES.find(c => c[0] === cfg.ciudad) || CIUDADES[0];
  let clima = `<div class="tenue">Clima no disponible</div>`;
  try {
    const d = await jsonGuardado(`https://api.open-meteo.com/v1/forecast?latitude=${ci[2]}&longitude=${ci[3]}&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=America%2FSantiago&forecast_days=1`, 15);
    const cu = d.current, da = d.daily;
    let [ico, txt] = CLIMA[cu.weather_code] || ["🌡️", ""];
    if (!cu.is_day && cu.weather_code <= 1) ico = "🌙";
    clima = `<div class="clima"><div class="ico">${ico}</div><div class="temp">${Math.round(cu.temperature_2m)}°</div>
      <div class="desc">${esc(txt)}</div>
      <div class="mm"><span>↑ ${Math.round(da.temperature_2m_max[0])}°</span> <span>↓ ${Math.round(da.temperature_2m_min[0])}°</span></div>
      <div class="ll">Lluvia ${da.precipitation_probability_max[0] ?? 0}%<br>sensación ${Math.round(cu.apparent_temperature)}°</div></div>`;
    resumenCorto.reloj = `${esc(ci[1])} ${Math.round(cu.temperature_2m)}° ${ico}`;
  } catch {}
  return pantalla("t-reloj", `<span class="fecha-reloj" data-reloj="fecha"></span>`, esc(ci[1]),
    `<div class="hora-grande" data-reloj="hora"></div>${clima}`);
}

// ---------- Cripto (CoinGecko) ----------
const MONEDA = { bitcoin: ["BTC", "Bitcoin", "₿", "#f7931a"], ethereum: ["ETH", "Ethereum", "Ξ", "#627eea"] };
function grafico(v, sube) {
  if (!v || v.length < 2) return "";
  const min = Math.min(...v), max = Math.max(...v), r = max - min || 1;
  const pts = v.map((y, i) => [(i / (v.length - 1) * 100), (38 - (y - min) / r * 34 - 2)]);
  const linea = pts.map(p => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ");
  const col = sube ? "var(--sube)" : "var(--baja)", id = "g" + Math.random().toString(36).slice(2, 8);
  const [ux, uy] = pts[pts.length - 1];
  return `<svg class="grafico" viewBox="0 0 100 40" preserveAspectRatio="none">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".55"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>
    <polygon points="0,40 ${linea} 100,40" fill="url(#${id})"/>
    <polyline points="${linea}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke"/>
    <circle cx="${ux}" cy="${uy}" r="1.6" fill="${col}"/></svg>`;
}
async function seccionCripto() {
  const ids = cfg.monedas.split(",").filter(Boolean);
  const div = cfg.divisa, otra = div === "usd" ? "clp" : "usd";
  // CoinGecko gratis permite pocas consultas por IP (responde 429): se guarda 3 min en el equipo
  const d = await jsonGuardado(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids.join(","))}&vs_currencies=usd,clp&include_24hr_change=true`, 3);
  const series = await Promise.all(ids.map(id =>
    jsonGuardado(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=${div}&days=1`, 30, g => g.prices.map(p => p[1]))
      .catch(() => null)));
  const sig = x => x === "clp" ? "$" : "US$";
  const fmt = (x, n) => x === "clp" ? "$" + nf0.format(n) : "$" + Number(n).toLocaleString("es-CL", { maximumFractionDigits: n >= 1000 ? 0 : 2 });
  const out = [], corto = [];
  ids.forEach((id, i) => {
    const m = d[id];
    const [sigla, nombre, simbolo, color] = MONEDA[id] || [id.slice(0, 4).toUpperCase(), mayus(id), "◎", "#8b949e"];
    if (!m) { out.push(pantalla("t-btc", esc(nombre), "", `<p class="tenue">No encontrada en CoinGecko.</p>`)); return; }
    const precio = m[div], cambio = m[div + "_24h_change"] ?? 0, sube = cambio >= 0;
    const v = series[i], dif = precio - precio / (1 + cambio / 100);
    const titulo = `<span class="moneda" style="background:${color}">${simbolo}</span><span><b>${esc(nombre)}</b><br><small>${esc(sigla)} · ${div.toUpperCase()}</small></span>`;
    out.push(pantalla("t-btc", titulo, "24 horas", `
      <div class="precio ${fmt(div, precio).length > 10 ? "l2" : fmt(div, precio).length > 8 ? "l1" : ""}">${fmt(div, precio)}</div>
      <div class="cambio"><span class="${sube ? "sube" : "baja"}">${sube ? "▲" : "▼"} ${nf(Math.abs(cambio))} %</span>
        <span class="${sube ? "sube" : "baja"} tenue2">${sube ? "+" : "−"}${fmt(div, Math.abs(dif))}</span>
        <span class="otra">${fmt(otra, m[otra])} ${otra.toUpperCase()}</span></div>
      ${grafico(v, sube)}
      ${v ? `<div class="minmax"><span>mín ${fmt(div, Math.min(...v))}</span><span>máx ${fmt(div, Math.max(...v))}</span></div>` : ""}`));
    corto.push(`${sigla} ${sig(div)}${nf0.format(precio)} ${sube ? "▲" : "▼"}${nf(Math.abs(cambio), 1)}%`);
  });
  resumenCorto.cripto = corto.join(" · ");
  return out.join("");
}

// ---------- Indicadores de Chile (mindicador.cl) ----------
async function seccionIndicadores() {
  const d = await jsonGuardado("https://mindicador.cl/api", 30);
  const nombres = Object.fromEntries(INDICADORES);
  const fmtF = new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", day: "numeric", month: "short" });
  let html = "", corto = [];
  for (const k of cfg.indicadoresLista) {
    const m = d[k]; if (!m || typeof m.valor !== "number") continue;
    const pct = m.unidad_medida === "Porcentaje";
    const valor = pct ? nf(m.valor, 1) + " %" : "$" + nf(m.valor);
    let cambio = "";
    if (k === "dolar" || k === "euro") {
      try {
        const serie = (await jsonGuardado("https://mindicador.cl/api/" + k, 60, x => ({ serie: (x.serie || []).slice(0, 2) }))).serie;
        if (serie?.length > 1) { const c = (serie[0].valor - serie[1].valor) / serie[1].valor * 100;
          cambio = `<span class="${c >= 0 ? "sube" : "baja"}">${c >= 0 ? "▲" : "▼"} ${nf(Math.abs(c))} %</span>`; }
      } catch {}
    }
    html += `<div class="ind"><div><b>${esc(nombres[k] || m.nombre)}</b><br><span class="tenue">${esc(fmtF.format(new Date(m.fecha)))}</span></div><div class="v">${esc(valor)}</div><div>${cambio}</div></div>`;
    corto.push(`${k === "dolar" ? "US$" : (nombres[k] || k)} ${valor.replace(/,\d+$/, "")}`);
  }
  resumenCorto.indicadores = corto.join(" · ");
  return pantalla("t-ind", "🇨🇱 Indicadores", "mindicador.cl", html || `<p class="tenue">Ningún indicador elegido.</p>`);
}

// ---------- UFC (ESPN), traducciones del cubo ----------
const PESO = { flyweight: "Peso mosca", bantamweight: "Peso gallo", featherweight: "Peso pluma", lightweight: "Peso ligero",
  welterweight: "Peso wélter", middleweight: "Peso medio", "light heavyweight": "Peso semipesado", heavyweight: "Peso pesado",
  strawweight: "Peso paja", catchweight: "Peso pactado" };
function pesoEs(s) {
  s = (s || "").trim(); let low = s.toLowerCase();
  const fem = /^(women'?s|w)\s+/.test(low); low = low.replace(/^(women'?s|w)\s+/, "");
  const es = PESO[low] || s; return es + (fem && es !== s ? " fem." : "");
}
function tipoUFC(n) {
  n = (n || "").toLowerCase();
  if (/^ufc \d+/.test(n)) return "PPV";
  if (n.includes("fight night") || n.includes("ufc on ")) return "FIGHT NIGHT";
  if (n.includes("road to ufc")) return "ROAD TO UFC";
  if (n.includes("contender") || n.includes("dwcs")) return "DWCS";
  if (/ultimate fighter|\btuf\b/.test(n)) return "TUF";
  return "UFC";
}
const SEGMENTO = { main: "Estelar", prelims: "Preliminares", prelims1: "Preliminares", prelims2: "Prelim. tempranas", earlyprelims: "Prelim. tempranas" };
const METODO = [["decision - unanimous", "Decisión unánime"], ["decision - split", "Decisión dividida"], ["decision - majority", "Decisión mayoritaria"],
  ["decision", "Decisión"], ["ko/tko", "KO/TKO"], ["tko", "TKO"], ["ko", "KO"], ["submission", "Sumisión"], ["draw", "Empate"],
  ["no contest", "Sin resultado"], ["dq", "Descalificación"], ["disqualification", "Descalificación"]];
const metodoEs = s => { const l = (s || "").toLowerCase(); for (const [k, v] of METODO) if (l.includes(k)) return v; return s || ""; };
const aCm = s => { let m = /^\s*(\d+)'\s*(\d+(?:\.\d+)?)?/.exec(s || ""); if (m) return Math.round((+m[1] * 12 + +(m[2] || 0)) * 2.54) + " cm";
  m = /^\s*(\d+(?:\.\d+)?)\s*"/.exec(s || ""); return m ? Math.round(+m[1] * 2.54) + " cm" : (s || ""); };
const foto = id => id ? `https://a.espncdn.com/i/headshots/mma/players/full/${encodeURIComponent(id)}.png` : "";
function cuota(a) { // americana -> [americana, decimal, %]
  const x = parseFloat(String(a).replace("+", "")); if (!x) return null;
  const dec = 1 + (x > 0 ? x / 100 : 100 / -x), pr = x < 0 ? -x / (-x + 100) : 100 / (x + 100);
  return [(x > 0 ? "+" : "−") + Math.abs(x), nf(dec), Math.round(pr * 100) + " %"];
}
const ml = cp => ((cp.bets || {}).odds || []).find(o => o.type === "moneyline" || /money/i.test(o.displayName || ""))?.values?.[0]?.odds;
const statCarrera = (cp, n) => (cp.stats || []).find(s => s.name === n)?.value;
const apellido = a => (a?.lastName || (a?.displayName || "?").split(" ").pop()).toUpperCase();

const largo = t => (t || "").length > 12 ? "l2" : (t || "").length > 8 ? "l1" : "";
function peleador(a, record, ganador) {
  return `<div class="lado ${ganador ? "gana" : ""}"><div class="aro">${img(a?.headshot?.href || foto(a?.id), "cara")}${img(a?.flag?.href, "bandera")}</div>
    <div class="nom ${largo(apellido(a))}">${esc(apellido(a))}</div><div class="rec">${esc(record || "")}</div></div>`;
}

async function eventosUFC() {
  const hoy = fechaChile(new Date(), -2), fin = fechaChile(new Date(), 150);
  return jsonGuardado(`https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard?dates=${hoy}-${fin}&limit=100`, 60, d =>
    (d.events || []).map(e => ({ id: e.id, name: e.name, date: e.date, state: e.status?.type?.state,
      venue: e.competitions?.at(-1)?.venue || {},
      fights: [...(e.competitions || [])].reverse().filter(c => (c.competitors || []).length === 2).map(c => ({
        date: c.date, wc: pesoEs(c.type?.abbreviation),
        a: { ...c.competitors[0].athlete, id: c.competitors[0].id, rec: c.competitors[0].records?.[0]?.summary || "" },
        b: { ...c.competitors[1].athlete, id: c.competitors[1].id, rec: c.competitors[1].records?.[0]?.summary || "" } })) })));
}

async function seccionUFC() {
  const evs = (await eventosUFC()).sort((x, y) => x.date.localeCompare(y.date));
  const ahora = Date.now();
  const prox = evs.filter(e => e.state !== "post" && new Date(e.date).getTime() > ahora - 10 * 3600000);
  if (!prox.length) return pantalla("t-ufc", pastilla("UFC", "ufc"), "", `<p class="tenue">Sin eventos anunciados.</p>`);
  // ¿Hay un evento en curso? -> pantallas de UFC en vivo (fightcenter de ESPN)
  for (const e of prox.slice(0, 2)) {
    const t = new Date(e.date).getTime();
    if (e.state === "in" || (ahora > t - 3600000 && ahora < t + 9 * 3600000)) {
      try { const v = await seccionUFCVivo(e); if (v) return v; } catch {}
    }
  }
  const e = prox[0], f = e.fights[0];
  const tipo = tipoUFC(e.name), lugar = [e.venue.fullName, e.venue.address?.city].filter(Boolean).join(" · ");
  const enCurso = e.state === "in" ? " · en curso" : "";
  resumenCorto.ufc = `UFC ${esHoy(e.date) ? "hoy " + fmtHora.format(new Date(e.date)) : fmtDia.format(new Date(e.date))}: ${apellido(f?.a)} vs ${apellido(f?.b)}`;
  const hero = pantalla("t-ufc", pastilla("UFC", "ufc"), tipo, `
    <div class="vs">${peleador(f.a, f.a.rec)}<div class="centro"><div class="grande">VS</div><div class="tenue">${esc(f.wc)}</div></div>${peleador(f.b, f.b.rec)}</div>
    <div class="pie"><b>${esc(e.name.replace(/^UFC Fight Night:/, "Fight Night:"))}</b>
      <div class="amarillo">${esc(enDias(e.date))} · ${esc(fmtHora.format(new Date(e.date)))}${enCurso}</div>
      <div class="tenue">${esc(lugar)}</div></div>`);
  const cartelera = pantalla("t-ufc", pastilla("UFC", "ufc"), "Cartelera", `
    <div class="sub">${esc(e.name)} · ${esc(mayus(fmtDia.format(new Date(e.date))))}</div>
    <div class="lista">${e.fights.slice(0, 7).map(x => `<div class="li"><span><b>${esc(x.a.displayName)}</b> <span class="tenue">vs</span> <b>${esc(x.b.displayName)}</b></span><span class="tenue">${esc(x.wc)}</span></div>`).join("")}</div>`);
  const calendario = pantalla("t-ufc", pastilla("UFC", "ufc"), "Calendario", `<div class="lista">${prox.slice(0, 6).map(x =>
    `<div class="li"><span><b>${esc(x.name.replace(/^UFC Fight Night:/, "Fight Night:"))}</b></span><span class="tenue">${esc(mayus(fmtDia.format(new Date(x.date))))}</span></div>`).join("")}</div>`);
  return hero + cartelera + calendario;
}

let ufcEnVivo = false;
async function seccionUFCVivo(e) {
  const fc = await json(`https://site.web.api.espn.com/apis/common/v3/sports/mma/ufc/fightcenter/${encodeURIComponent(e.id)}`);
  const peleas = [];
  for (const [k, card] of Object.entries(fc.cards || {})) for (const c of card.competitions || []) {
    const cs = [...(c.competitors || [])].sort((x, y) => (x.order ?? 9) - (y.order ?? 9)); if (cs.length !== 2) continue;
    const st = c.status || {}, n = c.matchNumber || 99, nota = (c.note || "").toLowerCase();
    peleas.push({ id: c.id, n, seg: SEGMENTO[k] || card.displayName || "", wc: pesoEs(c.type?.text || (c.note || "").split(" - ")[0]),
      rounds: (n === 1 || nota.includes("title")) ? 5 : 3, state: st.type?.state || "pre", period: +st.period || 0,
      clock: st.displayClock || "", detail: st.type?.detail || st.type?.shortDetail || "",
      metodo: metodoEs(st.result?.displayName || st.result?.name || st.result?.description || ""), a: cs[0], b: cs[1] });
  }
  peleas.sort((x, y) => y.n - x.n); // matchNumber alto = primera de la noche; 1 = estelar
  if (!peleas.length) return null;
  const empezo = peleas.some(p => p.state !== "pre"), primera = Math.min(...peleas.map(p => +new Date(fc.event?.date || e.date)));
  if (!empezo && Date.now() < primera - 5 * 60000) return null;
  const terminadas = peleas.filter(p => p.state === "post");
  if (terminadas.length === peleas.length && Date.now() - new Date(e.date).getTime() > 8 * 3600000) return null;
  ufcEnVivo = true;
  const cur = peleas.find(p => p.state === "in") || peleas.find(p => p.state === "pre") || terminadas.at(-1);
  const ult = terminadas.at(-1);
  const A = cur.a.athlete || {}, B = cur.b.athlete || {};
  const etq = `${esc(cur.seg)} · ${peleas.indexOf(cur) + 1}/${peleas.length}`;
  // Centro: presentación, round y reloj, o la hora
  let centro;
  if (cur.state === "in" && cur.period === 0) centro = `<div class="amarillo b">PRESENTACIÓN</div><div class="tenue">${cur.rounds} rounds</div>`;
  else if (cur.state === "in") centro = `<div class="grande">R${cur.period}</div><div class="amarillo b">${esc(cur.clock === "-" ? "entre rounds" : cur.clock)}</div><div class="tenue">de ${cur.rounds} rounds</div>`;
  else if (cur.state === "post") centro = `<div class="grande">FIN</div><div class="amarillo b">${esc(cur.metodo)}</div>`;
  else centro = `<div class="grande">VS</div><div class="tenue">${esc(cuando(cur.a.date || fc.event?.date || e.date))}</div>`;
  // Favorito según las cuotas (DraftKings vía ESPN)
  const ca = cuota(ml(cur.a)), cb = cuota(ml(cur.b));
  let fav = "";
  if (ca && cb) { const [q, quien] = parseFloat(ca[1].replace(",", ".")) <= parseFloat(cb[1].replace(",", ".")) ? [ca, A] : [cb, B];
    fav = `Favorito: ${esc(apellido(quien).toLowerCase().replace(/^./, c => c.toUpperCase()))} &nbsp;${q[0]} · ${q[1]} · ${q[2]}`; }
  const ultimo = ult && ult !== cur ? `<div class="caja"><b>Último: ganó ${esc((ult.a.winner ? ult.a : ult.b).athlete?.shortName)} a ${esc((ult.a.winner ? ult.b : ult.a).athlete?.shortName)}</b><br><span class="tenue">${esc(ult.metodo)}${ult.period ? " · R" + ult.period : ""}${ult.clock && ult.clock !== "-" ? " " + esc(ult.clock) : ""}</span></div>` : "";
  resumenCorto.ufc = `UFC EN VIVO: ${apellido(A)} vs ${apellido(B)}${cur.state === "in" && cur.period ? ` R${cur.period} ${cur.clock}` : ""}`;
  let html = pantalla("t-ufc vivo-ufc", EN_VIVO, etq, `
    <div class="vs">${peleador(A, cur.a.displayRecord, cur.a.winner)}<div class="centro">${centro}</div>${peleador(B, cur.b.displayRecord, cur.b.winner)}</div>
    <div class="pie"><b>${esc(cur.wc)}</b>${fav ? `<div class="tenue">${fav}</div>` : ""}</div>${ultimo}`, 'data-vivo="1"');
  // Golpes en vivo (estadísticas de la pelea, API core de ESPN)
  if (cur.state === "in" && cur.period >= 1) {
    try {
      const st = await Promise.all([cur.a, cur.b].map(x => json(`https://sports.core.api.espn.com/v2/sports/mma/leagues/ufc/events/${encodeURIComponent(e.id)}/competitions/${encodeURIComponent(cur.id)}/competitors/${encodeURIComponent(x.athlete?.id || x.id)}/statistics`)));
      const g = st.map(j => { const s = {}; for (const cat of j.splits?.categories || []) for (const x of cat.stats || []) s[x.name] = x.name === "timeInControl" ? x.displayValue : x.value;
        const n = k => Math.round(+s[k] || 0), z = zz => ["Distance", "Clinch", "Ground"].reduce((t, p) => t + n(`sig${p}${zz}StrikesLanded`), 0);
        return { sig: `${n("sigStrikesLanded")}/${n("sigStrikesAttempted")}`, tot: `${n("totalStrikesLanded")}/${n("totalStrikesAttempted")}`,
          cab: z("Head"), cue: z("Body"), pie: z("Leg"), kd: n("knockDowns"), td: `${n("takedownsLanded")}/${n("takedownsAttempted")}`, ctrl: s.timeInControl || "0:00" }; });
      const filas = [["Significativos", "sig"], ["Totales", "tot"], ["Cabeza", "cab"], ["Cuerpo", "cue"], ["Piernas", "pie"], ["Derribos", "kd"], ["Takedowns", "td"], ["Control", "ctrl"]];
      html += pantalla("t-ufc", EN_VIVO, `Golpes · R${cur.period}`, tablaComp(apellido(A), apellido(B), filas.map(([n, k]) => [g[0][k], n, g[1][k]]), A, B), 'data-vivo="1"');
    } catch {}
  }
  // Comparación (carrera)
  const pct = v => v == null ? "–" : nf(v, 0) + " %", dec = v => v == null ? "–" : nf(v);
  html += pantalla("t-ufc", EN_VIVO, "Comparación", tablaComp(apellido(A), apellido(B), [
    [cur.a.displayRecord, "Récord", cur.b.displayRecord], [A.age, "Edad", B.age], [aCm(A.displayHeight), "Altura", aCm(B.displayHeight)],
    [aCm(A.displayReach), "Alcance", aCm(B.displayReach)], [dec(statCarrera(cur.a, "strikeLPM")), "Golpes/min", dec(statCarrera(cur.b, "strikeLPM"))],
    [pct(statCarrera(cur.a, "strikeAccuracy")), "Precisión", pct(statCarrera(cur.b, "strikeAccuracy"))],
    [dec(statCarrera(cur.a, "takedownAvg")), "Derribos/15m", dec(statCarrera(cur.b, "takedownAvg"))],
    [dec(statCarrera(cur.a, "submissionAvg")), "Sumisiones/15m", dec(statCarrera(cur.b, "submissionAvg"))]], A, B), 'data-vivo="1"');
  if (terminadas.length) html += pantalla("t-ufc", EN_VIVO, "Resultados de la noche", `<div class="lista">${[...terminadas].reverse().slice(0, 7).map(p => {
    const g = p.a.winner ? p.a : p.b.winner ? p.b : null, pe = g === p.a ? p.b : p.a;
    return g ? `<div class="li"><span><b class="verde">${esc(g.athlete?.lastName || g.athlete?.displayName)}</b> <span class="tenue">venció a ${esc(pe.athlete?.lastName || pe.athlete?.displayName)}</span></span><span class="amarillo">${esc(p.metodo)}${p.period ? " R" + p.period : ""}</span></div>`
      : `<div class="li"><span>${esc(p.a.athlete?.lastName)} vs ${esc(p.b.athlete?.lastName)}</span><span class="amarillo">${esc(p.metodo || "Sin decisión")}</span></div>`;
  }).join("")}</div>`, 'data-vivo="1"');
  const pend = peleas.filter(p => p.state !== "post");
  if (pend.length) html += pantalla("t-ufc", EN_VIVO, "Próximas peleas", `<div class="lista">${pend.slice(0, 7).map(p =>
    `<div class="li"><span class="${p.state === "in" ? "rojo" : ""}"><b>${esc(p.a.athlete?.lastName)} vs ${esc(p.b.athlete?.lastName)}</b></span><span class="${p.state === "in" ? "rojo" : "tenue"}">${p.state === "in" ? "EN VIVO" : esc(p.wc)}</span></div>`).join("")}</div>`, 'data-vivo="1"');
  return html;
}
function tablaComp(na, nb, filas, A, B) {
  return `<table class="comp"><tr><th>${img(A?.flag?.href, "bandera-p")} ${esc(na)}</th><th></th><th>${esc(nb)} ${img(B?.flag?.href, "bandera-p")}</th></tr>
    ${filas.map(([a, n, b]) => `<tr><td>${esc(a ?? "–")}</td><td class="tenue">${esc(n)}</td><td>${esc(b ?? "–")}</td></tr>`).join("")}</table>`;
}

// ---------- Fútbol: partidos de ESPN ----------
const nombreEquipo = t => (EQUIPOS.find(e => e[0] === String(t?.id))?.[1]) || t?.shortDisplayName || t?.displayName || "?";
const logoEquipo = t => t?.logos?.[0]?.href || t?.logo || "";
const goles = c => { let s = c?.score; if (s && typeof s === "object") s = s.displayValue ?? s.value; return s === undefined || s === null || s === "" ? null : parseInt(s, 10); };
function partido(e, liga) {
  const c = e.competitions?.[0] || {}, cs = c.competitors || [];
  const h = cs.find(x => x.homeAway === "home") || cs[0] || {}, a = cs.find(x => x.homeAway === "away") || cs[1] || {};
  const st = (c.status || e.status || {}).type || {};
  const lado = x => ({ id: String(x.team?.id || ""), nombre: nombreEquipo(x.team), logo: logoEquipo(x.team), goles: goles(x), gana: !!x.winner });
  return { id: e.id, date: e.date, liga, state: st.state || "pre", detalle: st.shortDetail || "", completado: !!st.completed,
    suspendido: /postponed|canceled|cancelled/i.test(st.name || ""),
    local: lado(h), visita: lado(a), estadio: c.venue?.fullName || "", ciudad: c.venue?.address?.city || "" };
}
function estadoPartido(p) {
  if (p.suspendido) return "Suspendido";
  if (p.state === "in") return p.detalle || "en vivo";
  if (p.state === "post") return "Final";
  return cuando(p.date);
}
function heroPartido(tema, titulo, p, nota = "") {
  const vivo = p.state === "in", fin = p.state === "post";
  const centro = (vivo || fin)
    ? `<div class="marcador">${p.local.goles ?? 0}<span>-</span>${p.visita.goles ?? 0}</div><div class="${vivo ? "rojo b" : "tenue"}">${esc(vivo ? p.detalle : "Final")}</div>`
    : `<div class="grande">${esc(fmtHora.format(new Date(p.date)))}</div><div class="tenue">${esc(fmtDia.format(new Date(p.date)))}</div><div class="amarillo b">${esc(enDias(p.date))}</div>`;
  const esc_ = x => `<div class="lado ${x.gana ? "gana" : ""}"><div class="escudo">${img(x.logo)}</div><div class="nom2 ${largo(x.nombre)}">${esc(x.nombre)}</div></div>`;
  return pantalla(tema, titulo, vivo ? EN_VIVO : esc(nota || (fin ? "resultado" : "próximo partido")), `
    <div class="vs">${esc_(p.local)}<div class="centro">${centro}</div>${esc_(p.visita)}</div>
    <div class="pie"><div>${esc(p.estadio)}</div><div class="tenue">${esc(p.ciudad)}</div></div>`, vivo ? 'data-vivo="1"' : "");
}
function filaPartido(p, mios = []) {
  const res = p.state !== "pre";
  const n = x => `<div class="${x.gana ? "gana" : ""} ${mios.includes(x.id) ? "mio" : ""}">${img(x.logo, "mini")}${esc(x.nombre)}</div>`;
  return `<div class="fila"><div class="equipos">${n(p.local)}${n(p.visita)}</div>
    <div class="marc">${res ? `<div>${p.local.goles ?? ""}</div><div>${p.visita.goles ?? ""}</div>` : ""}</div>
    <div class="estado ${p.state === "in" ? "rojo" : ""}">${esc(p.state === "in" ? p.detalle : p.state === "post" ? (esHoy(p.date) ? "Final" : fmtDia.format(new Date(p.date))) : estadoPartido(p))}</div></div>`;
}

async function seccionFutbolCL() {
  if (!cfg.equipos.length) return pantalla("t-fut", "⚽ Fútbol chileno", "", `<p class="tenue">Elige tus equipos en ⚙.</p>`);
  const ligas = Object.fromEntries(LIGAS_CL);
  // Calendario de cada equipo en cada torneo (guardado 3 h, solo lo necesario)
  const pedidos = [];
  for (const t of cfg.equipos) for (const [lg] of LIGAS_CL) for (const fx of [true, false])
    pedidos.push(jsonGuardado(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg}/teams/${encodeURIComponent(t)}/schedule${fx ? "?fixture=true" : ""}`, 180,
      d => (d.events || []).map(ev => partido(ev, lg))).catch(() => []));
  const todos = {}; (await Promise.all(pedidos)).flat().forEach(p => { if (p.date) todos[p.id] = p; });
  // Marcador en vivo para los partidos de hoy
  const hoyLigas = [...new Set(Object.values(todos).filter(p => esHoy(p.date) && p.state !== "post").map(p => p.liga))];
  for (const lg of hoyLigas) {
    try { const d = await json(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg}/scoreboard`);
      for (const ev of d.events || []) if (todos[ev.id]) todos[ev.id] = partido(ev, lg); } catch {}
  }
  const ahora = Date.now(), lista = Object.values(todos);
  const prox = lista.filter(p => p.state !== "post" && new Date(p.date).getTime() > ahora - 3 * 3600000).sort((a, b) => a.date.localeCompare(b.date));
  const ult = lista.filter(p => p.state === "post" && ahora - new Date(p.date).getTime() < 30 * 86400000).sort((a, b) => b.date.localeCompare(a.date));
  let html = "";
  const vivo = prox.find(p => p.state === "in");
  if (vivo) html += heroPartido("t-fut", `⚽ ${esc(ligas[vivo.liga])}`, vivo);
  else if (prox.length) html += heroPartido("t-fut", `⚽ ${esc(ligas[prox[0].liga])}`, prox[0]);
  else if (ult.length) html += heroPartido("t-fut", `⚽ ${esc(ligas[ult[0].liga])}`, ult[0], "último resultado");
  if (ult.length) html += pantalla("t-fut", "⚽ Mis equipos", "últimos resultados", ult.slice(0, 6).map(p => filaPartido(p, cfg.equipos)).join(""));
  if (prox.length > 1) html += pantalla("t-fut", "⚽ Mis equipos", "próximos", prox.slice(0, 6).map(p => filaPartido(p, cfg.equipos)).join(""));
  try {
    const tabla = await jsonGuardado("https://site.api.espn.com/apis/v2/sports/soccer/chi.1/standings", 180, d =>
      (((d.children || [d])[0].standings || {}).entries || []).map(en => { const s = Object.fromEntries((en.stats || []).map(x => [x.name, x.value]));
        return { id: String(en.team?.id), nombre: nombreEquipo(en.team), logo: logoEquipo(en.team), pos: +s.rank || 0, pts: +s.points || 0, pj: +s.gamesPlayed || 0, dg: +s.pointDifferential || 0 }; })
        .sort((a, b) => (a.pos || 99) - (b.pos || 99)));
    if (tabla.length) html += pantalla("t-fut", "⚽ Primera División", "tabla", `<table class="tabla"><tr><th>#</th><th></th><th>PJ</th><th>DG</th><th>Pts</th></tr>${tabla.map(r =>
      `<tr class="${cfg.equipos.includes(r.id) ? "mio" : ""}"><td>${r.pos}</td><td>${img(r.logo, "mini")}${esc(r.nombre)}</td><td>${r.pj}</td><td>${r.dg > 0 ? "+" : ""}${r.dg}</td><td><b>${r.pts}</b></td></tr>`).join("")}</table>`);
  } catch {}
  const p0 = vivo || prox[0];
  resumenCorto.futbolcl = p0 ? (p0.state === "in" ? `⚽ ${p0.local.nombre} ${p0.local.goles}-${p0.visita.goles} ${p0.visita.nombre}` : `⚽ ${p0.local.nombre} vs ${p0.visita.nombre} ${enDias(p0.date)} ${fmtHora.format(new Date(p0.date))}`) : "";
  return html || pantalla("t-fut", "⚽ Fútbol chileno", "", `<p class="tenue">Sin partidos de tus equipos por ahora.</p>`);
}

async function seccionChampions() {
  // ESPN no acepta rangos de fechas en esta liga (responde 400), pero sí el año completo
  const URL_UCL = "https://site.api.espn.com/apis/site/v2/sports/soccer/uefa.champions/scoreboard";
  const anio = +fechaChile().slice(0, 4);
  const porAnio = await Promise.all([anio, anio + 1].map(a => jsonGuardado(`${URL_UCL}?dates=${a}&limit=300`, 30,
    x => ({ evs: (x.events || []).map(ev => partido(ev, "uefa.champions")), fase: x.leagues?.[0]?.season?.type?.name || "" })).catch(() => ({ evs: [] }))));
  const porId = {}; porAnio.forEach(x => x.evs.forEach(p => porId[p.id] = p));
  if (!Object.keys(porId).length) throw new Error("ESPN no respondió");
  // Día con partidos: marcador al momento, sin caché
  if (Object.values(porId).some(p => esHoy(p.date))) {
    try { (await json(URL_UCL)).events?.forEach(ev => { porId[ev.id] = partido(ev, "uefa.champions"); }); } catch {}
  }
  const FASES = { "league phase": "Fase de liga", "knockout round playoffs": "Playoffs", "round of 16": "Octavos de final",
    "quarterfinals": "Cuartos de final", "semifinals": "Semifinales", "final": "Final" };
  const faseEn = (porAnio[0].fase || porAnio[1].fase || "").toLowerCase().replace(/-/g, "");
  const d = { evs: Object.values(porId), fase: FASES[faseEn] || "" };
  const ahora = Date.now(), t = "<span class='estrellas'>★★★</span> CHAMPIONS LEAGUE";
  const vivos = d.evs.filter(p => p.state === "in");
  const prox = d.evs.filter(p => p.state === "pre" && new Date(p.date).getTime() > ahora - 3 * 3600000).sort((a, b) => a.date.localeCompare(b.date));
  const ult = d.evs.filter(p => p.state === "post" && ahora - new Date(p.date).getTime() < 21 * 86400000).sort((a, b) => b.date.localeCompare(a.date));
  let html = "";
  if (vivos.length) { html += heroPartido("t-ucl", t, vivos[0]); if (vivos.length > 1) html += pantalla("t-ucl", t, "en vivo", vivos.map(p => filaPartido(p)).join(""), 'data-vivo="1"'); }
  else if (prox.length) html += heroPartido("t-ucl", t, prox[0], d.fase);
  if (prox.length > 1) html += pantalla("t-ucl", t, "próximos", prox.slice(vivos.length ? 0 : 1, 8).map(p => filaPartido(p)).join(""));
  if (ult.length) html += pantalla("t-ucl", t, "resultados", ult.slice(0, 8).map(p => filaPartido(p)).join(""));
  const p0 = vivos[0] || prox[0];
  resumenCorto.champions = p0 ? (p0.state === "in" ? `UCL ${p0.local.nombre} ${p0.local.goles}-${p0.visita.goles} ${p0.visita.nombre}` : esHoy(p0.date) ? `UCL hoy ${prox.filter(p => esHoy(p.date)).length} partidos` : "") : "";
  return html || pantalla("t-ucl", t, "", `<p class="tenue">Sin partidos en los próximos 60 días (receso).</p>`);
}

async function seccionFutbol() {
  const nombres = Object.fromEntries(LIGAS);
  const res = await Promise.allSettled(cfg.ligas.map(l => json(`https://site.api.espn.com/apis/site/v2/sports/soccer/${encodeURIComponent(l)}/scoreboard?dates=${fechaChile()}`)));
  if (res.length && res.every(r => r.status === "rejected")) throw new Error("ESPN no respondió");
  let html = "", total = 0, vivos = [];
  res.forEach((r, i) => {
    if (r.status !== "fulfilled") return;
    const ps = (r.value.events || []).map(ev => partido(ev, cfg.ligas[i])); if (!ps.length) return;
    total += ps.length; vivos.push(...ps.filter(p => p.state === "in"));
    html += `<h3>${esc(nombres[cfg.ligas[i]] || cfg.ligas[i])}</h3>` + ps.map(p => filaPartido(p)).join("");
  });
  resumenCorto.futbol = vivos.length ? "⚽ " + vivos.slice(0, 2).map(p => `${p.local.nombre} ${p.local.goles}-${p.visita.goles} ${p.visita.nombre}`).join(" | ") : (total ? `⚽ ${total} partidos hoy` : "");
  return pantalla("t-fut", "⚽ Fútbol de hoy", `${total} partidos`, html || `<p class="tenue">Sin partidos hoy en las ligas elegidas.</p>`, vivos.length ? 'data-vivo="1"' : "");
}

async function seccionNBA() {
  const d = await json(`https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates=${fechaChile()}`);
  const ps = (d.events || []).map(ev => partido(ev, "nba"));
  const vivos = ps.filter(p => p.state === "in");
  resumenCorto.nba = vivos.length ? "NBA " + vivos.slice(0, 2).map(p => `${p.visita.nombre} ${p.visita.goles}-${p.local.goles} ${p.local.nombre}`).join(" | ") : (ps.length ? `NBA ${ps.length} partidos hoy` : "");
  // En la NBA se muestra visita arriba y local abajo
  const filas = ps.map(p => filaPartido({ ...p, local: p.visita, visita: p.local })).join("");
  return pantalla("t-nba", "🏀 NBA", `${ps.length} partidos hoy`, filas || `<p class="tenue">Sin partidos hoy.</p>`, vivos.length ? 'data-vivo="1"' : "");
}

// ---------- Box (Boxerbook) ----------
async function seccionBox() {
  const importante = b => !cfg.boxSoloTitulos || b.title_text || (b.scheduled_rounds || b.round || 0) >= 10;
  const [prox, res] = await Promise.allSettled([
    jsonGuardado("https://boxerbook.com/v1/schedule?when=30d", 120),
    jsonGuardado("https://boxerbook.com/v1/results?days=3", 120),
  ]);
  let html = "", corto = "";
  if (prox.status === "fulfilled") {
    const filas = [];
    for (const ev of prox.value.events || []) for (const b of ev.bouts || []) if (importante(b)) filas.push({ ev, b });
    filas.sort((x, y) => String(x.ev.starts_at || x.ev.date).localeCompare(String(y.ev.starts_at || y.ev.date)));
    const hoy = filas.filter(f => String(f.b.date).replace(/-/g, "") === fechaChile());
    if (hoy.length) corto = "🥊 Hoy: " + hoy.slice(0, 2).map(f => `${f.b.a.name} vs ${f.b.b.name}`).join(" | ");
    else if (filas.length) corto = `🥊 ${String(filas[0].b.date).slice(8, 10)}/${String(filas[0].b.date).slice(5, 7)}: ${filas[0].b.a.name} vs ${filas[0].b.b.name}`;
    if (filas.length) html += pantalla("t-box", "🥊 Box", "próximas peleas", `<div class="lista">${filas.slice(0, 7).map(({ ev, b }) => {
      const tv = [...new Set((ev.broadcasts || []).map(x => x.platform).filter(Boolean))].join(", ");
      return `<div class="li2">${b.title_text ? `<div class="titulo">${esc(b.title_text)}</div>` : ""}<b>${esc(b.a.name)}</b> <span class="tenue">vs</span> <b>${esc(b.b.name)}</b>
        <div class="tenue">${esc(String(b.date).slice(8, 10) + "/" + String(b.date).slice(5, 7))}${ev.city ? " · " + esc(ev.city) : ""}${tv ? " · " + esc(tv) : ""}</div></div>`;
    }).join("")}</div>`);
  }
  if (res.status === "fulfilled") {
    const vistos = new Set();
    const bouts = (res.value.bouts || []).filter(importante).filter(b => {
      const k = b.date + "|" + [b.a.name, b.b.name].sort().join("|"); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, 7);
    if (bouts.length) html += pantalla("t-box", "🥊 Box", "resultados", `<div class="lista">${bouts.map(b => {
      const g = b.winner === "a" ? b.a : b.winner === "b" ? b.b : null, p = g === b.a ? b.b : b.a;
      return `<div class="li2">${b.title_text ? `<div class="titulo">${esc(b.title_text)}</div>` : ""}${g ? `<b class="verde">${esc(g.name)}</b> <span class="tenue">venció a ${esc(p.name)}</span>` : `${esc(b.a.name)} vs ${esc(b.b.name)}`}
        <div class="amarillo">${esc(b.method || "Sin decisión")}${b.round ? " R" + esc(b.round) : ""} <span class="tenue">· ${esc(b.date)}</span></div></div>`;
    }).join("")}</div>`);
  }
  if (prox.status === "rejected" && res.status === "rejected") throw new Error("Boxerbook no respondió (límite diario o caída)");
  resumenCorto.box = corto;
  return html || pantalla("t-box", "🥊 Box", "", `<p class="tenue">Sin peleas en los próximos 30 días con este filtro.</p>`);
}

// ---------- Ciclo de actualización ----------
const resumenCorto = {};
const FUNCIONES = { reloj: seccionReloj, cripto: seccionCripto, indicadores: seccionIndicadores, ufc: seccionUFC,
  futbolcl: seccionFutbolCL, champions: seccionChampions, futbol: seccionFutbol, box: seccionBox, nba: seccionNBA };
let temporizador = null, actualizando = false;
async function actualizar() {
  if (actualizando) return; actualizando = true;
  clearTimeout(temporizador);
  try {
    ufcEnVivo = false;
    const activas = SECCIONES.map(s => s[0]).filter(k => cfg[k]);
    const res = await Promise.allSettled(activas.map(k => FUNCIONES[k]()));
    const cont = document.getElementById("contenido");
    const htmls = res.map((r, i) => r.status === "fulfilled" ? r.value
      : pantalla("t-gris", esc(SECCIONES.find(s => s[0] === activas[i])[1]), "", `<p class="tenue">No se pudo cargar: ${esc(r.reason?.message || r.reason)}</p>`));
    // Durante un evento UFC, sus pantallas van primero (como el cubo, que "toma el control")
    if (ufcEnVivo) { const i = activas.indexOf("ufc"); if (i > 0) htmls.unshift(htmls.splice(i, 1)[0]); }
    cont.innerHTML = htmls.join("") || `<p class="tenue">No hay nada elegido. Toca ⚙ para elegir qué mostrar.</p>`;
    tic();
    document.getElementById("actualizado").textContent = "Actualizado " + fmtHora.format(new Date());
    const hayVivo = !!cont.querySelector("[data-vivo]");
    temporizador = setTimeout(actualizar, (ufcEnVivo ? 20 : hayVivo ? 60 : 300) * 1000);
    window.resumenCorto = activas.map(k => resumenCorto[k]).filter(Boolean).join("\n");
    mostrarPantalla(0);
  } finally { actualizando = false; }
}
let indice = 0, rotador = null;
function mostrarPantalla(paso) {
  const ts = [...document.querySelectorAll("#contenido section.pant")];
  if (!ts.length) return;
  indice = ((paso === 0 ? Math.min(indice, ts.length - 1) : indice + paso) + ts.length) % ts.length;
  ts.forEach((t, i) => t.classList.toggle("activa", i === indice));
  document.getElementById("puntos").innerHTML = ts.map((_, i) => i === indice ? "<b>●</b>" : "●").join("");
  clearTimeout(rotador);
  // Las pantallas en vivo se quedan el doble de tiempo
  const seg = Math.max(3, +cfg.segundos || 12) * (ts[indice].dataset.vivo ? 2 : 1);
  rotador = setTimeout(() => mostrarPantalla(1), seg * 1000);
}
// Toque: mitad izquierda = anterior, mitad derecha = siguiente (como el cubo)
document.getElementById("contenido").addEventListener("click", ev => {
  if (!enPantalla()) return;
  mostrarPantalla(ev.clientX < window.innerWidth / 3 ? -1 : 1);
});
document.addEventListener("click", () => { if (enPantalla() && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); mantenerEncendida(); }, true);
// Fotos o escudos que no cargan: se ocultan (sin código en el HTML, la CSP no lo permite)
document.addEventListener("error", ev => { if (ev.target.tagName === "IMG") ev.target.style.visibility = "hidden"; }, true);
function tic() {
  const d = new Date();
  document.getElementById("reloj").textContent = fmtHora.format(d);
  document.querySelectorAll('[data-reloj="hora"]').forEach(x => x.textContent = fmtHora.format(d));
  document.querySelectorAll('[data-reloj="fecha"]').forEach(x => x.textContent = fmtFechaLarga.format(d));
}
setInterval(tic, 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) actualizar(); });

// ---------- Ajustes ----------
const casillas = (lista, attr, elegidos) => lista.map(([k, n]) =>
  `<label><input type="checkbox" data-${attr}="${esc(k)}" ${elegidos(k) ? "checked" : ""}> ${esc(n)}</label>`).join("");
function pintarAjustes() {
  document.getElementById("secciones").innerHTML = casillas(SECCIONES, "sec", k => cfg[k]);
  document.getElementById("equipos").innerHTML = casillas(EQUIPOS, "eq", k => cfg.equipos.includes(k));
  document.getElementById("ligas").innerHTML = casillas(LIGAS, "liga", k => cfg.ligas.includes(k));
  document.getElementById("indicadores").innerHTML = casillas(INDICADORES, "ind", k => cfg.indicadoresLista.includes(k));
  document.getElementById("ciudad").innerHTML = CIUDADES.map(c => `<option value="${esc(c[0])}" ${c[0] === cfg.ciudad ? "selected" : ""}>${esc(c[1])}</option>`).join("");
  document.getElementById("monedas").value = cfg.monedas;
  document.getElementById("divisa").value = cfg.divisa;
  document.getElementById("boxSoloTitulos").checked = !!cfg.boxSoloTitulos;
  document.getElementById("segundos").value = cfg.segundos;
}
function leerAjustes() {
  const n = { ...cfg };
  document.querySelectorAll("[data-sec]").forEach(i => n[i.dataset.sec] = i.checked);
  const marcados = a => [...document.querySelectorAll(`[data-${a}]:checked`)].map(i => i.dataset[a]);
  n.equipos = marcados("eq"); n.ligas = marcados("liga"); n.indicadoresLista = marcados("ind");
  n.ciudad = document.getElementById("ciudad").value;
  n.monedas = document.getElementById("monedas").value || "bitcoin,ethereum";
  n.divisa = document.getElementById("divisa").value;
  n.boxSoloTitulos = document.getElementById("boxSoloTitulos").checked;
  n.segundos = parseInt(document.getElementById("segundos").value, 10) || 12;
  return n;
}
const abrirAjustes = () => { pintarAjustes(); document.getElementById("ajustes").classList.add("abierto"); };
document.getElementById("btnAjustes").onclick = abrirAjustes;
document.getElementById("btnFlotante").onclick = ev => { ev.stopPropagation(); abrirAjustes(); };
document.getElementById("btnCerrar").onclick = () => document.getElementById("ajustes").classList.remove("abierto");
document.getElementById("btnGuardar").onclick = () => {
  cfg = { ...PREDETERMINADO, ...limpiarConfig(leerAjustes()) }; localStorage.setItem("dep-config", JSON.stringify(cfg));
  // Quita ?cfg= del link para que mande lo guardado en este equipo
  const u = new URL(location.href); u.searchParams.delete("cfg"); history.replaceState(null, "", u);
  document.getElementById("ajustes").classList.remove("abierto"); actualizar();
};
document.getElementById("btnCopiar").onclick = async () => {
  const u = new URL(location.href); u.search = "";
  u.searchParams.set("cfg", btoa(unescape(encodeURIComponent(JSON.stringify(limpiarConfig(leerAjustes()))))));
  try { await navigator.clipboard.writeText(u.href); document.getElementById("avisoCopia").textContent = "Link copiado."; }
  catch { document.getElementById("avisoCopia").textContent = u.href; }
};

// ---------- Modo pantalla: una pantalla a la vez, siempre encendida ----------
let bloqueo = null;
async function mantenerEncendida() {
  if (!enPantalla() || !("wakeLock" in navigator)) return;
  try { bloqueo = await navigator.wakeLock.request("screen"); } catch {}
}
document.getElementById("btnPantalla").onclick = async () => {
  document.body.classList.toggle("pantalla");
  if (enPantalla()) { try { await document.documentElement.requestFullscreen(); } catch {} mantenerEncendida(); mostrarPantalla(0); }
  else { try { await document.exitFullscreen(); } catch {} bloqueo?.release(); }
};
document.addEventListener("visibilitychange", () => { if (!document.hidden) mantenerEncendida(); });
document.getElementById("btnSalirPantalla").onclick = () => {
  document.getElementById("ajustes").classList.remove("abierto");
  if (enPantalla()) document.getElementById("btnPantalla").click();
};
actualizar(); mantenerEncendida();
