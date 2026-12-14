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

  // Tanner Jersey: most beers, one overall winner, any rider. Tie goes to more miles.
  const TANNER = { k: "tanner", t: "Tanner jersey", s: "[most beers consumed]", v: (r) => r.beers || 0, tb: (r) => r.miles, u: " beers", d: 1, ok: (r) => (r.beers || 0) > 0 };
  const beerUnit = (n) => (n === 1 ? " beer" : " beers");

  const open = new Set(); // which cards are expanded to the full list
  const unit = (j, n) => (j.k === "tanner" ? beerUnit(n) : j.u === "pts" ? " pts" : j.u);

  function list(j, rs, key, top = 5) {
    if (!rs.length) return `<p class="empty">${j.k === "white" ? "No first timers back yet" : j.k === "tanner" ? "No beers logged yet" : "No riders back yet"}</p>`;
    const L = rs[0], mi = (r) => fmt(r.miles) + "mi", ft = (r) => fmt(r.feet, 0) + "ft";
    const lead = j.u === "pts"
      ? `<div class="big">${mi(L)}</div><div class="big">${ft(L)}</div><div class="sub">${fmt(pts(L))} pts</div>`
      : `<div class="big">${fmt(j.v(L), j.d)}${j.k === "tanner" ? beerUnit(j.v(L)) : j.u}</div>`;
    const n = open.has(key) ? rs.length : top;
    const rest = rs.slice(1, n).map((r, i) =>
      `<li><span class="who"><span class="rk">${i + 2}</span><span>${esc(r.name)}</span></span><span class="v">${fmt(j.v(r), j.d)}${unit(j, j.v(r))}</span></li>`).join("");
    const more = rs.length > top
      ? `<button class="more" type="button" data-more="${key}">${open.has(key) ? "Show top 5" : `Show all ${rs.length}`}</button>` : "";
    return `<div class="ld"><div class="nm">${esc(L.name)}</div>${lead}</div>` + (rest ? `<ol>${rest}</ol>` : "") + more;
  }

  function renderBoards(el, riders, top) {
    const done = riders.filter((r) => r.status === "done");
    const tan = riders.filter(TANNER.ok).sort(cmp(TANNER));
    el.innerHTML = JERSEYS.map((j) =>
      `<article class="jer j-${j.k}"><div class="jh"><h2>${j.t}</h2><p>${j.s}</p></div><div class="cols">` +
      ["M", "F"].map((sex) => `<div class="col"><div class="cat">[${sex === "M" ? "men" : "women"}]</div>${list(j, ranked(j, done, sex), j.k + sex, top)}</div>`).join("") +
      `</div></article>`
    ).join("") +
      `<article class="jer j-tanner"><div class="jh"><h2>${TANNER.t}</h2><p>${TANNER.s}</p></div><div class="cols one"><div class="col"><div class="cat">[overall · after sunset, two beer minimum]</div>${list(TANNER, tan, "tanner", top)}</div></div></article>`;
    if (!el.dataset.bound) {
      el.dataset.bound = "1";
      el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-more]"); if (!b) return;
        const k = b.dataset.more; open.has(k) ? open.delete(k) : open.add(k);
        renderBoards(el, el._riders, el._top);
      });
    }
    el._riders = riders; el._top = top;
  }

  // Countdown to sundown on race day (Pacific time).
  const ROLLOUT = Date.parse("2026-12-19T07:00:00-08:00"), SUNDOWN = Date.parse("2026-12-19T17:00:00-08:00"), AWARDS = Date.parse("2026-12-19T17:30:00-08:00");
  function startTimer(valEl, labEl) {
    const two = (n) => String(n).padStart(2, "0");
    const span = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60); return `${h}:${two(m)}:${two(t % 60)}`; };
    const tick = () => {
      const now = Date.now();
      if (now < ROLLOUT - 864e5) { const d = Math.ceil((ROLLOUT - now) / 864e5); valEl.textContent = d + (d === 1 ? " day" : " days"); labEl.textContent = "Until rollout"; }
      else if (now < ROLLOUT) { valEl.textContent = span(ROLLOUT - now); labEl.textContent = "Until rollout, 7:00 AM"; }
      else if (now < SUNDOWN) { valEl.textContent = span(SUNDOWN - now); labEl.textContent = "Until sundown, 5:00 PM"; }
      else if (now < AWARDS) { valEl.textContent = "Sundown"; labEl.textContent = "Awards at 5:30 PM"; }
      else if (now < AWARDS + 12 * 36e5) { valEl.textContent = "Awards"; labEl.textContent = "Post-ride party at Cadence"; }
      else { valEl.textContent = "Final"; labEl.textContent = "Results are in"; }
    };
    tick(); setInterval(tick, 1000);
  }

  const lastUpdate = (riders) => riders.reduce((m, r) => Math.max(m, r.updated || r.finished || r.checkedIn || 0), 0);

  async function fetchRiders() {
    const res = await fetch("/api/riders", { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return (await res.json()).riders || [];
  }

  return { esc, fmt, pts, renderBoards, fetchRiders, awards, JERSEYS, TANNER, startTimer, lastUpdate };
})();
