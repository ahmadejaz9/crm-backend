const mongoose = require("mongoose");

const designationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Designation title is required!"], 
  },
  description: {
    type: String,
    required: false,
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Department",
    required: [true, "Department reference is required!"],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const Designation = mongoose.model("Designation", designationSchema);

module.exports = Designation;