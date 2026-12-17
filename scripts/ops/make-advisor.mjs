// Gives an existing account the advisor role (staff sign up first, then run this on the server).
//   node scripts/ops/make-advisor.mjs name@sttravels.co.nz
import { DatabaseSync } from "node:sqlite";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !email.includes("@")) {
  console.error("Usage: node scripts/ops/make-advisor.mjs <email>");
  process.exit(1);
}
const db = new DatabaseSync(process.env.DATABASE_PATH ?? ".data/trip-hub.db");
const { changes } = db.prepare("UPDATE users SET role = 'advisor' WHERE lower(email) = ?").run(email);
db.close();
if (!changes) {
  console.error(`No account found for ${email}. Ask them to create one at /signup first.`);
  process.exit(1);
}
console.log(`${email} is now an advisor.`);
