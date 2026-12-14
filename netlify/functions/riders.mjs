// Winter Classic API — stores every rider in one Netlify Blob.
// GET  /api/riders            → public, returns all riders
// POST /api/riders            → admin only (x-admin-password header)
//      { action: "login" }                       check the password
//      { action: "upsert", rider: {...} }        add or update a rider
//      { action: "delete", id }                  remove a rider
//      { action: "reset", confirm: "RESET" }     wipe everything (next year)
import { getStore } from "@netlify/blobs";

const KEY = "riders";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

const num = (v, max) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= max ? n : 0;
};

function clean(r) {
  if (!r || typeof r !== "object") return null;
  const id = String(r.id || "");
  const name = String(r.name || "").trim().replace(/\s+/g, " ").slice(0, 60);
  if (!/^[a-z0-9-]{1,64}$/.test(id) || !name) return null;
  return {
    id,
    name,
    sex: r.sex === "F" ? "F" : "M",
    rookie: !!r.rookie,
    status: r.status === "done" ? "done" : "out",
    miles: Math.round(num(r.miles, 1000) * 100) / 100,
    feet: Math.round(num(r.feet, 100000)),
    beers: Math.round(num(r.beers, 50) * 2) / 2,
    updated: Date.now(),
    checkedIn: num(r.checkedIn, 1e15) || Date.now(),
    finished: r.status === "done" ? num(r.finished, 1e15) || Date.now() : null,
  };
}

export default async (req) => {
  const store = getStore({ name: "winter-classic", consistency: "strong" });
  const load = async () => (await store.get(KEY, { type: "json" })) || [];

  if (req.method === "GET") return json({ riders: await load() });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const password = process.env.ADMIN_PASSWORD;
  if (!password) return json({ error: "ADMIN_PASSWORD isn't set in Netlify yet." }, 500);
  if (req.headers.get("x-admin-password") !== password) return json({ error: "Wrong password" }, 401);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request" }, 400); }

  let riders = await load();

  if (body.action === "login") return json({ ok: true, riders });

  if (body.action === "upsert") {
    const r = clean(body.rider);
    if (!r) return json({ error: "Rider needs a name" }, 400);
    const i = riders.findIndex((x) => x.id === r.id);
    if (i < 0) riders.push(r); else riders[i] = r;
  } else if (body.action === "delete") {
    riders = riders.filter((x) => x.id !== body.id);
  } else if (body.action === "reset" && body.confirm === "RESET") {
    riders = [];
  } else {
    return json({ error: "Unknown action" }, 400);
  }

  await store.setJSON(KEY, riders);
  return json({ ok: true, riders });
};

export const config = { path: "/api/riders" };
