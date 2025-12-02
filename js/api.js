// js/api.js

// AJUSTA esta URL a donde esté tu backend local
// Ejemplo: Flask corriendo en tu PC en el puerto 5000
const API_BASE_URL = "http://54.160.141.197:5000";

async function getPublicIP() {
  try {
    const resp = await fetch("https://api.ipify.org?format=json");
    if (!resp.ok) throw new Error("No se pudo obtener la IP pública");
    const data = await resp.json();
    return data.ip;
  } catch (err) {
    console.error(err);
    return "";
  }
}

async function insertStatus(nombre, ipCliente, movimiento) {
  const url = `${API_BASE_URL}/api/status`;
  const body = {
    nombre_cliente: nombre,
    ip_cliente: ipCliente,
    status_texto: movimiento,
  };

  const resp = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Error al insertar status: ${resp.status} - ${text}`);
  }

  return resp.json();
}

// GET /api/status/ultimo → devolvemos solo el objeto data
async function getLastStatus() {
  const url = `${API_BASE_URL}/api/status/ultimo`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Error al obtener último status: ${resp.status}`);
  const json = await resp.json(); // { ok: true, data: {...} } o similar
  return json.data || null;
}

// GET /api/status/ultimos5 → devolvemos solo el arreglo data
async function getLastFiveStatus() {
  const url = `${API_BASE_URL}/api/status/ultimos5`;
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Error al obtener últimos 5: ${resp.status}`);
  const json = await resp.json(); // { ok: true, total, data: [...] }
  return json.data || [];
}

