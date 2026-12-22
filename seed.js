require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');

const seedFaculty = async () => {
  try {
    await connectDB();

    const email = process.env.SEED_FACULTY_EMAIL || 'faculty@portal.edu';
    const password = process.env.SEED_FACULTY_PASSWORD || 'Faculty@123';
    const name = process.env.SEED_FACULTY_NAME || 'Dr. Faculty';

    const existing = await User.findOne({ email });
    if (existing) {
      console.log(`Faculty account already exists: ${existing.email} (role: ${existing.role})`);
    } else {
      const faculty = await User.create({
        name,
        email,
        password,
        role: 'faculty',
      });
      console.log(`Seeded faculty account: ${faculty.email} (role: ${faculty.role})`);
    }
  } catch (err) {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedFaculty();
