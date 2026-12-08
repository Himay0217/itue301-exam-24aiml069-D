require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt   = require('bcrypt');
const Doctor   = require('./models/Doctor');
const User     = require('./models/User');

const doctors = [
  { name: 'Dr. Priya Sharma', specialization: 'General Physician', consultationFee: 500,  isAvailable: true  },
  { name: 'Dr. Rahul Mehta',  specialization: 'Cardiologist',      consultationFee: 1200, isAvailable: true  },
  { name: 'Dr. Anita Patel',  specialization: 'Dermatologist',     consultationFee: 800,  isAvailable: false }, // unavailable
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // ── Doctors ──────────────────────────────────────────────────────────────
    await Doctor.deleteMany();
    await Doctor.insertMany(doctors);
    console.log('✔ 3 doctors seeded (1 unavailable)');

    // ── Users ─────────────────────────────────────────────────────────────────
    // Remove only the seed accounts so other data is preserved
    await User.deleteMany({ email: { $in: ['patient@medislot.com', 'doctor@medislot.com'] } });

    const hash = async (pw) => bcrypt.hash(pw, 10);

    await User.create([
      {
        name:     'Alice Patient',
        email:    'patient@medislot.com',
        password: await hash('patient123'),
        phone:    '9876543210',
        role:     'patient',
      },
      {
        name:     'Dr. Rahul Mehta',        // doctor login account
        email:    'doctor@medislot.com',
        password: await hash('doctor123'),
        phone:    '9123456780',
        role:     'doctor',                 // set directly — register endpoint cannot do this
      },
    ]);
    console.log('✔ patient user  → patient@medislot.com / patient123');
    console.log('✔ doctor user   → doctor@medislot.com  / doctor123');

    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
})();
