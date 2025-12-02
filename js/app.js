// js/app.js

let lastStatusId = null;

document.addEventListener("DOMContentLoaded", () => {
  const txtNombre = document.getElementById("txtNombre");
  const txtIpCliente = document.getElementById("txtIpCliente");
  const btnRefrescarEstado = document.getElementById("btnRefrescarEstado");
  const lblUltimoMovimiento = document.getElementById("lblUltimoMovimiento");

  const tblUltimos = document.getElementById("tblUltimos");
  const tblUltimosBody = tblUltimos ? tblUltimos.querySelector("tbody") : null;

  const alertContainer = document.getElementById("alertContainer");

  // Nombre por defecto
  if (txtNombre && !txtNombre.value.trim()) {
    txtNombre.value = "Martin";
  }

  // Intentar obtener IP pública
  if (txtIpCliente) {
    getPublicIP()
      .then((ip) => {
        if (ip) txtIpCliente.value = ip;
      })
      .catch(() => {
        showToast("No se pudo detectar la IP pública automáticamente.", "warning");
      });
  }

  // Botones del control remoto (todos los que tengan data-move)
  document.querySelectorAll("[data-move]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const move = btn.dataset.move;
      await onMovimientoClick(move);
      await cargarUltimoEstado();
      await cargarUltimosCinco();
    });
  });

  // Botón "Refrescar estado"
  if (btnRefrescarEstado) {
    btnRefrescarEstado.addEventListener("click", async () => {
      await cargarUltimoEstado();
      await cargarUltimosCinco();
    });
  }

  // Cargas iniciales
  cargarUltimoEstado().catch(() => {});
  cargarUltimosCinco().catch(() => {});

  // Polling periódico: solo para último estado (para detectar alertas nuevas)
  setInterval(() => {
    cargarUltimoEstado().catch(() => {});
  }, 3000);

  // ---------- FUNCIONES ----------

  async function onMovimientoClick(move) {
    const nombre = txtNombre ? txtNombre.value.trim() : "";
    const ip = txtIpCliente ? txtIpCliente.value.trim() : "";

    if (!nombre) {
      showToast("Por favor ingresa tu nombre.", "warning");
      return;
    }
    if (!ip) {
      showToast("Captura la IP del cliente o espera la detección.", "warning");
      return;
    }

    try {
      setButtonsDisabled(true);
      showToast(`Enviando movimiento: ${move}...`, "info");

      await insertStatus(nombre, ip, move);

      showToast(`Movimiento "${move}" enviado correctamente.`, "success");
    } catch (err) {
      console.error(err);
      showToast(`Error al enviar movimiento: ${err.message}`, "danger");
    } finally {
      setButtonsDisabled(false);
    }
  }

  async function cargarUltimoEstado() {
    if (!lblUltimoMovimiento) return;

    try {
      const data = await getLastStatus();
      if (!data) {
        lblUltimoMovimiento.textContent = "(Sin comandos registrados)";
        return;
      }

      const movimiento = data.status_texto || "(sin texto)";
      const fh = data.fecha_hora || "";
      const { fecha, hora } = splitFechaHora(fh);

      lblUltimoMovimiento.textContent = `${movimiento}${
        fecha || hora ? " – " : ""
      }${fecha}${fecha && hora ? " " : ""}${hora}`;

      const id = data.id_estado || data.id || null;
      if (id && id !== lastStatusId) {
        lastStatusId = id;

        const movLower = movimiento.toLowerCase();
        if (movLower.startsWith("alerta")) {
          showToast(movimiento, "danger");
        }
      }
    } catch (err) {
      console.error(err);
      showToast("No se pudo obtener el último movimiento.", "warning");
    }
  }

  async function cargarUltimosCinco() {
    if (!tblUltimosBody) return;

    try {
      const registros = await getLastFiveStatus();
      tblUltimosBody.innerHTML = "";

      registros.forEach((reg, idx) => {
        const fh = reg.fecha_hora || "";
        const { fecha, hora } = splitFechaHora(fh);

        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td>${idx + 1}</td>
          <td>${reg.nombre_cliente || ""}</td>
          <td>${reg.ip_cliente || ""}</td>
          <td>${reg.status_texto || ""}</td>
          <td>${fecha}</td>
          <td>${hora}</td>
        `;
        tblUltimosBody.appendChild(tr);
      });
    } catch (err) {
      console.error(err);
      showToast("No se pudieron obtener los últimos 5 comandos.", "warning");
    }
  }

  function setButtonsDisabled(disabled) {
    document
      .querySelectorAll("[data-move]")
      .forEach((b) => (b.disabled = disabled));
  }

  // 🔧 Formateo de fecha/hora: acepta "2025-11-27T20:51:37.000Z" o "2025-11-27 20:51:37"
  function splitFechaHora(fechaStr) {
    if (!fechaStr) return { fecha: "", hora: "" };

    try {
      let normalizada = fechaStr;
      if (normalizada.indexOf("T") === -1 && normalizada.indexOf(" ") !== -1) {
        normalizada = normalizada.replace(" ", "T");
      }

      const d = new Date(normalizada);
      if (isNaN(d.getTime())) {
        return { fecha: fechaStr, hora: "" };
      }

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");

      const hours = String(d.getHours()).padStart(2, "0");
      const minutes = String(d.getMinutes()).padStart(2, "0");

      return {
        fecha: `${year}-${month}-${day}`,
        hora: `${hours}:${minutes}`,
      };
    } catch (e) {
      console.error("Error formateando fecha_hora:", e, fechaStr);
      return { fecha: fechaStr, hora: "" };
    }
  }

  // Notificación flotante tipo toast (2 s)
  function showToast(msg, type = "info") {
    if (!alertContainer) return;

    const div = document.createElement("div");
    let bgClass = "bg-primary";

    if (type === "success") bgClass = "bg-success";
    else if (type === "warning") bgClass = "bg-warning text-dark";
    else if (type === "danger") bgClass = "bg-danger";
    else if (type === "info") bgClass = "bg-info text-dark";

    div.className = `toast-pill ${bgClass}`;
    div.textContent = msg;

    alertContainer.appendChild(div);

    requestAnimationFrame(() => {
      div.classList.add("show");
    });

    setTimeout(() => {
      div.classList.remove("show");
      setTimeout(() => {
        div.remove();
      }, 200);
    }, 2000);
  }
});
