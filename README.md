# Dimah Girls Hostel website (Satellite Town, Gujranwala)

React + Express, deployable on Vercel, with a free Upstash Redis database.

- Public site: `/`  (rooms, monthly rent, availability, WhatsApp and Call buttons)
- Owner admin: `/admin`  (list or hide rooms, change availability, add, edit, delete, upload photos, edit hostel details)

The two rooms, prices and the "included" list come from the details the owner gave. Edit them any time from `/admin`.
For an exact map pin, open Details in `/admin` and paste the hostel's Google Maps link.

## 1. Run locally
```bash
npm install
npm run dev
```
Site: http://localhost:5173  Admin: http://localhost:5173/admin  (local password: `admin123`)
Needs Node 18.11 or newer. Local data is saved in `server/data/db.json` (delete it to reset).

## 2. Deploy on Vercel with the free database
1. Push this folder to GitHub, then on vercel.com choose Add New, Project, import it, Deploy.
2. In the Vercel project open Storage (or Marketplace), add **Upstash Redis** on the free plan,
   and connect it to the project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
3. Open Settings, Environment Variables, and add:
   - `ADMIN_PASSWORD`: a strong password for the owner
   - `SESSION_SECRET`: any long random text
4. Redeploy. Open `https://your-project.vercel.app/admin` and log in.

Until step 2 is done the site still works with the sample rooms, but edits are not kept on Vercel.
The admin shows a yellow notice while the database is not connected.

## 3. Later: real domain
Buy the domain (for example from Namecheap), then in Vercel open Settings, Domains, add it and
follow the DNS instructions. No code changes. For a paying client, check Vercel's terms
(Hobby is non-commercial) or move to Vercel Pro, Netlify or Cloudflare Pages.

If you ran an earlier version of this project, delete `server/data` once so the new room types load.

## Reviews
The Reviews section drifts slowly and continuously across the page, and pauses while the mouse is over it. With reduced-motion turned on it becomes a swipeable row.
The six reviews that come with the project are labeled "Sample". Open `/admin`, Reviews, and replace them with
real reviews copied from the Google listing. In Details you can set the number of Google reviews (47)
and paste the Google reviews link so the "Read all reviews on Google" button opens the exact page.

## Room photos and details
Each room can have up to 6 photos (Rooms, Edit, Photos). The first photo is the cover. Guests tap a room card
to open a details window with a photo slider (swipe, arrows or dots), the full description, what is in the room,
what is included in the rent, and WhatsApp and Call buttons.

## Google rating
In `/admin`, Details, set the Google star rating (4.7) and the number of Google reviews (47). The Reviews heading
shows "Rated 4.7 Stars with 40+ reviews", rounding the count down to the nearest ten.

## Sample room images
`public/images/samples/` holds six illustrated placeholders (3 per room type) labeled "Sample illustration".
They are not photos of the real rooms. Replace them with real photos in `/admin` (Rooms, Edit, Photos) before launch.
