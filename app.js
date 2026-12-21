"use strict";
const ZONA = "America/Santiago";
const SECCIONES = [
  ["cripto", "Bitcoin y Ethereum (cripto)"],
  ["indicadores", "UF, dólar y otros (Chile)"],
  ["box", "Box"],
  ["ufc", "UFC"],
  ["nba", "NBA"],
  ["futbol", "Fútbol"],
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
const INDICADORES = [["uf", "UF"], ["dolar", "Dólar observado"], ["euro", "Euro"], ["utm", "UTM"], ["ipc", "IPC (mensual)"]];
const PREDETERMINADO = {
  cripto: true, indicadores: true, indicadoresLista: ["uf", "dolar"], box: true, ufc: true, nba: true, futbol: true,
  ligas: ["uefa.champions", "eng.1", "esp.1", "ita.1", "ger.1", "fra.1", "chi.1", "arg.1", "bra.1", "conmebol.libertadores"],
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
  if (typeof x.monedas === "string" && /^[a-z0-9-]+(,[a-z0-9-]+)*$/.test(x.monedas.replace(/\s/g, "").toLowerCase()) && x.monedas.length <= 200)
    c.monedas = x.monedas.replace(/\s/g, "").toLowerCase();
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
const fmtHora = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, hour: "2-digit", minute: "2-digit" });
const fmtDia = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, weekday: "short", day: "numeric", month: "short" });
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
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
async function json(url, ms = 15000) {
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); return await r.json(); }
  finally { clearTimeout(t); }
}
// Caché en el equipo: para Boxerbook (100 consultas al día compartidas por todos los sitios sin clave)
async function jsonGuardado(url, minutos) {
  const k = "dep-cache:" + url;
  try { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c && Date.now() - c.t < minutos * 60000) return c.d; } catch {}
  try { const d = await json(url); localStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); return d; }
  catch (e) { const c = JSON.parse(localStorage.getItem(k) || "null"); if (c) return c.d; throw e; }
}

// ---------- ESPN: partidos de NBA y fútbol ----------
function estadoESPN(comp) {
  const t = comp.status.type;
  if (t.state === "in") return { vivo: true, txt: comp.status.type.shortDetail || comp.status.displayClock };
  if (t.state === "post") return { vivo: false, fin: true, txt: t.shortDetail === "FT" ? "Final" : (t.description === "Final" ? "Final" : t.shortDetail) };
  if (/postponed|canceled|cancelled/i.test(t.name)) return { vivo: false, txt: "Suspendido" };
  return { vivo: false, txt: cuando(comp.date) };
}
function filaPartido(ev) {
  const c = ev.competitions[0];
  const local = c.competitors.find(x => x.homeAway === "home"), visita = c.competitors.find(x => x.homeAway === "away");
  const st = estadoESPN(c);
  const mostrarScore = st.vivo || st.fin;
  const lado = (x) => `<div class="${x.winner ? "gana" : ""}">${x.team.logo ? `<img src="${esc(x.team.logo)}" alt="" loading="lazy">` : ""}${esc(x.team.shortDisplayName || x.team.displayName)}</div>`;
  return `<div class="fila"><div class="equipos">${lado(visita)}${lado(local)}</div>
    <div class="marcador">${mostrarScore ? `<div>${esc(visita.score)}</div><div>${esc(local.score)}</div>` : ""}</div>
    <div class="estado ${st.vivo ? "vivo" : ""}">${esc(st.txt)}</div></div>`;
}
async function scoreboard(ruta) {
  return json(`https://site.api.espn.com/apis/site/v2/sports/${ruta.split("/").map(encodeURIComponent).join("/")}/scoreboard?dates=${fechaChile()}`);
}

// ---------- Secciones ----------
const resumenCorto = {}; // texto breve por sección (para el título y la pantalla de bloqueo)

