const mongoose = require("mongoose");

// Define the Holiday schema
const HolidaySchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    unique: true, // Ensure unique titles
  },
  holidayDate: {
    type: Date,
    required: true,
    unique: true, // Ensure unique dates
  },
  day: {
    type: String, // This will be set automatically based on the date
  },
});

// Pre-save middleware to set the day value based on the holidayDate
HolidaySchema.pre("save", function (next) {
  const holidayYear = this.holidayDate.getFullYear();
  const currentYear = new Date().getFullYear();

  // Check if the holiday date is within the current year
  if (holidayYear !== currentYear) {
    return next(new Error("Holidays can only be added for the current year."));
  }

  // Set the day based on the holidayDate
  const daysOfWeek = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  this.day = daysOfWeek[this.holidayDate.getDay()];
  next();
});

const Holiday = mongoose.model("Holiday", HolidaySchema);

module.exports = Holiday;
