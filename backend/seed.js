require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

const doctors = [
  { name: 'Dr. Priya Sharma',   specialization: 'General Physician', consultationFee: 500,  isAvailable: true  },
  { name: 'Dr. Rahul Mehta',    specialization: 'Cardiologist',       consultationFee: 1200, isAvailable: true  },
  { name: 'Dr. Anita Patel',    specialization: 'Dermatologist',      consultationFee: 800,  isAvailable: false }, // unavailable
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Doctor.deleteMany();
  await Doctor.insertMany(doctors);
  console.log('Doctors seeded!');
  process.exit();
})();