async function seccionCripto() {
  const ids = cfg.monedas.split(",").map(s => s.trim().toLowerCase()).filter(Boolean).join(",");
  // CoinGecko gratis permite pocas consultas por minuto y por IP (responde 429): se guarda 3 min en el equipo
  const d = await jsonGuardado(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=${encodeURIComponent(cfg.divisa)}&include_24hr_change=true`, 3);
  const nf = new Intl.NumberFormat("es-CL", { maximumFractionDigits: cfg.divisa === "clp" ? 0 : 2 });
  const nombres = { bitcoin: "BTC", ethereum: "ETH" };
  const graficos = await Promise.all(ids.split(",").map(id =>
    jsonGuardado(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=${encodeURIComponent(cfg.divisa)}&days=1`, 30)
      .then(g => g.prices.map(p => p[1])).catch(() => null)));
  let html = "", corto = [];
  for (const [n, id] of ids.split(",").entries()) {
    const m = d[id]; if (!m) { html += `<div class="cripto"><span>${esc(id)}</span><span class="tenue">no encontrada</span></div>`; continue; }
    const precio = m[cfg.divisa], cambio = m[cfg.divisa + "_24h_change"] ?? 0;
    const sig = cfg.divisa === "clp" ? "$" : "US$";
    html += `<div class="cripto"><span>${esc(nombres[id] || id)}</span><b>${sig}${nf.format(precio)}</b>
      ${grafico(graficos[n], cambio >= 0)}
      <span class="${cambio >= 0 ? "sube" : "baja"}">${cambio >= 0 ? "▲" : "▼"} ${Math.abs(cambio).toLocaleString("es-CL",{minimumFractionDigits:2,maximumFractionDigits:2})}%</span></div>`;
    corto.push(`${nombres[id] || id} ${sig}${nf.format(precio)} ${cambio >= 0 ? "▲" : "▼"}${Math.abs(cambio).toLocaleString("es-CL",{maximumFractionDigits:1})}%`);
  }
  resumenCorto.cripto = corto.join(" · ");
  return tarjeta("₿ Cripto", "cambio 24 h", html);
}

async function seccionIndicadores() {
  const d = await jsonGuardado("https://mindicador.cl/api", 30);
  const nombres = Object.fromEntries(INDICADORES);
  const fmtF = new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", day: "numeric", month: "short" });
  let html = "", corto = [];
  for (const k of cfg.indicadoresLista) {
    const m = d[k]; if (!m) continue;
    const pct = m.unidad_medida === "Porcentaje";
    const valor = pct ? m.valor.toLocaleString("es-CL") + "%" : "$" + m.valor.toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    let cambio = "";
    if (k === "dolar" || k === "euro") {
      try {
        const serie = (await jsonGuardado("https://mindicador.cl/api/" + k, 60)).serie;
        if (serie?.length > 1) { const c = (serie[0].valor - serie[1].valor) / serie[1].valor * 100;
          cambio = `<span class="${c >= 0 ? "sube" : "baja"}">${c >= 0 ? "▲" : "▼"} ${Math.abs(c).toLocaleString("es-CL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</span>`; }
      } catch {}
    }
    html += `<div class="cripto"><span>${esc(nombres[k] || m.nombre)}<br><span class="tenue">${esc(fmtF.format(new Date(m.fecha)))}</span></span><b>${esc(valor)}</b>${cambio || "<span></span>"}</div>`;
    corto.push(`${k === "dolar" ? "US$" : (nombres[k] || k)} ${valor.replace(/,\d+$/, "")}`);
  }
  resumenCorto.indicadores = corto.join(" · ");
  return tarjeta("🇨🇱 Indicadores", "mindicador.cl", html || `<p class="tenue">Ningún indicador elegido.</p>`);
}

function grafico(v, sube) {
  if (!v || v.length < 2) return "";
  const min = Math.min(...v), max = Math.max(...v), r = max - min || 1;
  const pts = v.map((y, i) => `${(i / (v.length - 1) * 100).toFixed(1)},${(30 - (y - min) / r * 28 - 1).toFixed(1)}`).join(" ");
  return `<svg class="grafico" viewBox="0 0 100 30" preserveAspectRatio="none"><polyline points="${pts}" fill="none"
    stroke="${sube ? "var(--sube)" : "var(--baja)"}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`;
}

async function seccionNBA() {
  const d = await scoreboard("basketball/nba");
  const evs = d.events || [];
  const vivos = evs.filter(e => e.competitions[0].status.type.state === "in");
  resumenCorto.nba = vivos.length
    ? "NBA " + vivos.slice(0, 2).map(e => { const c = e.competitions[0]; return c.competitors.map(x => `${x.team.abbreviation} ${x.score}`).reverse().join("-"); }).join(" | ")
    : (evs.length ? `NBA ${evs.length} partidos hoy` : "");
  return tarjeta("🏀 NBA", `${evs.length} partidos hoy`, evs.length ? evs.map(filaPartido).join("") : `<p class="tenue">Sin partidos hoy.</p>`);
}

