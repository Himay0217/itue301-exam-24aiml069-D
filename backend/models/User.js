const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: [true, 'Name is required'] },
    email:    { type: String, required: [true, 'Email is required'], unique: true, lowercase: true },
    password: { type: String, required: [true, 'Password is required'], select: false }, // never returned
    phone:    { type: String, match: [/^\d{10}$/, 'Phone must be exactly 10 digits'] },
    role:     { type: String, enum: ['patient', 'doctor', 'admin'], default: 'patient' },
  },
  { timestamps: true, collection: 'User' }   // exact collection name, no pluralising
);

module.exports = mongoose.model('User', userSchema);
