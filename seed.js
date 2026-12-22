require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');

const seedFaculty = async () => {
  try {
    await connectDB();

    const regNo = (process.env.SEED_FACULTY_REGNO || 'FAC001').toUpperCase();
    const password = process.env.SEED_FACULTY_PASSWORD || 'Faculty@123';
    const name = process.env.SEED_FACULTY_NAME || 'Dr. Faculty';

    const existing = await User.findOne({ regNo });
    if (existing) {
      console.log(`Faculty account already exists: ${existing.regNo} (role: ${existing.role})`);
    } else {
      const faculty = await User.create({
        name,
        regNo,
        password,
        role: 'faculty',
      });
      console.log(`Seeded faculty account: ${faculty.regNo} (role: ${faculty.role})`);
    }
  } catch (err) {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedFaculty();
