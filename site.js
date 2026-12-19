// The public pages' only script: light or dark, live search suggestions and the print buttons.
(() => {
  const root = document.documentElement, saved = localStorage.getItem("riseola-theme");
  if (saved) root.dataset.theme = saved;
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-theme-toggle]");
    if (t) { const dark = (root.dataset.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark"; root.dataset.theme = dark ? "light" : "dark"; localStorage.setItem("riseola-theme", root.dataset.theme); }
    const p = e.target.closest("[data-print]");
    if (p) { e.preventDefault(); print(); }
  });
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  document.querySelectorAll("form[data-live]").forEach((form) => {
    const input = form.querySelector("input[type=search]"), box = form.querySelector(".live");
    if (!input || !box) return;
    let timer = 0, at = -1;
    const close = () => { box.hidden = true; at = -1; input.setAttribute("aria-expanded", "false"); };
    input.addEventListener("input", () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) return close();
      timer = setTimeout(async () => {
        const list = await fetch(`/api/public/search?q=${encodeURIComponent(q)}`).then((r) => r.json()).catch(() => []);
        box.innerHTML = list.length ? list.map((c, i) => `<a role="option" id="lv${i}" href="/course/${esc(c.slug)}"><i style="--h:${Number(c.hue) || 220}"></i><span><b>${esc(c.title)}</b><small>${esc([c.category, c.level, c.by].filter(Boolean).join(" · "))}</small></span></a>`).join("") + `<a class="all" href="/courses?q=${encodeURIComponent(q)}">See every match for “${esc(q)}” →</a>` : `<p>No course matches “${esc(q)}”. Try another word.</p>`;
        box.hidden = false; input.setAttribute("aria-expanded", "true");
      }, 180);
    });
    input.addEventListener("keydown", (e) => {
      const items = [...box.querySelectorAll("a")];
      if (box.hidden || !items.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items.forEach((a, i) => a.classList.toggle("at", i === at)); input.setAttribute("aria-activedescendant", items[at].id || ""); }
      else if (e.key === "Enter" && at >= 0) { e.preventDefault(); items[at].click(); }
      else if (e.key === "Escape") close();
    });
    document.addEventListener("click", (e) => { if (!form.contains(e.target)) close(); });
  });
})();
