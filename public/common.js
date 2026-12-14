// Shared by the public page and the admin page.
window.WC = (() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n, d = 2) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
  const pts = (r) => Math.round((r.miles + r.feet / 100) * 100) / 100;

  const shape = "M33 8h34q-17 14-34 0zM33 8 12 20 4 40l15 6 6-12v58h50V34l6 12 15-6-8-20L67 8q-17 14-34 0z";
  const jersey = (fill, dots) =>
    `<svg viewBox="0 0 100 100" aria-hidden="true">${dots ? `<defs><pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r="4.2" fill="#d6202a"/></pattern></defs><path d="${shape}" fill="#fff"/>` : ""}<path d="${shape}" fill="${fill}" stroke="#141414" stroke-width="3" stroke-linejoin="round"/></svg>`;

  const JERSEYS = [
    { k: "yellow", t: "Yellow jersey", s: "General classification · miles + elevation", v: pts, u: "pts", d: 2, ok: () => true, svg: jersey("#f7d117") },
    { k: "green", t: "Green jersey", s: "Most miles ridden", v: (r) => r.miles, u: "mi", d: 2, ok: () => true, svg: jersey("#1d8a4a") },
    { k: "polka", t: "Polka dot jersey", s: "King & Queen of the Mountain", v: (r) => r.feet, u: "ft", d: 0, ok: () => true, svg: jersey("url(#dots)", true) },
    { k: "white", t: "White jersey", s: "Best new rider · same points as yellow", v: pts, u: "pts", d: 2, ok: (r) => r.rookie, svg: jersey("#ffffff") },
  ];

  function list(j, finished, sex, top = 5) {
    const rs = finished.filter((r) => r.sex === sex && j.ok(r)).sort((a, b) => j.v(b) - j.v(a) || a.name.localeCompare(b.name));
    if (!rs.length) return `<p class="empty">${j.k === "white" ? "No new riders back yet" : "No riders back yet"}</p>`;
    const lead = j.v(rs[0]);
    return (
      "<ol>" +
      rs.slice(0, top).map((r, i) =>
        `<li class="${i === 0 ? "lead" : ""}"><span class="rk">${i + 1}</span><span class="nm">${esc(r.name)}</span><span class="v">${fmt(j.v(r), j.d)} ${j.u}</span>${i === 1 ? `<span class="gap">${fmt(lead - j.v(r), j.d)} ${j.u} behind</span>` : ""}</li>`
      ).join("") +
      "</ol>" +
      (rs.length > top ? `<p class="empty" style="padding:6px 0 0">+${rs.length - top} more</p>` : "")
    );
  }

  function renderBoards(el, riders, top) {
    const done = riders.filter((r) => r.status === "done");
    el.innerHTML = JERSEYS.map((j) =>
      `<article class="jer j-${j.k}"><div class="jh">${j.svg}<div><h2>${j.t}</h2><p>${j.s}</p></div></div><div class="cols"><div class="col"><h3>Men</h3>${list(j, done, "M", top)}</div><div class="col"><h3>Women</h3>${list(j, done, "F", top)}</div></div></article>`
    ).join("");
  }

  async function fetchRiders() {
    const res = await fetch("/api/riders", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return (await res.json()).riders || [];
  }

  return { esc, fmt, pts, renderBoards, fetchRiders };
})();
