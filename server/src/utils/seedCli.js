// npm run seed  -> creates the admin (if missing) and inserts sample data
require("dotenv").config();
const connectDB = require("../config/db");
const { seedAdmin, seedSampleData } = require("./seed");

(async () => {
  await connectDB();
  await seedAdmin();
  await seedSampleData();
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
