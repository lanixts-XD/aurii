/* ==========================================================
   Aurii · Invitación al mundo de los videojuegos
   ========================================================== */
(() => {
  "use strict";

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------------- Sonidos suaves (Web Audio) ---------------- */
  let audioCtx = null;
  function beep(freq = 660, dur = 0.08, type = "square", vol = 0.05) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = type;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start();
      o.stop(audioCtx.currentTime + dur);
    } catch (_) { /* sin audio, no pasa nada */ }
  }
  const melody = (notes, gap = 110) =>
    notes.forEach((f, i) => setTimeout(() => beep(f, 0.12, "triangle", 0.06), i * gap));

  /* ---------------- XP y logros ---------------- */
  let xp = 0;
  const unlocked = new Set();
  const xpEl = $("#xp");

  function addXP(n) {
    const target = xp + n;
    const step = () => {
      xp = Math.min(target, xp + Math.ceil(n / 15));
      xpEl.textContent = xp;
      if (xp < target) requestAnimationFrame(step);
    };
    step();
  }

  function achievement(id, icon, title, gain = 50) {
    if (unlocked.has(id)) return;
    unlocked.add(id);
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `<span class="t-ico">${icon}</span><div><small>LOGRO DESBLOQUEADO · +${gain} XP</small>${title}</div>`;
    $("#toasts").appendChild(t);
    setTimeout(() => t.remove(), 4200);
    addXP(gain);
    melody([784, 988, 1319]);
  }

  /* ---------------- Lluvia de pétalos / corazones ---------------- */
  const petalsBox = $("#petals");
  function rain(count = 25, items = ["🌻", "❤️", "🌼", "💛", "✨"]) {
    for (let i = 0; i < count; i++) {
      const p = document.createElement("span");
      p.className = "petal";
      p.textContent = items[Math.floor(Math.random() * items.length)];
      p.style.left = Math.random() * 100 + "vw";
      p.style.fontSize = 14 + Math.random() * 22 + "px";
      p.style.animationDuration = 3 + Math.random() * 3 + "s";
      p.style.animationDelay = Math.random() * 1.5 + "s";
      petalsBox.appendChild(p);
      setTimeout(() => p.remove(), 8000);
    }
  }

  /* ---------------- Pantalla de inicio ---------------- */
  const startScreen = $("#start-screen");
  document.body.classList.add("locked");

  function startGame() {
    if (startScreen.classList.contains("hide")) return;
    melody([523, 659, 784, 1047], 120);
    startScreen.classList.add("hide");
    document.body.classList.remove("locked");
    setTimeout(() => {
      typeWriter();
      rain(30);
      achievement("start", "🎮", "Primer paso: presionaste START", 50);
    }, 600);
  }
  $("#start-btn").addEventListener("click", startGame);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !startScreen.classList.contains("hide")) startGame();
  });

  /* ---------------- Texto tipo máquina de escribir ---------------- */
  const typedText =
    "Hay un mundo lleno de colores, girasoles y aventuras que todavía no conoces… y me encantaría mostrártelo. ¿Lista para tu primera partida?";
  function typeWriter() {
    const el = $("#typed");
    let i = 0;
    const tick = () => {
      el.textContent = typedText.slice(0, ++i);
      if (i < typedText.length) setTimeout(tick, typedText[i - 1] === "…" || typedText[i - 1] === "." ? 350 : 32);
      else el.classList.add("done");
    };
    tick();
  }

  /* ---------------- Barra de progreso (scroll) ---------------- */
  const hudFill = $("#hud-fill");
  function onScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    hudFill.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + "%";
  }
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- Aparición de secciones ---------------- */
  const sectionAchievements = {
    personaje: ["🌻", "Personaje creado: Aurii Lv. 1"],
    tutorial:  ["📖", "Leíste el tutorial (¡muy aplicada!)"],
    mundos:    ["🗺️", "Descubriste el mapa de mundos"],
  };

  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      const sec = en.target;
      sec.classList.add("visible");
      if (sec.id === "personaje") {
        $$(".bar i", sec).forEach((b, i) => setTimeout(() => (b.style.width = b.dataset.w + "%"), 300 + i * 200));
      }
      const a = sectionAchievements[sec.id];
      if (a && startScreen.classList.contains("hide")) achievement(sec.id, a[0], a[1], 40);
      io.unobserve(sec);
    });
  }, { threshold: 0.25 });
  $$(".reveal").forEach((s) => io.observe(s));

  /* ---------------- Tarjetas del tutorial ---------------- */
  $$(".card").forEach((c) => c.addEventListener("click", () => beep(880, 0.06, "triangle")));

  /* ---------------- Mapa de mundos ---------------- */
  const tip = $("#world-tip");
  const visited = new Set();

  function closeTip() {
    tip.hidden = true;
    $$(".world").forEach((x) => x.classList.remove("active"));
  }
  tip.addEventListener("click", closeTip);

  $$(".world").forEach((w) => {
    w.addEventListener("click", () => {
      // Tocar de nuevo la misma tarjeta cierra la explicación
      if (w.classList.contains("active")) return closeTip();

      $$(".world").forEach((x) => x.classList.remove("active"));
      w.classList.add("active");
      tip.innerHTML = `<b>${$(".w-name", w).textContent}:</b> ${w.dataset.tip}<span class="tip-close">✕</span>`;

      // La explicación se abre justo debajo de la FILA de la tarjeta tocada
      const group = w.closest(".worlds");
      const cards = $$(".world", group);
      const cols = getComputedStyle(group).gridTemplateColumns.split(" ").length;
      const i = cards.indexOf(w);
      const lastInRow = cards[Math.min(Math.floor(i / cols) * cols + cols - 1, cards.length - 1)];
      lastInRow.after(tip);
      tip.hidden = false;
      tip.classList.toggle("dark", w.classList.contains("extra"));
      // flechita apuntando a la tarjeta
      tip.style.setProperty("--arrow-x", w.offsetLeft + w.offsetWidth / 2 - tip.offsetLeft + "px");
      tip.classList.remove("pop");
      void tip.offsetWidth;
      tip.classList.add("pop");
      tip.scrollIntoView({ behavior: "smooth", block: "nearest" });

      beep(700 + Math.random() * 300, 0.07, "triangle");
      visited.add(w);
      if (visited.size === $$(".world").length) achievement("worlds", "🧭", "Exploraste todos los mundos", 60);
    });
  });

  /* ---------------- Minijuego: Atrapa girasoles ---------------- */
  const canvas = $("#game");
  const ctx = canvas.getContext("2d");
  let W = canvas.width, H = canvas.height;
  const scoreEl = $("#score"), timeEl = $("#time"), bestEl = $("#best");
  const overlay = $("#game-overlay"), ovTitle = $("#ov-title"), ovText = $("#ov-text"), playBtn = $("#play-btn");

  let best = Number(localStorage.getItem("aurii-best") || 0);
  bestEl.textContent = best;

  const pot = { x: W / 2, w: 86, h: 52, y: H - 70 };
  let items = [], floaters = [], score = 0, timeLeft = 30, running = false;
  let lastT = 0, spawnAcc = 0, secAcc = 0, keys = { left: false, right: false };

  const clouds = [
    { x: 80, y: 60, s: 1 }, { x: 330, y: 40, s: 0.7 }, { x: 540, y: 80, s: 0.9 },
  ];

  // En celular el lienzo es vertical (más alto que ancho) para que todo se vea grande
  function sizeCanvas() {
    const portrait = canvas.parentElement.clientWidth < 560;
    const [nw, nh] = portrait ? [360, 520] : [640, 400];
    if (nw === W && nh === H) return;
    canvas.width = W = nw;
    canvas.height = H = nh;
    pot.y = H - 70;
    pot.x = Math.min(pot.x, W - pot.w / 2);
    clouds.forEach((c) => (c.x = c.x % W));
  }
  sizeCanvas();
  addEventListener("resize", sizeCanvas);

  function drawSunflower(x, y, r, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = "#ffc93c";
    ctx.strokeStyle = "#f4a300";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.95, r * 0.32, r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#5a3417";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeart(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / 20, s / 20);
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.bezierCurveTo(-18, -8, -10, -22, 0, -12);
    ctx.bezierCurveTo(10, -22, 18, -8, 0, 6);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.5)";
    ctx.beginPath();
    ctx.ellipse(-6, -11, 3, 2, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCloud(c) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.s, c.s);
    ctx.fillStyle = "rgba(255,255,255,.9)";
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.arc(25, -10, 28, 0, Math.PI * 2);
    ctx.arc(52, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPot() {
    const { x, y, w, h } = pot;
    // flor decorativa asomando
    ctx.strokeStyle = "#6aa84f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x + 18, y);
    ctx.quadraticCurveTo(x + 24, y - 14, x + 26, y - 26);
    ctx.stroke();
    drawSunflower(x + 26, y - 30, 9, performance.now() / 1500);
    // maceta
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 8, y + 10);
    ctx.lineTo(x + w / 2 - 8, y + 10);
    ctx.lineTo(x + w / 2 - 18, y + h);
    ctx.lineTo(x - w / 2 + 18, y + h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#b5172b";
    roundRect(x - w / 2, y, w, 14, 6);
    ctx.fill();
    // carita tierna
    ctx.fillStyle = "#3d2418";
    ctx.beginPath();
    ctx.arc(x - 12, y + 28, 3, 0, Math.PI * 2);
    ctx.arc(x + 12, y + 28, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#3d2418";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 32, 5, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,150,160,.8)";
    ctx.beginPath();
    ctx.ellipse(x - 20, y + 34, 5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 20, y + 34, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawScene() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#bfe6ff");
    sky.addColorStop(1, "#fff3c4");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    // sol
    ctx.fillStyle = "rgba(255,201,60,.5)";
    ctx.beginPath();
    ctx.arc(W - 60, 55, 34, 0, Math.PI * 2);
    ctx.fill();
    clouds.forEach(drawCloud);
    // pasto
    ctx.fillStyle = "#8fd16a";
    ctx.beginPath();
    ctx.moveTo(0, H - 22);
    for (let i = 0; i <= W; i += 40) ctx.quadraticCurveTo(i + 20, H - 34, i + 40, H - 22);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
  }

  function spawn() {
    const heart = Math.random() < 0.22;
    items.push({
      type: heart ? "heart" : "flower",
      x: 30 + Math.random() * (W - 60),
      y: -30,
      r: heart ? 22 : 16 + Math.random() * 5,
      vy: 90 + Math.random() * 60 + (30 - timeLeft) * 4,
      vx: (Math.random() - 0.5) * 30,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 3,
    });
  }

  function update(dt) {
    // movimiento con teclado
    if (keys.left) pot.x -= 420 * dt;
    if (keys.right) pot.x += 420 * dt;
    pot.x = Math.max(pot.w / 2, Math.min(W - pot.w / 2, pot.x));

    clouds.forEach((c) => { c.x += 10 * c.s * dt; if (c.x > W + 40) c.x = -100; });

    if (!running) return;

    secAcc += dt;
    if (secAcc >= 1) {
      secAcc -= 1;
      timeLeft--;
      timeEl.textContent = timeLeft;
      if (timeLeft <= 5 && timeLeft > 0) beep(440, 0.05);
      if (timeLeft <= 0) return endGame();
    }

    spawnAcc += dt;
    const every = Math.max(0.35, 0.8 - (30 - timeLeft) * 0.015);
    while (spawnAcc >= every) { spawnAcc -= every; spawn(); }

    items.forEach((it) => {
      it.y += it.vy * dt;
      it.x += it.vx * dt;
      it.rot += it.vr * dt;
      const caught =
        it.y + it.r * 0.6 >= pot.y && it.y - it.r < pot.y + 22 && Math.abs(it.x - pot.x) < pot.w / 2 + it.r * 0.4;
      if (caught) {
        it.dead = true;
        const pts = it.type === "heart" ? 3 : 1;
        score += pts;
        scoreEl.textContent = score;
        floaters.push({ x: it.x, y: pot.y - 10, t: 1, txt: "+" + pts, col: it.type === "heart" ? "#e63946" : "#f4a300" });
        beep(it.type === "heart" ? 1046 : 784, 0.07, "triangle");
        if (navigator.vibrate) navigator.vibrate(it.type === "heart" ? [20, 40, 20] : 15);
        if (score >= 10) achievement("g10", "🌼", "10 puntos en tu primer juego", 50);
      }
      if (it.y > H + 40) it.dead = true;
    });
    items = items.filter((i) => !i.dead);

    floaters.forEach((f) => { f.y -= 40 * dt; f.t -= dt; });
    floaters = floaters.filter((f) => f.t > 0);
  }

  function render() {
    drawScene();
    items.forEach((it) => it.type === "heart" ? drawHeart(it.x, it.y, it.r) : drawSunflower(it.x, it.y, it.r, it.rot));
    drawPot();
    floaters.forEach((f) => {
      ctx.globalAlpha = Math.max(0, f.t);
      ctx.fillStyle = f.col;
      ctx.font = "bold 22px Fredoka, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(f.txt, f.x, f.y);
      ctx.globalAlpha = 1;
    });
  }

  function loop(t) {
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0);
    lastT = t;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function play() {
    items = []; floaters = [];
    score = 0; timeLeft = 30; spawnAcc = 0; secAcc = 0;
    scoreEl.textContent = 0;
    timeEl.textContent = 30;
    overlay.classList.add("hidden");
    running = true;
    melody([523, 784]);
    achievement("play", "🕹️", "Jugaste tu primer videojuego", 60);
  }

  function endGame() {
    running = false;
    items = [];
    const newBest = score > best;
    if (newBest) {
      best = score;
      localStorage.setItem("aurii-best", best);
      bestEl.textContent = best;
    }
    let msg;
    if (score >= 40) msg = "¿Segura que nunca habías jugado? ¡Eres una natural! 🤩";
    else if (score >= 20) msg = "¡Increíble! Tienes talento escondido, jugadora 🌻";
    else if (score >= 8) msg = "¡Muy bien! Para ser tu primera vez, lo hiciste genial ❤️";
    else msg = "¡Lo importante es que te divertiste! Cada partida sale mejor 💛";
    ovTitle.textContent = `${score} PUNTOS${newBest ? " · ¡RECORD!" : ""}`;
    ovText.textContent = msg;
    playBtn.textContent = "Otra vez ↻";
    overlay.classList.remove("hidden");
    melody([784, 659, 784, 1047], 140);
    if (score >= 20) { achievement("g20", "🏆", "Jardinera experta: 20+ puntos", 80); rain(25); }
  }

  playBtn.addEventListener("click", play);

  // Control con mouse / dedo
  function pointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    pot.x = ((e.clientX - rect.left) / rect.width) * W;
  }
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerdown", pointerMove);

  // Control con teclado (solo bloquea el scroll mientras se juega)
  addEventListener("keydown", (e) => {
    if (!running) return;
    if (e.key === "ArrowLeft") { keys.left = true; e.preventDefault(); }
    if (e.key === "ArrowRight") { keys.right = true; e.preventDefault(); }
  });
  addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft") keys.left = false;
    if (e.key === "ArrowRight") keys.right = false;
  });

  /* ---------------- Invitación final ---------------- */
  const noBtn = $("#no-btn"), yesBtn = $("#yes-btn");
  const noTexts = ["No…", "¿Segura? 🥺", "Piénsalo bien", "¡No me atrapas!", "Ese botón no funciona 😜", "Mejor el rojo ❤️"];
  let noCount = 0, yesScale = 1;

  function dodge(e) {
    if (e) e.preventDefault();
    noCount++;
    noBtn.textContent = noTexts[Math.min(noCount, noTexts.length - 1)];
    // Se escapa, pero siempre dentro de la tarjeta (importante en pantallas de celular)
    noBtn.style.transition = "none";
    noBtn.style.transform = "none";
    const base = noBtn.getBoundingClientRect(); // posición original, sin animación de por medio
    noBtn.style.transition = "";
    const card = $(".invite-card").getBoundingClientRect();
    const minX = card.left + 12 - base.left, maxX = card.right - 12 - base.right;
    const rand = (a, b) => (b > a ? a + Math.random() * (b - a) : 0);
    const dx = Math.max(-130, Math.min(130, rand(minX, maxX)));
    const dy = (Math.random() - 0.5) * 120;
    noBtn.style.transform = `translate(${dx}px, ${dy}px)`;
    yesScale = Math.min(1.6, yesScale + 0.1);
    yesBtn.style.transform = `scale(${yesScale})`;
    beep(300, 0.06, "sawtooth", 0.03);
    if (noCount === 5) achievement("no", "😏", "Intentaste escapar (no funcionó)", 20);
  }
  noBtn.addEventListener("mouseenter", dodge);
  noBtn.addEventListener("touchstart", dodge, { passive: false });
  noBtn.addEventListener("click", dodge);

  yesBtn.addEventListener("click", () => {
    $("#invite-btns").hidden = true;
    $("#win").hidden = false;
    rain(80);
    setTimeout(() => rain(60), 1200);
    melody([523, 659, 784, 1047, 784, 1047, 1319], 130);
    achievement("yes", "💖", "MISIÓN ACEPTADA: jugar juntos", 200);
    hudFill.style.width = "100%";
  });
})();