async function seccionFutbol() {
  const nombres = Object.fromEntries(LIGAS);
  const res = await Promise.allSettled(cfg.ligas.map(l => scoreboard("soccer/" + l)));
  let html = "", total = 0, vivos = [];
  if (res.length && res.every(r => r.status === "rejected")) throw new Error(res[0].reason?.message || "ESPN no respondió");
  res.forEach((r, i) => {
    if (r.status !== "fulfilled") return;
    const evs = r.value.events || []; if (!evs.length) return;
    total += evs.length;
    vivos.push(...evs.filter(e => e.competitions[0].status.type.state === "in"));
    html += `<h3>${esc(nombres[cfg.ligas[i]] || cfg.ligas[i])}</h3>` + evs.map(filaPartido).join("");
  });
  resumenCorto.futbol = vivos.length
    ? "⚽ " + vivos.slice(0, 2).map(e => { const c = e.competitions[0]; const h = c.competitors.find(x => x.homeAway === "home"), a = c.competitors.find(x => x.homeAway === "away"); return `${h.team.abbreviation} ${h.score}-${a.score} ${a.team.abbreviation}`; }).join(" | ")
    : (total ? `⚽ ${total} partidos hoy` : "");
  return tarjeta("⚽ Fútbol", `${total} partidos hoy`, html || `<p class="tenue">Sin partidos hoy en las ligas elegidas.</p>`);
}

async function seccionUFC() {
  // Sin fecha, ESPN entrega el evento en curso o el próximo
  const d = await json("https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard");
  let html = "", corto = "";
  for (const ev of d.events || []) {
    const peleas = [...ev.competitions].reverse().slice(0, 6); // la estelar va al final; solo la cartelera principal
    const enCurso = ev.competitions.some(c => c.status.type.state === "in");
    html += `<h3>${esc(ev.name)} · ${esc(cuando(ev.date))}${enCurso ? ' <span class="vivo">en vivo</span>' : ""}</h3>`;
    html += peleas.map(c => {
      const [a, b] = c.competitors; const st = c.status.type;
      const nom = x => `<span class="${x.winner ? "gana" : ""}">${esc(x.athlete?.displayName)}</span> <span class="tenue">${esc(x.records?.[0]?.summary || "")}</span>`;
      const estado = st.state === "post" ? (c.competitors.some(x => x.winner) ? "Final" : esc(st.shortDetail)) : st.state === "in" ? '<span class="vivo">en vivo</span>' : esc(cuando(c.date));
      return `<div class="pelea"><div class="titulo">${esc(c.type?.abbreviation || "")}</div>${nom(a)} vs ${nom(b)} <span class="tenue" style="float:right">${estado}</span></div>`;
    }).join("");
    const estelar = ev.competitions[ev.competitions.length - 1];
    if (!corto) corto = `UFC ${esHoy(ev.date) ? "hoy " + fmtHora.format(new Date(ev.date)) : fmtDia.format(new Date(ev.date))}: ${estelar.competitors.map(x => x.athlete?.shortName || x.athlete?.displayName).join(" vs ")}`;
  }
  resumenCorto.ufc = corto;
  return tarjeta("🥋 UFC", "", html || `<p class="tenue">Sin eventos anunciados.</p>`);
}

