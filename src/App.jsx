import { useEffect, useState } from "react";
import { api } from "./api";
import Admin from "./Admin.jsx";

const telHref = (p) => "tel:" + p.replace(/[^\d+]/g, "");
const photosOf = (r) => r.photos ?? (r.photo ? [r.photo] : []);
const STATUS = { available: "Available", limited: "Few beds left", full: "Full" };
const FILTERS = [["all", "All rooms"], ["shared", "Shared"], ["single", "Single"]];
const stop = (e) => e.stopPropagation();

// Soft light that follows the finger or mouse on cards.
const glow = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
};

function RoomCard({ room, hostel, onOpen }) {
  const single = room.type === "single";
  const photos = photosOf(room);
  const msg = `Assalam o Alaikum, I’m interested in the ${room.name} at ${hostel.name}. Is it available?`;
  return (
    <article className={`card glow ${room.availability === "full" ? "is-full" : ""}`} onClick={() => onOpen(room)} onPointerMove={glow} onPointerDown={glow}>
      <div className="photo">
        {photos[0] ? <img src={photos[0]} alt={room.name} loading="lazy" /> : <span>Photo coming soon</span>}
        <b className={`status ${room.availability}`}>{STATUS[room.availability]}</b>
        {photos.length > 1 && <span className="photo-count">{photos.length} photos</span>}
      </div>
      <div className="body">
        <h3>{room.name}</h3>
        <p className="price">
          <strong>Rs {room.price.toLocaleString("en-PK")}</strong>
          <span>{single ? "per month" : "per person, per month"}</span>
        </p>
        {room.description && <p className="desc">{room.description}</p>}
        {room.amenities.length > 0 && <p className="amen">{room.amenities.join(", ")}</p>}
        <div className="actions">
          <a className="btn" onClick={stop} target="_blank" rel="noreferrer" href={`https://wa.me/${hostel.whatsapp}?text=${encodeURIComponent(msg)}`}>
            {room.availability === "full" ? "Ask about this room" : "Message on WhatsApp"}
          </a>
          <a className="textlink" onClick={stop} href={telHref(hostel.phone)}>Call</a>
          <button className="textlink more" onClick={(e) => { stop(e); onOpen(room); }}>View details</button>
        </div>
      </div>
    </article>
  );
}

// Full details with a photo slider (swipe, arrows, dots).
function RoomModal({ room, hostel, onClose }) {
  const photos = photosOf(room);
  const [idx, setIdx] = useState(0);
  const [startX, setStartX] = useState(null);
  const go = (d) => setIdx((i) => (i + d + photos.length) % photos.length);
  const single = room.type === "single";
  const msg = `Assalam o Alaikum, I’m interested in the ${room.name} at ${hostel.name}. Is it available?`;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (photos.length > 1 && e.key === "ArrowLeft") go(-1);
      if (photos.length > 1 && e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = before; };
  }, []);

  const swipeEnd = (e) => {
    if (startX === null || photos.length < 2) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    setStartX(null);
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={room.name} onClick={stop}>
        <div className="gallery" onTouchStart={(e) => setStartX(e.touches[0].clientX)} onTouchEnd={swipeEnd}>
          {photos.length > 0 ? (
            <div className="gtrack" style={{ transform: `translateX(-${idx * 100}%)` }}>
              {photos.map((src, i) => <img key={i} src={src} alt={`${room.name}, photo ${i + 1}`} />)}
            </div>
          ) : <div className="gempty">Photos coming soon</div>}
          <b className={`status ${room.availability}`}>{STATUS[room.availability]}</b>
          <button className="close" onClick={onClose} aria-label="Close">×</button>
          {photos.length > 1 && (
            <>
              <button className="arrow l" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
              <button className="arrow r" onClick={() => go(1)} aria-label="Next photo">›</button>
              <div className="gdots">
                {photos.map((_, i) => <button key={i} className={i === idx ? "gdot on" : "gdot"} onClick={() => setIdx(i)} aria-label={`Photo ${i + 1}`} />)}
              </div>
            </>
          )}
        </div>

        <div className="info">
          <div>
            <h2>{room.name}</h2>
            <p className="muted">{single ? "Single room" : "Shared room"}</p>
          </div>
          <p className="price">
            <strong>Rs {room.price.toLocaleString("en-PK")}</strong>
            <span>{single ? "per month" : "per person, per month"}</span>
          </p>
          {room.description && <p className="desc">{room.description}</p>}
          {room.amenities.length > 0 && (
            <div><p className="label">In this room</p><ul className="pills">{room.amenities.map((a) => <li key={a}>{a}</li>)}</ul></div>
          )}
          {hostel.included.length > 0 && (
            <div><p className="label">Included in the rent</p><ul className="pills">{hostel.included.map((a) => <li key={a}>{a}</li>)}</ul></div>
          )}
          <div className="actions">
            <a className="btn" target="_blank" rel="noreferrer" href={`https://wa.me/${hostel.whatsapp}?text=${encodeURIComponent(msg)}`}>
              {room.availability === "full" ? "Ask about this room" : "Message on WhatsApp"}
            </a>
            <a className="btn quiet" href={telHref(hostel.phone)}>Call</a>
          </div>
        </div>
      </div>
    </div>
  );
}

