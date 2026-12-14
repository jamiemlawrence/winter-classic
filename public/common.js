// Shared by the public page and the admin page.
window.WC = (() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n, d = 2) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
  const pts = (r) => Math.round((r.miles + r.feet / 100) * 100) / 100;


  const JERSEYS = [
    { k: "yellow", t: "Yellow jersey", s: "[best overall elevation + distance]", v: pts, tb: (r) => r.miles, u: "pts", d: 2, ok: () => true },
    { k: "green", t: "Green jersey", s: "[most miles]", v: (r) => r.miles, tb: (r) => r.feet, u: "mi", d: 2, ok: () => true },
    { k: "polka", t: "Polka dot jersey", s: "[most elevation gain]", v: (r) => r.feet, tb: (r) => r.miles, u: "ft", d: 0, ok: () => true },
    { k: "white", t: "White jersey", s: "[best first timers]", v: pts, tb: (r) => r.miles, u: "pts", d: 2, ok: (r) => r.rookie },
  ];

  // Highest value wins; a tie goes to the tie-breaker (tb), then alphabetical.
  const r2 = (n) => Math.round(n * 100);
  const cmp = (j) => (a, b) => r2(j.v(b)) - r2(j.v(a)) || j.tb(b) - j.tb(a) || a.name.localeCompare(b.name);
  const ranked = (j, finished, sex) => finished.filter((r) => r.sex === sex && j.ok(r)).sort(cmp(j));

  // One jersey per rider. Awarded in Tour order (Yellow, Green, Polka dot, White);
  // if the leader already has a jersey, it passes to the next rider in line.
  function awards(riders) {
    const done = riders.filter((r) => r.status === "done"), out = [];
    for (const sex of ["M", "F"]) {
      const taken = new Map();
      for (const j of JERSEYS) {
        const list = ranked(j, done, sex);
        const winner = list.find((r) => !taken.has(r.id)) || null;
        const skipped = winner ? list.slice(0, list.indexOf(winner)) : list;
        if (winner) taken.set(winner.id, j.t);
        out.push({ j, sex, winner, skipped: skipped.map((r) => ({ r, won: taken.get(r.id) })) });
      }
    }
    return out;
  }

  function list(j, finished, sex, top = 5) {
    const rs = ranked(j, finished, sex);
    if (!rs.length) return `<p class="empty">${j.k === "white" ? "No first timers back yet" : "No riders back yet"}</p>`;
    const L = rs[0], mi = (r) => fmt(r.miles) + "mi", ft = (r) => fmt(r.feet, 0) + "ft";
    const lead = j.u === "pts"
      ? `<div class="big">${mi(L)}</div><div class="big">${ft(L)}</div><div class="sub">${fmt(pts(L))} pts</div>`
      : `<div class="big">${fmt(j.v(L), j.d)}${j.u}</div>`;
    const rest = rs.slice(1, top).map((r, i) =>
      `<li><span class="who"><span class="rk">${i + 2}</span><span>${esc(r.name)}</span></span><span class="v">${fmt(j.v(r), j.d)}${j.u === "pts" ? " pts" : j.u}</span></li>`).join("");
    return `<div class="ld"><div class="nm">${esc(L.name)}</div>${lead}</div>` +
      (rest ? `<ol>${rest}</ol>` : "") +
      (rs.length > top ? `<p class="empty" style="padding-top:6px;font-size:14px">+${rs.length - top} more</p>` : "");
  }

  function renderBoards(el, riders, top) {
    const done = riders.filter((r) => r.status === "done");
    el.innerHTML = JERSEYS.map((j) =>
      `<article class="jer j-${j.k}"><div class="jh"><h2>${j.t}</h2><p>${j.s}</p></div><div class="cols"><div class="col"><div class="cat">[men]</div>${list(j, done, "M", top)}</div><div class="col"><div class="cat">[women]</div>${list(j, done, "F", top)}</div></div></article>`
    ).join("");
  }

  async function fetchRiders() {
    const res = await fetch("/api/riders", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return (await res.json()).riders || [];
  }

  return { esc, fmt, pts, renderBoards, fetchRiders, awards, JERSEYS };
})();