async function seccionBox() {
  const importante = b => !cfg.boxSoloTitulos || b.title_text || (b.scheduled_rounds || b.round || 0) >= 10;
  const [prox, res] = await Promise.allSettled([
    jsonGuardado("https://boxerbook.com/v1/schedule?when=30d", 120),
    jsonGuardado("https://boxerbook.com/v1/results?days=3", 120),
  ]);
  let html = "", corto = "";
  if (res.status === "fulfilled") {
    const vistos = new Set();
    const bouts = (res.value.bouts || []).filter(importante).filter(b => {
      const k = b.date + "|" + [b.a.name, b.b.name].sort().join("|");
      if (vistos.has(k)) return false; vistos.add(k); return true;
    }).slice(0, 8);
    if (bouts.length) {
      html += `<h3>Resultados recientes</h3>` + bouts.map(b => {
        const g = b.winner === "a" ? b.a : b.winner === "b" ? b.b : null;
        const r = g ? `Gana <b>${esc(g.name)}</b> (${esc(b.method || "")}${b.round ? " R" + b.round : ""})` : esc(b.method || "Sin decisión");
        return `<div class="pelea">${b.title_text ? `<div class="titulo">${esc(b.title_text)}</div>` : ""}${esc(b.a.name)} vs ${esc(b.b.name)}<br><span class="tenue">${esc(b.date)} · </span>${r}</div>`;
      }).join("");
    }
  }
  if (prox.status === "fulfilled") {
    const filas = [];
    for (const ev of prox.value.events || []) for (const b of ev.bouts || []) if (importante(b)) filas.push({ ev, b });
    filas.sort((x, y) => (x.ev.starts_at || x.ev.date).localeCompare(y.ev.starts_at || y.ev.date));
    const hoy = filas.filter(f => f.b.date.replace(/-/g, "") === fechaChile());
    if (hoy.length) corto = "🥊 Hoy: " + hoy.slice(0, 2).map(f => `${f.b.a.name} vs ${f.b.b.name}`).join(" | ");
    else if (filas.length) corto = `🥊 ${filas[0].b.date.slice(8, 10)}/${filas[0].b.date.slice(5, 7)}: ${filas[0].b.a.name} vs ${filas[0].b.b.name}`;
    if (filas.length) {
      html += `<h3>Próximas peleas</h3>` + filas.slice(0, 10).map(({ ev, b }) => {
        const tv = [...new Set((ev.broadcasts || []).map(x => x.platform).filter(Boolean))].join(", ");
        return `<div class="pelea">${b.title_text ? `<div class="titulo">${esc(b.title_text)}</div>` : ""}${esc(b.a.name)} vs ${esc(b.b.name)}
          <br><span class="tenue">${esc(b.date.slice(8, 10) + "/" + b.date.slice(5, 7))}${ev.city ? " · " + esc(ev.city) : ""}${ev.country ? " (" + esc(ev.country) + ")" : ""}${tv ? " · " + esc(tv) : ""}</span></div>`;
      }).join("");
    }
  }
  if (prox.status === "rejected" && res.status === "rejected") throw new Error("Boxerbook no respondió (límite diario o caída)");
  resumenCorto.box = corto;
  return tarjeta("🥊 Box", cfg.boxSoloTitulos ? "títulos y 10+ asaltos" : "todas", html || `<p class="tenue">Sin peleas en los próximos 30 días con este filtro.</p>`);
}

function tarjeta(titulo, sub, cuerpo) {
  return `<section class="tarjeta"><h2>${titulo}<small>${esc(sub)}</small></h2>${cuerpo}</section>`;
}

// ---------- Ciclo de actualización ----------
const FUNCIONES = { cripto: seccionCripto, indicadores: seccionIndicadores, box: seccionBox, ufc: seccionUFC, nba: seccionNBA, futbol: seccionFutbol };
let temporizador = null;
async function actualizar() {
  clearTimeout(temporizador);
  const activas = SECCIONES.map(s => s[0]).filter(k => cfg[k]);
  const res = await Promise.allSettled(activas.map(k => FUNCIONES[k]()));
  const cont = document.getElementById("contenido");
  cont.innerHTML = res.map((r, i) => r.status === "fulfilled" ? r.value
    : tarjeta(SECCIONES.find(s => s[0] === activas[i])[1], "", `<p class="tenue">No se pudo cargar: ${esc(r.reason?.message || r.reason)}</p>`)).join("")
    || `<p class="tenue">No hay nada elegido. Toca ⚙ para elegir qué mostrar.</p>`;
  document.getElementById("actualizado").textContent = "Actualizado " + fmtHora.format(new Date());
  const hayVivo = !!cont.querySelector(".vivo");
  temporizador = setTimeout(actualizar, (hayVivo ? 60 : 300) * 1000);
  window.resumenCorto = activas.map(k => resumenCorto[k]).filter(Boolean).join("\n");
  mostrarTarjeta(0);
}
let indice = 0, rotador = null;
function mostrarTarjeta(paso) {
  const ts = [...document.querySelectorAll("#contenido section.tarjeta")];
  if (!ts.length) return;
  indice = ((paso === 0 ? Math.min(indice, ts.length - 1) : indice + paso) + ts.length) % ts.length;
  ts.forEach((t, i) => t.classList.toggle("activa", i === indice));
  document.getElementById("puntos").innerHTML = ts.map((_, i) => i === indice ? "<b>●</b>" : "●").join("");
  clearTimeout(rotador);
  rotador = setTimeout(() => mostrarTarjeta(1), Math.max(3, +cfg.segundos || 12) * 1000);
}
document.getElementById("contenido").addEventListener("click", () => { if (enPantalla()) mostrarTarjeta(1); });
// En modo pantalla, el primer toque pone el navegador a pantalla completa (el navegador exige un toque)
document.addEventListener("click", () => { if (enPantalla() && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); mantenerEncendida(); }, true);
document.getElementById("grande").addEventListener("click", () => { document.getElementById("btnAjustes").click(); });
const fmtFecha = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });
const fmtReloj = new Intl.DateTimeFormat("es-CL", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false });
function tic() {
  const d = new Date();
  document.getElementById("reloj").textContent = fmtHora.format(d);
  document.getElementById("horaGrande").textContent = fmtReloj.format(d);
  document.getElementById("fechaGrande").textContent = fmtFecha.format(d);
}
tic(); setInterval(tic, 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) actualizar(); });

