window.RISEOLA_DEMO = {"base":"/","title":"Riseola Writing · online demo","password":"riseola demo 2026","logins":[{"email":"learner@riseola.example","label":"Learner","note":"Maya: streak, study circle, certificate"},{"email":"elena@riseola.example","label":"Instructor","note":"Dr. Elena Vasquez: Python, JavaScript"},{"email":"samuel@riseola.example","label":"Instructor (batch course)","note":"Dr. Samuel Brooks: Statistics"},{"email":"hannah@riseola.example","label":"Instructor (course in review)","note":"Ms. Hannah Lindqvist"},{"email":"coordinator@riseola.example","label":"Coordinator","note":"Review queue, credits, reports"},{"email":"admin@riseola.example","label":"Administrator","note":"Everything, including settings"}]};
// The online demo's own script, on every page: the "Demo" note, one-click sample sign-ins and "Reset demo data".
// In the web app (app/) and the phone pages (m/) it first starts the in-browser server (service worker + database),
// then loads the app. On the public pages it only installs the service worker in the background.
(() => {
  const C = window.RISEOLA_DEMO, BASE = C.base;
  const tag = document.currentScript, MODE = (tag && tag.dataset.mode) || "page", APP = tag && tag.dataset.app;
  const SW = "serviceWorker" in navigator ? navigator.serviceWorker : null;

  /* links, new windows and frames written for a server at "/" */
  const map = (u) => (typeof u !== "string" || !u.startsWith("/") || u.startsWith("//") || u.startsWith(BASE) ? u : BASE + u.slice(1));
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || e.defaultPrevented) return;
    const h = a.getAttribute("href");
    if (!h || map(h) === h) return;
    e.preventDefault();
    if (a.target === "_blank" || e.ctrlKey || e.metaKey) window.open(map(h), "_blank", "noopener"); else location.href = map(h);
  }, true);
  const open = window.open.bind(window);
  window.open = (u, ...r) => open(map(u), ...r);

  const el = (html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
  const txt = (node, sel, value) => { node.querySelector(sel).textContent = value; };

  /* the start-up screen (web app and phone pages only) */
  let cover = null;
  const say = (t) => { if (cover) txt(cover, ".sd-stage", t); };
  const fail = (t) => { say(t); if (cover) cover.classList.add("sd-failed"); };
  if (MODE !== "page") {
    cover = el(`<div class="sd-cover" role="status" aria-live="polite"><div class="sd-card"><svg viewBox="0 0 108 108" aria-hidden="true"><rect x="4" y="4" width="100" height="100" rx="24" fill="#fff" fill-opacity=".14"/><path d="M26 76l20-22 14 13 22-27" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><circle cx="76" cy="28" r="5" fill="#ff6b4a"/></svg><h1></h1><p class="sd-stage">Starting…</p><div class="sd-bar"><i></i></div><p class="sd-small">This demo runs the whole of Riseola inside your browser, with invented sample data. Nothing you do here leaves this device.</p></div></div>`);
    txt(cover, "h1", C.title || "Riseola demo");
    document.body.appendChild(cover);
  }
  if (!SW) { if (MODE === "page") return panel(); return fail("This browser cannot run the demo. Please use a recent Chrome, Edge, Firefox or Safari, and not a private window."); }

  let started = false;
  async function start() {
    if (started) return; started = true;
    const q = new URLSearchParams(location.search), as = q.get("as");
    if (as) {
      q.delete("as");
      history.replaceState(null, "", location.pathname + (q.toString() ? `?${q}` : "") + (location.hash || "#/"));
      await signIn(as, false).catch(() => {});
    }
    if (MODE === "app") document.head.appendChild(el(`<link rel="stylesheet" href="${BASE}theme.css">`));
    const s = document.createElement("script"); s.type = "module"; s.crossOrigin = ""; s.src = APP; document.head.appendChild(s);
    cover.classList.add("sd-done"); setTimeout(() => cover.remove(), 600);
    panel();
    setInterval(() => SW.controller && SW.controller.postMessage({ type: "riseola-ping" }), 20000);
  }
  SW.addEventListener("message", (e) => {
    const d = e.data || {};
    if (d.type !== "riseola-demo") return;
    if (d.stage === "reset") { localStorage.removeItem("riseola.token"); location.reload(); }
    else if (MODE === "page") return;
    else if (d.stage === "ready") start();
    else if (String(d.stage).startsWith("failed")) fail("The demo could not start: " + d.stage.slice(8) + ". Try reloading the page.");
    else if (!started && d.stage && d.stage !== "idle") say(d.stage + "…");
  });
  // a returning visitor first sees the page kept by the older worker: when a newer one takes over, show the new page at once
  if (MODE === "page" && SW.controller) SW.addEventListener("controllerchange", () => { const k = "riseola-new:" + location.pathname; if (Date.now() - Number(sessionStorage.getItem(k) || 0) < 60000) return; sessionStorage.setItem(k, String(Date.now())); location.reload(); });
  const kick = () => SW.controller.postMessage({ type: "riseola-boot" });
  SW.register(BASE + "sw.js", { scope: BASE, type: "module" }).then(() => {
    if (MODE === "page") return;
    if (SW.controller) return kick();
    say("Installing the demo…");
    SW.addEventListener("controllerchange", kick, { once: true });
  }, (e) => (MODE === "page" ? null : fail("The demo could not install: " + e.message)));
  if (MODE === "page") panel();

  /* one-click sign-in: the web app keeps a cookie (through the service worker), the phone pages keep a token */
  async function signIn(email, reload = true) {
    if (MODE === "page") { location.href = `${BASE}app/?as=${encodeURIComponent(email)}#/`; return; }
    const r = await fetch(`${BASE}api/login`, { method: "POST", headers: { "content-type": "application/json", ...(MODE === "m" ? { "x-client": "app" } : {}) }, body: JSON.stringify({ email, password: C.password }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { alert(j.error || "That sample sign-in did not work. Try again in a moment."); return; }
    if (MODE === "m") localStorage.setItem("riseola.token", j.token);
    if (reload) { if (MODE === "app") location.hash = "#/"; location.reload(); }
  }

  /* the "Demo" note and panel */
  function panel() {
    const box = el(`<div class="sd-panel sd-${MODE}"><div class="sd-body" hidden><p class="sd-head"><b>Sample sign-ins</b><span>Password for all: <code></code></span></p><ul></ul>
<p class="sd-links"><a href="${BASE}">Website</a><a href="${BASE}app/">Web app</a><a href="${BASE}m/">Phone view</a></p>
<p class="sd-row"><button type="button" class="sd-reset">Reset demo data</button></p>
<p class="sd-small">Everything here is invented sample data. It is kept only in this browser; nothing is sent anywhere. Emails, the ERP link and sign-in through an institution need a real server.</p></div>
<button type="button" class="sd-tab" aria-expanded="false"><span class="sd-dot" aria-hidden="true"></span>Demo · data stays in your browser</button></div>`);
    txt(box, "code", C.password);
    const ul = box.querySelector("ul");
    for (const l of C.logins) {
      const li = el(`<li><button type="button"><b></b><small></small></button></li>`);
      txt(li, "b", l.label); txt(li, "small", l.email + (l.note ? " · " + l.note : ""));
      li.querySelector("button").onclick = () => signIn(l.email);
      ul.appendChild(li);
    }
    const tab = box.querySelector(".sd-tab"), body = box.querySelector(".sd-body");
    const toggle = (on) => { body.hidden = !on; tab.setAttribute("aria-expanded", String(on)); };
    tab.onclick = () => toggle(body.hidden);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !body.hidden) toggle(false); });
    box.querySelector(".sd-reset").onclick = () => {
      if (!confirm("Put back the original sample data? Everything you changed in this browser is lost.")) return;
      if (!SW || !SW.controller) { localStorage.removeItem("riseola.token"); location.reload(); return; }
      if (cover) { say("Resetting…"); cover.classList.remove("sd-done", "sd-failed"); document.body.appendChild(cover); }
      SW.controller.postMessage({ type: "riseola-reset" });
    };
    document.body.appendChild(box);
    if (MODE === "app") fetch(`${BASE}api/me`).then((r) => { if (r.status === 401) toggle(true); }).catch(() => {});
    if (MODE === "m" && !localStorage.getItem("riseola.token")) toggle(true);
  }
})();