const Stars = ({ n }) => (
  <span className="stars" role="img" aria-label={`${n} out of 5 stars`}>{"★".repeat(n)}{"☆".repeat(5 - n)}</span>
);

// Five stars filled to the rating (4.7 fills 94% of the row).
const StarMeter = ({ value }) => (
  <span className="meter" role="img" aria-label={`${value} out of 5 stars`}>
    <span className="meter-fill" aria-hidden="true" style={{ width: `${(Math.min(5, value) / 5) * 100}%` }}>★★★★★</span>
    <span aria-hidden="true">★★★★★</span>
  </span>
);

// 3 cards per slide on larger screens, 1 on phones.
function usePerView() {
  const q = "(max-width: 680px)";
  const [phone, setPhone] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = (e) => setPhone(e.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return phone ? 1 : 3;
}

// Slides to the next set on its own, slowly, and loops without a visible jump.
function Reviews({ reviews, hostel, googleUrl }) {
  const perView = usePerView();
  const [idx, setIdx] = useState(0);
  const [snap, setSnap] = useState(false);
  const [paused, setPaused] = useState(false);

  const pages = [];
  for (let i = 0; i < reviews.length; i += perView) pages.push(reviews.slice(i, i + perView));
  const n = pages.length;

  useEffect(() => setIdx(0), [perView]);
  useEffect(() => {
    if (n < 2 || paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setIdx((i) => i + 1), 6500);
    return () => clearInterval(t);
  }, [n, paused]);
  useEffect(() => {
    if (!snap) return;
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setSnap(false)));
    return () => cancelAnimationFrame(r);
  }, [snap]);
  const onEnd = () => { if (n > 1 && idx >= n) { setSnap(true); setIdx(0); } };

  if (n === 0 && !hostel.reviewCount) return null;
  const feedback = `https://wa.me/${hostel.whatsapp}?text=${encodeURIComponent(`Assalam o Alaikum, I’d like to share feedback about ${hostel.name}: `)}`;
  const rated = (
    <p className="muted rated">
      <span style={{ flexBasis: "100%" }}><StarMeter value={4.7} /> (4.7)</span>
      <span>Rated by 40+ Clients on Google</span>
    </p>
  );
  const slides = n > 1 ? [...pages, pages[0]] : pages;
  const current = n ? idx % n : 0;

  return (
    <section className="reviews wrap" id="reviews" aria-label="Reviews and feedback">
      <div className="section-head">
        <div>
          <h2>Reviews</h2>
          {rated}
        </div>
      </div>

      {n > 0 && (
        <div
          className="viewport"
          onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)} onTouchEnd={() => setTimeout(() => setPaused(false), 2500)}
        >
          <div className="track" onTransitionEnd={onEnd}
            style={{ transform: `translateX(-${idx * 100}%)`, transition: snap ? "none" : "transform 1.3s ease-in-out" }}>
            {slides.map((group, i) => (
              <div className="page" key={i} aria-hidden={i % n !== current} style={{ gridTemplateColumns: `repeat(${perView}, 1fr)` }}>
                {group.map((r) => (
                  <figure className="review glow" key={r.id} onPointerMove={glow} onPointerDown={glow}>
                    <Stars n={r.rating} />
                    <blockquote>{r.text}</blockquote>
                    <figcaption>
                      <span className="who"><b>{r.name}</b>{r.when && <small>{r.when}</small>}</span>
                      {r.sample && <i className="sample">Sample</i>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {n > 1 && (
        <div className="dots">
          {pages.map((_, i) => <button key={i} className={i === current ? "dot on" : "dot"} onClick={() => setIdx(i)} aria-label={`Show reviews ${i + 1}`} />)}
        </div>
      )}

      <div className="actions">
        <a className="btn" href={googleUrl} target="_blank" rel="noreferrer">Read all reviews on Google</a>
        <a className="btn quiet" href={feedback} target="_blank" rel="noreferrer">Send feedback on WhatsApp</a>
      </div>
    </section>
  );
}

// Accent panel that fills the right side of the Rooms row: rotating highlights plus quick links.
function SidePanel({ hostel, rooms, wa, map }) {
  const [i, setI] = useState(0);
  const [first, ...rest] = hostel.address.split(",");
  const slides = [
    rooms.length > 0 && { big: `From Rs ${Math.min(...rooms.map((r) => r.price)).toLocaleString("en-PK")}`, small: "per month" },
    hostel.included.length > 0 && { big: "Included in the rent", small: hostel.included.join(", ") },
    { big: first.trim(), small: rest.join(",").trim() },
  ].filter(Boolean);
  const cur = i % slides.length;

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => x + 1), 4500);
    return () => clearInterval(t);
  }, [slides.length]);

  return (
    <aside className="side" aria-label="Highlights and quick links">
      <div className="side-in">
        <div className="slides">
          {slides.map((s, k) => (
            <div key={k} className={k === cur ? "slide on" : "slide"} aria-hidden={k !== cur}>
              <strong>{s.big}</strong>
              <span>{s.small}</span>
            </div>
          ))}
        </div>
        <div className="sdots">
          {slides.map((_, k) => <button key={k} className={k === cur ? "sdot on" : "sdot"} onClick={() => setI(k)} aria-label={`Show highlight ${k + 1}`} />)}
        </div>
        <nav className="side-nav" aria-label="Quick links">
          <a href="#rooms">Rooms</a>
          <a href="#reviews">Reviews</a>
          <a href={map} target="_blank" rel="noreferrer">Location</a>
          <a href={telHref(hostel.phone)}>Call</a>
        </nav>
        <a className="btn light" href={wa} target="_blank" rel="noreferrer">Message on WhatsApp</a>
      </div>
    </aside>
  );
}

function Public() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(null);

  useEffect(() => {
    api("/hostel").then(setData).catch(() => setError("Could not load rooms. Please refresh the page."));
  }, []);

  if (error) return <p className="center-note">{error}</p>;
  if (!data) return <p className="center-note">Loading…</p>;

  const { settings: h, rooms, reviews = [] } = data;
  const canFilter = new Set(rooms.map((r) => r.type)).size > 1;
  const active = canFilter ? filter : "all";
  const shown = rooms.filter((r) => active === "all" || r.type === active);
  const wa = `https://wa.me/${h.whatsapp}?text=${encodeURIComponent(`Assalam o Alaikum, I’d like to ask about rooms at ${h.name}.`)}`;
  const map = h.mapUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${h.name} ${h.address}`)}`;
  const googleUrl = h.reviewsUrl || map;

  return (
    <>
      <header className="top end wrap">
        <a className="btn quiet sm" href={map} target="_blank" rel="noreferrer">Location</a>
        <a className="btn sm" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
      </header>

      <section className="intro wrap">
        <h1>{h.name}</h1>
        <p className="lead">{h.tagline}</p>
        <div className="actions">
          <a className="btn" href={wa} target="_blank" rel="noreferrer">Message on WhatsApp</a>
          <a className="btn quiet" href={telHref(h.phone)}>Call</a>
        </div>
        {h.included.length > 0 && <p className="included"><b>Included in the rent:</b> {h.included.join(", ")}.</p>}
      </section>

      <main className="wrap" id="rooms">
        <div className="section-head"><h2>Rooms</h2></div>
        {canFilter && (
          <div className="filters" role="group" aria-label="Filter rooms">
            {FILTERS.map(([v, label]) => (
              <button key={v} className={active === v ? "chip on" : "chip"} aria-pressed={active === v} onClick={() => setFilter(v)}>{label}</button>
            ))}
          </div>
        )}
        <div className="rooms-layout">
          <div>
            {shown.length === 0 && <p className="muted">No rooms are listed right now. Message us and we will help.</p>}
            <div className="grid">{shown.map((r) => <RoomCard key={r.id} room={r} hostel={h} onOpen={setOpen} />)}</div>
          </div>
          <SidePanel hostel={h} rooms={rooms} wa={wa} map={map} />
        </div>
      </main>

      <Reviews reviews={reviews} hostel={h} googleUrl={googleUrl} />

      <footer className="footer wrap">
        <p><b>{h.name}</b></p>
        <p className="addr">
          <svg className="pin" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" fill="currentColor" /><circle cx="12" cy="10" r="2.6" fill="#fff" /></svg>
          <span>{h.address}</span>
        </p>
        <p className="maplink"><a href={map} target="_blank" rel="noreferrer">Open in Google Maps</a></p>
        <p className="credit">Made by <b>Orvelix</b></p>
      </footer>

      <nav className="sticky-bar" aria-label="Contact">
        <a className="btn" href={wa} target="_blank" rel="noreferrer">WhatsApp</a>
        <a className="btn quiet" href={telHref(h.phone)}>Call</a>
      </nav>

      {open && <RoomModal room={open} hostel={h} onClose={() => setOpen(null)} />}
    </>
  );
}

export default function App() {
  return window.location.pathname.startsWith("/admin") ? <Admin /> : <Public />;
}
