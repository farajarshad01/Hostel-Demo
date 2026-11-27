import { useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

const blankReview = { name: "", rating: 5, text: "", when: "" };
const blank = { name: "", type: "shared", beds: 2, price: 0, availability: "available", listed: true, description: "", amenities: [], photos: [] };

// Shrinks uploaded photos in the browser so they stay small.
const compress = (file) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 800 / img.width);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.7));
    };
    img.onerror = () => reject(new Error("That file is not a readable image."));
    img.src = url;
  });

function Login({ onDone }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try {
      setToken((await api("/login", { method: "POST", body: { password: pw } })).token);
      onDone();
    } catch (ex) { setErr(ex.message); }
  };
  return (
    <form className="login" onSubmit={submit}>
      <h1>Owner login</h1>
      <label>Password<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus /></label>
      {err && <p className="err">{err}</p>}
      <button className="btn">Log in</button>
    </form>
  );
}

function RoomForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState({ ...initial, amenitiesText: initial.amenities.join(", "), photos: initial.photos ?? (initial.photo ? [initial.photo] : []) });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const pick = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    try {
      const added = [];
      for (const file of files) added.push(await compress(file));
      setF((p) => ({ ...p, photos: [...p.photos, ...added].slice(0, 6) }));
    } catch (ex) { alert(ex.message); }
  };
  const removePhoto = (i) => setF((p) => ({ ...p, photos: p.photos.filter((_, j) => j !== i) }));
  const coverPhoto = (i) => setF((p) => ({ ...p, photos: [p.photos[i], ...p.photos.filter((_, j) => j !== i)] }));
  return (
    <form className="panel form" onSubmit={(e) => { e.preventDefault(); onSave({ ...f, amenities: f.amenitiesText.split(",").map((a) => a.trim()).filter(Boolean) }); }}>
      <h2>{f.id ? "Edit room" : "Add a room"}</h2>
      <label>Room name<input required value={f.name} onChange={set("name")} placeholder="e.g. 3-bed shared room" /></label>
      <div className="row">
        <label>Type<select value={f.type} onChange={set("type")}><option value="shared">Shared room</option><option value="single">Single room</option></select></label>
        <label>Beds in room<input type="number" min="1" value={f.beds} onChange={set("beds")} /></label>
        <label>Rent per month (Rs)<input type="number" min="0" value={f.price} onChange={set("price")} /></label>
      </div>
      <div className="row">
        <label>Availability<select value={f.availability} onChange={set("availability")}><option value="available">Available</option><option value="limited">Few beds left</option><option value="full">Full</option></select></label>
        <label className="check"><input type="checkbox" checked={f.listed} onChange={set("listed")} /> Show on website</label>
      </div>
      <label>Description<textarea rows="3" value={f.description} onChange={set("description")} /></label>
      <label>Amenities, separated by commas<input value={f.amenitiesText} onChange={set("amenitiesText")} /></label>
      <label>Photos (up to 6, the first one is the cover)<input type="file" accept="image/*" multiple onChange={pick} /></label>
      {f.photos.length > 0 && (
        <div className="thumbs">
          {f.photos.map((src, i) => (
            <div className="thumb" key={i}>
              <img src={src} alt={`Photo ${i + 1}`} />
              <div>
                <button type="button" className="textlink" disabled={i === 0} onClick={() => coverPhoto(i)}>{i === 0 ? "Cover" : "Make cover"}</button>
                <button type="button" className="textlink" onClick={() => removePhoto(i)}>Remove</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="actions">
        <button className="btn">Save room</button>
        <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function DetailsForm({ settings, onSave }) {
  const [f, setF] = useState({ ...settings, includedText: settings.included.join(", ") });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const fields = [["name", "Hostel name"], ["tagline", "Short description"], ["phone", "Phone, e.g. +923001234567"], ["whatsapp", "WhatsApp, digits only, e.g. 923001234567"], ["address", "Address"], ["mapUrl", "Google Maps link (optional, paste the hostel pin link)"], ["reviewCount", "Number of Google reviews"], ["rating", "Google star rating, e.g. 4.7"], ["reviewsUrl", "Google reviews link (optional)"], ["includedText", "Included in every room, separated by commas"]];
  return (
    <form className="panel form" onSubmit={(e) => { e.preventDefault(); onSave({ ...f, included: f.includedText.split(",").map((a) => a.trim()).filter(Boolean) }); }}>
      <h2>Hostel details</h2>
      {fields.map(([k, label]) => <label key={k}>{label}<input value={f[k] || ""} onChange={set(k)} /></label>)}
      <div className="actions"><button className="btn">Save details</button></div>
    </form>
  );
}

function ReviewForm({ initial, onSave, onCancel }) {
  const [f, setF] = useState(initial);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="panel form" onSubmit={(e) => { e.preventDefault(); onSave(f); }}>
      <h2>{f.id ? "Edit review" : "Add a review"}</h2>
      <p className="muted">Copy the review from your Google Maps listing so it matches what the guest wrote.</p>
      <div className="row">
        <label>Reviewer name<input value={f.name} onChange={set("name")} placeholder="e.g. Ayesha" /></label>
        <label>Stars<select value={f.rating} onChange={set("rating")}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
        <label>When (optional)<input value={f.when} onChange={set("when")} placeholder="e.g. 2 months ago" /></label>
      </div>
      <label>Review<textarea required rows="4" value={f.text} onChange={set("text")} /></label>
      <div className="actions">
        <button className="btn">Save review</button>
        <button type="button" className="btn quiet" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [data, setData] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editingReview, setEditingReview] = useState(null);
  const [tab, setTab] = useState("rooms");
  const [note, setNote] = useState("");

  const logout = () => { setToken(null); setAuthed(false); setData(null); };
  const flash = (m) => { setNote(m); setTimeout(() => setNote(""), 2500); };
  const load = async () => { try { setData(await api("/admin/data")); } catch (e) { e.status === 401 ? logout() : flash(e.message); } };
  useEffect(() => { if (authed) load(); }, [authed]);
  const run = async (fn, msg) => { try { await fn(); await load(); flash(msg); } catch (e) { e.status === 401 ? logout() : flash(e.message); } };

  const saveRoom = (room) => run(async () => {
    await api(room.id ? `/admin/rooms/${room.id}` : "/admin/rooms", { method: room.id ? "PUT" : "POST", body: room });
    setEditing(null);
  }, "Saved");
  const quick = (room, patch) => run(() => api(`/admin/rooms/${room.id}`, { method: "PUT", body: { ...room, ...patch } }), "Updated");
  const remove = (room) => window.confirm(`Delete "${room.name}" permanently? To hide it for now, untick "Show on website" instead.`) &&
    run(() => api(`/admin/rooms/${room.id}`, { method: "DELETE" }), "Room deleted");

  const saveReview = (r) => run(async () => {
    await api(r.id ? `/admin/reviews/${r.id}` : "/admin/reviews", { method: r.id ? "PUT" : "POST", body: { ...r, sample: false } });
    setEditingReview(null);
  }, "Saved");
  const removeReview = (r) => window.confirm(`Delete the review by ${r.name}?`) &&
    run(() => api(`/admin/reviews/${r.id}`, { method: "DELETE" }), "Review deleted");

  if (!authed) return <Login onDone={() => setAuthed(true)} />;
  if (!data) return <p className="center-note">Loading…</p>;

  return (
    <div className="admin">
      <header className="top wrap">
        <strong>Admin</strong>
        <span className="nav">
          <button className={tab === "rooms" ? "chip on" : "chip"} onClick={() => setTab("rooms")}>Rooms</button>
          <button className={tab === "details" ? "chip on" : "chip"} onClick={() => setTab("details")}>Details</button>
          <button className={tab === "reviews" ? "chip on" : "chip"} onClick={() => setTab("reviews")}>Reviews</button>
          <a href="/" target="_blank" rel="noreferrer">View site</a>
          <button className="textlink" onClick={logout}>Log out</button>
        </span>
      </header>
      {note && <div className="toast" role="status">{note}</div>}

      <div className="wrap">
        {!data.persistent && (
          <p className="banner">Database not connected yet. On Vercel, changes will not be kept until you connect Upstash Redis (see README, step 2). Locally this is fine.</p>
        )}

        {tab === "details" && <DetailsForm settings={data.settings} onSave={(s) => run(() => api("/admin/settings", { method: "PUT", body: s }), "Details saved")} />}
        {tab === "rooms" && editing && <RoomForm initial={editing} onSave={saveRoom} onCancel={() => setEditing(null)} />}

        {tab === "rooms" && !editing && (
          <div className="panel">
            <div className="section-head">
              <h2>Rooms</h2>
              <button className="btn sm" onClick={() => setEditing(blank)}>Add a room</button>
            </div>
            {data.rooms.length === 0 && <p className="muted">No rooms yet. Add your first one.</p>}
            {data.rooms.map((r) => (
              <div className={`rrow ${r.listed ? "" : "unlisted"}`} key={r.id}>
                <div className="rinfo">
                  <strong>{r.name}</strong>
                  <span>Rs {r.price.toLocaleString("en-PK")} {r.type === "single" ? "per month" : "per person, per month"}</span>
                </div>
                <label className="check"><input type="checkbox" checked={r.listed} onChange={(e) => quick(r, { listed: e.target.checked })} /> Listed</label>
                <select aria-label="Availability" value={r.availability} onChange={(e) => quick(r, { availability: e.target.value })}>
                  <option value="available">Available</option><option value="limited">Few beds left</option><option value="full">Full</option>
                </select>
                <button className="btn quiet sm" onClick={() => setEditing(r)}>Edit</button>
                <button className="btn quiet sm danger" onClick={() => remove(r)}>Delete</button>
              </div>
            ))}
          </div>
        )}

        {tab === "reviews" && editingReview && <ReviewForm initial={editingReview} onSave={saveReview} onCancel={() => setEditingReview(null)} />}
        {tab === "reviews" && !editingReview && (
          <div className="panel">
            <div className="section-head">
              <h2>Reviews</h2>
              <button className="btn sm" onClick={() => setEditingReview(blankReview)}>Add a review</button>
            </div>
            <p className="muted">Reviews labeled "sample" are placeholders. Replace them with real ones from Google.</p>
            {data.reviews.map((r) => (
              <div className="rrow" key={r.id}>
                <div className="rinfo">
                  <strong>{r.name}, {r.rating} of 5{r.sample ? " (sample)" : ""}</strong>
                  <span>{r.text}</span>
                </div>
                <button className="btn quiet sm" onClick={() => setEditingReview(r)}>Edit</button>
                <button className="btn quiet sm danger" onClick={() => removeReview(r)}>Delete</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
