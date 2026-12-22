(() => {
  const S = window.SITE || {};
  const mqReduzir = matchMedia("(prefers-reduced-motion: reduce)");
  const reduzir = mqReduzir.matches;
  document.documentElement.classList.toggle("estatico", reduzir);

  /* ── Hero: se reproduce solo y queda en el último fotograma ───────────── */
  const cine = document.querySelector(".cine");
  const video = cine && cine.querySelector(".cine-video");
  if (video) {
    const imagenFinal = () => { video.pause(); cine.classList.add("sin-video"); };
    const intentar = () => {
      const p = video.play();
      // Ahorro de energía o bloqueo del navegador: se muestra la imagen final.
      if (p) p.catch((e) => { if (e.name === "NotAllowedError") imagenFinal(); });
    };
    const ultimaFuente = video.querySelector("source:last-of-type");
    if (ultimaFuente) ultimaFuente.addEventListener("error", imagenFinal);
    video.addEventListener("error", imagenFinal);
    mqReduzir.addEventListener("change", () => { if (mqReduzir.matches) imagenFinal(); });
    if (reduzir) imagenFinal(); else intentar();
  }

  /* ── Topo, menu do celular, WhatsApp flutuante ────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const formEl = document.querySelector(".form");
  let formNaTela = false; // o botão flutuante some para não cobrir o "Enviar"
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const menu = document.querySelector(".menu");
  const menuBotao = document.querySelector(".menu-botao");
  if (menu && menuBotao) {
    const fechar = () => { menu.classList.remove("aberto"); menuBotao.setAttribute("aria-expanded", "false"); menuBotao.textContent = "Menú"; };
    menuBotao.addEventListener("click", () => {
      const abrir = !menu.classList.contains("aberto");
      menu.classList.toggle("aberto", abrir);
      menuBotao.setAttribute("aria-expanded", String(abrir));
      menuBotao.textContent = abrir ? "Cerrar" : "Menú";
      if (abrir) topo.classList.add("rolou");
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", fechar));
    addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  }

  /* ── Entrada discreta das seções (uma vez) ────────────────────────────── */
  const alvos = document.querySelectorAll("[data-revelar]");
  if (reduzir || !("IntersectionObserver" in window)) alvos.forEach((el) => el.classList.add("visto"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    alvos.forEach((el) => io.observe(el));
  }
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Enlaces de WhatsApp ──────────────────────────────────────────────── */
  const numero = String(S.whatsapp?.numero || "").replace(/\D/g, "");
  const enlace = (texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  const abrirAparte = (a, texto) => { a.href = enlace(texto); a.target = "_blank"; a.rel = "noopener"; };
  if (S.whatsapp) {
    document.querySelectorAll("[data-whats]").forEach((a) => abrirAparte(a, S.whatsapp.mensagem || ""));
    document.querySelectorAll("[data-consulta]").forEach((a) => abrirAparte(a, `Hola, Capilaris. ${S.consultas?.[a.dataset.consulta] || ""}`));
  }

  /* ── Contenido que se activa desde config.js ──────────────────────────── */
  const crear = (tag, clase, texto) => {
    const el = document.createElement(tag);
    if (clase) el.className = clase;
    if (texto) el.textContent = texto;
    return el;
  };
  const imagen = (src, alt) => {
    const img = crear("img");
    img.loading = "lazy"; img.alt = alt || ""; img.src = src;
    return img;
  };
  // Fotos reales de la clínica: solo aparecen las que tienen archivo.
  document.querySelectorAll("[data-foto]").forEach((figura) => {
    const foto = S.fotos?.[figura.dataset.foto];
    if (!foto?.src) return;
    figura.append(imagen(foto.src, foto.alt));
    figura.hidden = false;
  });
  // Datos verificados de la doctora.
  const datos = document.querySelector("#equipo-datos");
  if (datos && S.doctora) {
    for (const [rotulo, valor] of [["Formación", S.doctora.formacion], ["Experiencia", S.doctora.experiencia], ["En tu atención", S.doctora.participacion]]) {
      if (!valor) continue;
      datos.append(crear("dt", "", rotulo), crear("dd", "", valor));
      datos.hidden = false;
    }
  }
  // Casos y testimonios: solo se muestran los que tienen publicar: true.
  const resultados = document.querySelector("#resultados");
  if (resultados) {
    const casos = (S.casos || []).filter((c) => c.publicar === true);
    const resenas = (S.testimonios || []).filter((t) => t.publicar === true && t.texto && t.nombre);
    casos.forEach((c) => {
      const figura = crear("figure", "caso"), par = crear("div", "caso-par");
      for (const [rotulo, src] of [["Antes", c.antes], ["Después", c.despues]]) {
        if (!src) continue;
        const lado = crear("div");
        const img = imagen(src, `${rotulo}: ${c.alt || "cuero cabelludo del paciente"}`);
        if (c.ancho) { img.width = c.ancho; img.height = c.alto; }
        lado.append(img, crear("span", "", rotulo));
        par.append(lado);
      }
      figura.append(par);
      const linea = [c.tratamiento, c.evolucion].filter(Boolean).join(" · ");
      if (linea || c.descripcion) {
        const pie = crear("figcaption");
        if (linea) pie.append(crear("p", "", linea));
        if (c.descripcion) pie.append(crear("p", "", c.descripcion));
        figura.append(pie);
      }
      document.querySelector("#casos").append(figura);
    });
    const caja = document.querySelector("#testimonios");
    resenas.forEach((t) => {
      const figura = crear("figure", "depoimento");
      figura.append(crear("blockquote", "", t.texto), crear("figcaption", "", [t.nombre, t.detalle].filter(Boolean).join(" · ")));
      caja.append(figura);
    });
    caja.hidden = !resenas.length;
    resultados.querySelector(".casos-nota").hidden = !casos.length;
    resultados.hidden = !casos.length && !resenas.length;
  }

  /* ── Guía "¿Qué estás notando?" ───────────────────────────────────────── */
  const interes = document.querySelector("#f-interes");
  const radios = [...document.querySelectorAll("input[name=motivo]")];
  const mostrarMotivo = (valor, sincronizar) => {
    const m = S.motivos && S.motivos[valor];
    if (!m) return;
    document.querySelector("#motivo-titulo").textContent = m.titulo;
    document.querySelector("#motivo-texto").textContent = m.texto;
    const accion = document.querySelector("#motivo-accion");
    accion.textContent = m.accion;
    accion.href = enlace(m.mensaje);
    if (sincronizar && interes) {
      interes.value = valor;
      interes.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };
  // "click" también cubre las flechas del teclado y volver a tocar la opción ya elegida.
  radios.forEach((r) => r.addEventListener("click", () => mostrarMotivo(r.value, true)));
  const elegido = radios.find((r) => r.checked);
  if (elegido) mostrarMotivo(elegido.value, false); // el formulario arranca en "Todavía no sé qué necesito"

  /* ── Formulario → WhatsApp ────────────────────────────────────────────── */
  if (formEl) {
    const status = formEl.querySelector(".form-status");
    const nombre = formEl.elements.nome;
    const marcar = (ok) => {
      nombre.closest(".campo").classList.toggle("erro", !ok);
      nombre.setAttribute("aria-invalid", String(!ok));
    };
    nombre.addEventListener("input", () => { if (nombre.value.trim().length > 1) marcar(true); });
    formEl.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const ok = nombre.value.trim().length > 1;
      marcar(ok);
      if (!ok) {
        status.textContent = "Escribí tu nombre para continuar";
        status.className = "form-status campo--inteiro falha";
        nombre.focus();
        return;
      }
      const detalle = formEl.elements.mensagem.value.trim();
      const consulta = S.consultas?.[interes.value] || "Quiero agendar una evaluación gratuita.";
      const texto = `Hola, Capilaris. Soy ${nombre.value.trim()}. ${consulta}` + (detalle ? `\n\n${detalle}` : "");
      status.textContent = "Abrimos WhatsApp. Tocá enviar para confirmar tu consulta.";
      status.className = "form-status campo--inteiro ok";
      const url = enlace(texto);
      const ventana = window.open(url, "_blank");
      if (ventana) ventana.opener = null; else location.href = url;
    });
  }
})();
