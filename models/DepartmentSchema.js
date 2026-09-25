const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Department name is required!"],
  },
  description: {
    type: String,
    required: false,
  },
  type: {
    type: String,
    enum: ['hr', 'sales', 'followup', 'quality', 'upwork', 'marketing', 'development', 'surveillance', 'logistics']
  },
  manager: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: false,
  },
  employees: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  }],
});

const Department = mongoose.model("Department", departmentSchema);

module.exports = Department;
