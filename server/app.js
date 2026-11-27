import express from "express";
import crypto from "node:crypto";
import * as store from "./store.js";

const app = express();
app.use(express.json({ limit: "4mb" }));

// ---- auth: one owner password, signed 7-day token ----
const password = () => process.env.ADMIN_PASSWORD || (process.env.VERCEL ? "" : "admin123");
const secret = () => process.env.SESSION_SECRET || password() || "unset";
const sha = (s) => crypto.createHash("sha256").update(String(s)).digest();
const sign = (p) => crypto.createHmac("sha256", secret()).update(p).digest("base64url");
const makeToken = () => { const p = String(Date.now() + 7 * 864e5); return `${p}.${sign(p)}`; };
const validToken = (t = "") => {
  const [p, s] = t.split(".");
  if (!p || !s) return false;
  const e = sign(p);
  return s.length === e.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(e)) && Number(p) > Date.now();
};
const auth = (req, res, next) =>
  validToken((req.headers.authorization || "").replace("Bearer ", "")) ? next() : res.status(401).json({ error: "Please log in again." });
const h = (fn) => (req, res) => fn(req, res).catch((e) => { console.error(e); res.status(500).json({ error: "Server error. Check the server logs." }); });

// ---- validation ----
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const str = (v, n) => String(v ?? "").trim().slice(0, n);
function cleanRoom(b, id) {
  const name = str(b.name, 80);
  if (!name) return null;
  return {
    id, name,
    type: oneOf(b.type, ["shared", "single"], "shared"),
    beds: Math.max(1, num(b.beds, 1)),
    price: Math.max(0, num(b.price)),
    availability: oneOf(b.availability, ["available", "limited", "full"], "available"),
    listed: b.listed !== false,
    description: str(b.description, 600),
    amenities: (Array.isArray(b.amenities) ? b.amenities : []).map((a) => str(a, 40)).filter(Boolean).slice(0, 12),
    photos: (Array.isArray(b.photos) ? b.photos : b.photo ? [b.photo] : []).map(String).filter((p) => p && p.length <= 400000).slice(0, 6),
    order: num(b.order, Date.now()),
  };
}
const touch = async () => store.setSettings({ ...(await store.getSettings()), updatedAt: new Date().toISOString() });

function cleanReview(b, id) {
  const text = str(b.text, 600);
  if (!text) return null;
  return {
    id, text,
    name: str(b.name, 60) || "Guest",
    rating: Math.min(5, Math.max(1, Math.round(num(b.rating, 5)))),
    when: str(b.when, 30),
    sample: b.sample === true,
    order: num(b.order, Date.now()),
  };
}

// ---- public ----
app.get("/api/hostel", h(async (_req, res) => {
  const [settings, rooms, reviews] = await Promise.all([store.getSettings(), store.listRooms(), store.listReviews()]);
  res.json({ settings, rooms: rooms.filter((r) => r.listed), reviews });
}));

app.post("/api/login", h(async (req, res) => {
  if (!password()) return res.status(500).json({ error: "ADMIN_PASSWORD is not set on the server." });
  const ok = crypto.timingSafeEqual(sha(req.body?.password), sha(password()));
  if (!ok) { await new Promise((r) => setTimeout(r, 600)); return res.status(401).json({ error: "Wrong password." }); }
  res.json({ token: makeToken() });
}));

// ---- admin ----
app.get("/api/admin/data", auth, h(async (_req, res) => {
  res.json({ settings: await store.getSettings(), rooms: await store.listRooms(), reviews: await store.listReviews(), persistent: store.persistent() });
}));

app.post("/api/admin/rooms", auth, h(async (req, res) => {
  const room = cleanRoom(req.body, crypto.randomUUID());
  if (!room) return res.status(400).json({ error: "Room name is required." });
  if (JSON.stringify(room).length > 900000) return res.status(400).json({ error: "The photos are too large in total. Remove one or two." });
  await store.saveRoom(room); await touch();
  res.json(room);
}));

app.put("/api/admin/rooms/:id", auth, h(async (req, res) => {
  if (!(await store.getRoom(req.params.id))) return res.status(404).json({ error: "Room not found." });
  const room = cleanRoom(req.body, req.params.id);
  if (!room) return res.status(400).json({ error: "Room name is required." });
  if (JSON.stringify(room).length > 900000) return res.status(400).json({ error: "The photos are too large in total. Remove one or two." });
  await store.saveRoom(room); await touch();
  res.json(room);
}));

app.delete("/api/admin/rooms/:id", auth, h(async (req, res) => {
  await store.deleteRoom(req.params.id); await touch();
  res.json({ ok: true });
}));

app.post("/api/admin/reviews", auth, h(async (req, res) => {
  const review = cleanReview(req.body, crypto.randomUUID());
  if (!review) return res.status(400).json({ error: "Review text is required." });
  await store.saveReview(review);
  res.json(review);
}));

app.put("/api/admin/reviews/:id", auth, h(async (req, res) => {
  const review = cleanReview(req.body, req.params.id);
  if (!review) return res.status(400).json({ error: "Review text is required." });
  await store.saveReview(review);
  res.json(review);
}));

app.delete("/api/admin/reviews/:id", auth, h(async (req, res) => {
  await store.deleteReview(req.params.id);
  res.json({ ok: true });
}));

app.put("/api/admin/settings", auth, h(async (req, res) => {
  const b = req.body || {};
  const old = await store.getSettings();
  const next = {
    ...old,
    name: str(b.name, 80) || old.name,
    tagline: str(b.tagline, 200),
    phone: str(b.phone, 25),
    whatsapp: str(b.whatsapp, 20).replace(/\D/g, ""),
    address: str(b.address, 200),
    mapUrl: /^https?:\/\//.test(String(b.mapUrl || "")) ? str(b.mapUrl, 500) : "",
    reviewCount: Math.max(0, Math.round(num(b.reviewCount, old.reviewCount ?? 0))),
    rating: Math.min(5, Math.max(0, Math.round(num(b.rating, old.rating ?? 0) * 10) / 10)),
    reviewsUrl: /^https?:\/\//.test(String(b.reviewsUrl || "")) ? str(b.reviewsUrl, 500) : "",
    included: (Array.isArray(b.included) ? b.included : []).map((a) => str(a, 40)).filter(Boolean).slice(0, 10),
    updatedAt: new Date().toISOString(),
  };
  await store.setSettings(next);
  res.json(next);
}));

export default app;
