// Starting data, loaded once on first run. After that, everything is edited in /admin.
export const settings = {
  name: "Dimah Girls Hostel",
  tagline: "A safe, quiet and comfortable place to stay for students and working women in Satellite Town, Gujranwala.",
  phone: "+92 301 3184957",
  whatsapp: "923013184957", // digits only, with country code
  address: "Satellite Town, Gujranwala, Punjab",
  mapUrl: "", // optional: paste the hostel's Google Maps pin link in /admin
  reviewCount: 47, // number of Google reviews
  rating: 4.7, // Google star rating
  reviewsUrl: "", // optional: paste the Google reviews link in /admin
  included: ["Free Wi-Fi", "Electricity", "Kitchen", "and more"],
  updatedAt: new Date().toISOString(),
};

const room = (id, name, type, beds, price, availability, description, amenities, photo, order) => ({
  id, name, type, beds, price, availability, listed: true, photos: Array.isArray(photo) ? photo : photo ? [photo] : [], description, amenities, order,
});

export const rooms = [
  room("shared-bed", "Shared room with bed", "shared", 3, 10000, "available", "A bed of your own in a shared room.", ["Bed", "Ceiling fan", "Cupboard"], ["/images/shared-room.jpg", "/images/samples/bed-1.svg", "/images/samples/bed-2.svg", "/images/samples/bed-3.svg"], 1),
  room("shared-mattress", "Shared room with mattress", "shared", 3, 7000, "available", "A mattress in a shared room. Our lowest-cost option.", ["Mattress", "Ceiling fan", "Cupboard"], ["/images/samples/mattress-1.svg", "/images/samples/mattress-2.svg", "/images/samples/mattress-3.svg"], 2),
];

// SAMPLE reviews so the section can be previewed. They are labeled "Sample" on the site.
// Replace them from /admin (Reviews tab) with real reviews copied from Google.
const review = (id, name, rating, text, when, order) => ({ id, name, rating, text, when, order, sample: true });

export const reviews = [
  review("r1", "Resident", 5, "Rent is affordable and Wi-Fi and electricity are included, so there are no surprise bills.", "2 months ago", 1),
  review("r2", "Student", 5, "The location in Satellite Town is easy to reach and the room is kept clean.", "3 months ago", 2),
  review("r3", "Working professional", 5, "Having a kitchen to use makes a big difference. I can cook my own meals.", "4 months ago", 3),
  review("r4", "Resident", 4, "A quiet environment and friendly roommates. Good for studying.", "5 months ago", 4),
  review("r5", "Student", 5, "Good value for the price, and the owner replies quickly on WhatsApp.", "6 months ago", 5),
  review("r6", "Resident", 5, "Comfortable beds and I feel safe staying here.", "7 months ago", 6),
];