// ---------- Ajustes ----------
function pintarAjustes() {
  document.getElementById("secciones").innerHTML = SECCIONES.map(([k, n]) =>
    `<label><input type="checkbox" data-sec="${k}" ${cfg[k] ? "checked" : ""}> ${esc(n)}</label>`).join("");
  document.getElementById("ligas").innerHTML = LIGAS.map(([k, n]) =>
    `<label><input type="checkbox" data-liga="${k}" ${cfg.ligas.includes(k) ? "checked" : ""}> ${esc(n)}</label>`).join("");
  document.getElementById("indicadores").innerHTML = INDICADORES.map(([k, n]) =>
    `<label><input type="checkbox" data-ind="${k}" ${cfg.indicadoresLista.includes(k) ? "checked" : ""}> ${esc(n)}</label>`).join("");
  document.getElementById("monedas").value = cfg.monedas;
  document.getElementById("divisa").value = cfg.divisa;
  document.getElementById("boxSoloTitulos").checked = !!cfg.boxSoloTitulos;
  document.getElementById("segundos").value = cfg.segundos;
}
function leerAjustes() {
  const n = { ...cfg };
  document.querySelectorAll("[data-sec]").forEach(i => n[i.dataset.sec] = i.checked);
  n.ligas = [...document.querySelectorAll("[data-liga]:checked")].map(i => i.dataset.liga);
  n.indicadoresLista = [...document.querySelectorAll("[data-ind]:checked")].map(i => i.dataset.ind);
  n.monedas = document.getElementById("monedas").value || "bitcoin,ethereum";
  n.divisa = document.getElementById("divisa").value;
  n.boxSoloTitulos = document.getElementById("boxSoloTitulos").checked;
  n.segundos = Math.max(3, parseInt(document.getElementById("segundos").value, 10) || 12);
  return n;
}
document.getElementById("btnAjustes").onclick = () => { pintarAjustes(); document.getElementById("ajustes").classList.add("abierto"); };
document.getElementById("btnCerrar").onclick = () => document.getElementById("ajustes").classList.remove("abierto");
document.getElementById("btnGuardar").onclick = () => {
  cfg = { ...PREDETERMINADO, ...limpiarConfig(leerAjustes()) }; localStorage.setItem("dep-config", JSON.stringify(cfg));
  // Quita ?cfg= del link para que mande lo guardado en este equipo
  const u = new URL(location.href); u.searchParams.delete("cfg"); history.replaceState(null, "", u);
  document.getElementById("ajustes").classList.remove("abierto"); actualizar();
};
document.getElementById("btnCopiar").onclick = async () => {
  const u = new URL(location.href); u.search = "";
  u.searchParams.set("cfg", btoa(unescape(encodeURIComponent(JSON.stringify(leerAjustes())))));
  try { await navigator.clipboard.writeText(u.href); document.getElementById("avisoCopia").textContent = "Link copiado."; }
  catch { document.getElementById("avisoCopia").textContent = u.href; }
};

// ---------- Modo pantalla: letra grande y pantalla siempre encendida ----------
let bloqueo = null;
async function mantenerEncendida() {
  if (!enPantalla() || !("wakeLock" in navigator)) return;
  try { bloqueo = await navigator.wakeLock.request("screen"); } catch {}
}
document.getElementById("btnPantalla").onclick = async () => {
  document.body.classList.toggle("pantalla");
  if (enPantalla()) { try { await document.documentElement.requestFullscreen(); } catch {} mantenerEncendida(); }
  else { try { await document.exitFullscreen(); } catch {} bloqueo?.release(); }
};
document.addEventListener("visibilitychange", () => { if (!document.hidden) mantenerEncendida(); });

document.getElementById("btnSalirPantalla").onclick = () => {
  document.getElementById("ajustes").classList.remove("abierto");
  if (enPantalla()) document.getElementById("btnPantalla").click();
};
actualizar(); mantenerEncendida();
