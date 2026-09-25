const mongoose = require("mongoose");

const dailyTrackingSchema = new mongoose.Schema({
  agent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "OnboardedProject",
    required: true,
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  trackerStatus: {
    type: String,
    enum: ["Off", "On", "Started", "Completed", "No Tracker", "Idle Agent"],
    required: true,
  },
  appointments: {
    type: Number,
    enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    required: true,
  },
  workingHours: {
    type: Number,
    required: true,
    min: 0,
    max: 9
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  isApproved: {
    type: Boolean,
    default: false,
  }
});

const DailyTracking = mongoose.model("DailyTracking", dailyTrackingSchema);

module.exports = DailyTracking;
