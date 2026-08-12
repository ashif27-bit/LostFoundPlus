require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  const email = "admin@lostfoundplus.com";
  const exists = await User.findOne({ email });

  if (exists) {
    console.log("Admin already exists:", email);
    process.exit(0);
  }

  const password = await bcrypt.hash("Admin@123", 10);
  await User.create({
    name: "System Admin",
    email,
    password,
    role: "admin"
  });

  console.log("Admin created");
  console.log("Email: admin@lostfoundplus.com");
  console.log("Password: Admin@123");
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
