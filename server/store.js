// Storage adapter. Local: a JSON file. Vercel: Upstash Redis over REST (free tier).
import fs from "node:fs/promises";
import path from "node:path";
import * as seed from "./seed.js";

const URL_ = () => process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const useRedis = () => Boolean(URL_() && TOKEN());
const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
const hashArgs = (list) => list.flatMap((x) => [x.id, JSON.stringify(x)]);
const fromHash = (flat) => (flat || []).filter((_, i) => i % 2 === 1).map((v) => JSON.parse(v));

async function redis(cmd) {
  const res = await fetch(URL_(), { method: "POST", headers: { Authorization: `Bearer ${TOKEN()}` }, body: JSON.stringify(cmd) });
  const j = await res.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

async function ensureSeed() {
  if (!(await redis(["GET", "settings"]))) {
    await redis(["SET", "settings", JSON.stringify(seed.settings)]);
    await redis(["HSET", "rooms", ...hashArgs(seed.rooms)]);
  }
  if (!(await redis(["GET", "reviews_seeded"]))) {
    await redis(["HSET", "reviews", ...hashArgs(seed.reviews)]);
    await redis(["SET", "reviews_seeded", "1"]);
  }
}

// ---- file backend ----
const FILE = process.env.VERCEL ? "/tmp/db.json" : path.join(process.cwd(), "server", "data", "db.json");
async function writeDb(db) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2));
}
async function readDb() {
  let db;
  try { db = JSON.parse(await fs.readFile(FILE, "utf8")); }
  catch { db = { settings: seed.settings, rooms: byId(seed.rooms), reviews: byId(seed.reviews) }; await writeDb(db); return db; }
  if (!db.reviews) { db.reviews = byId(seed.reviews); await writeDb(db); } // upgrade older files
  return db;
}

// Defaults fill in any setting added in a newer version.
export async function getSettings() {
  let stored;
  if (useRedis()) { await ensureSeed(); stored = JSON.parse(await redis(["GET", "settings"])); }
  else stored = (await readDb()).settings;
  return { ...seed.settings, ...stored };
}
export async function setSettings(s) {
  if (useRedis()) { await redis(["SET", "settings", JSON.stringify(s)]); return; }
  const db = await readDb(); db.settings = s; await writeDb(db);
}

async function list(hashName, key) {
  let items;
  if (useRedis()) { await ensureSeed(); items = fromHash(await redis(["HGETALL", hashName])); }
  else items = Object.values((await readDb())[key]);
  return items.sort((a, b) => a.order - b.order);
}
async function save(hashName, key, item) {
  if (useRedis()) { await redis(["HSET", hashName, item.id, JSON.stringify(item)]); return; }
  const db = await readDb(); db[key][item.id] = item; await writeDb(db);
}
async function remove(hashName, key, id) {
  if (useRedis()) { await redis(["HDEL", hashName, id]); return; }
  const db = await readDb(); delete db[key][id]; await writeDb(db);
}

export const listRooms = () => list("rooms", "rooms");
export const getRoom = async (id) => (await listRooms()).find((r) => r.id === id) || null;
export const saveRoom = (r) => save("rooms", "rooms", r);
export const deleteRoom = (id) => remove("rooms", "rooms", id);
export const listReviews = () => list("reviews", "reviews");
export const saveReview = (r) => save("reviews", "reviews", r);
export const deleteReview = (id) => remove("reviews", "reviews", id);

// True when a real database is connected (changes survive restarts and redeploys).
export const persistent = () => useRedis();
