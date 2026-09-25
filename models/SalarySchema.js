// models/SalarySchema.js
const mongoose = require("mongoose");

const SalarySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  basicPay: {
    type: Number,
    required: true,
    default: 0,
  },
  overtimePay: {
    type: Number,
    default: 0,
  },
  deductions: {
    type: Number,
    default: 0,
  },
  bonuses: {
    type: Number,
    default: 0,
  },
  netPay: {
    type: Number,
    required: true,
    default: 0,
  },
  salaryMonth: {
    type: Number, // 1-12 for January-December
    required: true,
  },
  salaryYear: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: ["Pending", "Paid"],
    default: "Pending",
  },
  paymentDate: {
    type: Date,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Salary", SalarySchema);
