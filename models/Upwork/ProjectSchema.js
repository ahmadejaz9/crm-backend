const mongoose = require("mongoose");
const onboardedProjectSchema = new mongoose.Schema({
    bidding: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bidding",
      required: true,
    },
    clientName: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["Ended", "Active", "Paused"],
      default: "Active",
    },
    agent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", 
    },
    dialerProvided: {
      type: String,
      required: false,
    },
    contactMedium: {
      type: String,
      required: false, 
    },
    workingDays: {
      type: Number,
      enum: [5, 6], 
      default: 5,
    },
    workingTime: {
      type: String,
      required: false,
    },
    ratePerHour: {
      type: Number,
      required: false,
    },
  });
  
  const OnboardedProject = mongoose.model(
    "OnboardedProject",
    onboardedProjectSchema
  );
  
  module.exports = OnboardedProject;
  