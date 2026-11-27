import "dotenv/config";
import app from "./app.js";

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
  if (!process.env.ADMIN_PASSWORD) console.log('No ADMIN_PASSWORD set: admin password is "admin123" (local only).');
});
