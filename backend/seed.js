require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');

const FACULTY_SEEDS = [
  {
    name: process.env.SEED_FACULTY_NAME || 'Dr. Faculty',
    regNo: (process.env.SEED_FACULTY_REGNO || 'FAC001').toUpperCase(),
    password: process.env.SEED_FACULTY_PASSWORD || 'Faculty@123',
    subject: 'Backend Development Fundamentals',
  },
  {
    name: 'Prof. Kushagra Bande',
    regNo: 'FAC002',
    password: 'Faculty@123',
    subject: 'Advanced Data Structures',
  },
  {
    name: 'Prof. Chaitanya Kumar',
    regNo: 'FAC003',
    password: 'Faculty@123',
    subject: 'Yoga',
  },
];

const seedFaculty = async () => {
  try {
    await connectDB();

    for (const item of FACULTY_SEEDS) {
      const existing = await User.findOne({ regNo: item.regNo });
      if (existing) {
        if (!existing.subject && item.subject) {
          existing.subject = item.subject;
          await existing.save();
        }
        console.log(`Faculty exists: ${existing.regNo} (${existing.subject || 'No subject'})`);
      } else {
        const faculty = await User.create({
          ...item,
          role: 'faculty',
        });
        console.log(`Seeded faculty: ${faculty.regNo} (${faculty.subject})`);
      }
    }
  } catch (err) {
    console.error(`Seed failed: ${err.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedFaculty();
