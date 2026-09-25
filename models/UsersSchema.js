// src/models/UsersSchema.js

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const experienceSchema = new mongoose.Schema({
  companyName: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    required: true,
  },
  jobPosition: {
    type: String,
    required: true,
  },
  periodFrom: {
    type: Date,
    required: true,
  },
  periodTo: {
    type: Date,
    required: false,
  },
});

const documentSchema = new mongoose.Schema({
  resume: {
    url: {
      type: String,
    },
    public_id: {
      type: String,
    },
  },
  cnic: {
    url: {
      type: String,
    },
    public_id: {
      type: String,
    },
  },
  expLetter: {
    url: {
      type: String,
    },
    public_id: {
      type: String,
    },
  },
  degree: {
    url: {
      type: String,
    },
    public_id: {
      type: String,
    },
  },
});

const userSchema = new mongoose.Schema({
  firstName: {
    type: String,
  },
  lastName: {
    type: String,
  },
  email: {
    type: String,
    unique: [true, "Email already exists!"],
    validate: {
      validator: function (v) {
        return /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/.test(v);
      },
      message: "Please enter a valid email address",
    },
  },
  password: {
    type: String,
    required: [true, "Password is required!"],
    minLength: [8, "Password must have at least 8 characters!"],
  },
  role: {
    type: String,
    enum: ["admin", "manager", "hr", "supervisor", "employee"],
    default: "employee",
  },
  status: {
    type: String,
    enum: ["active", "disabled"],
    default: "active",
  },
  gender: {
    type: String,
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Department",
    required: false,
  },
  position: {
    type: String,
    required: false,
  },
  salary: {
    type: Number,
    required: false,
  },
  dateOfJoining: {
    type: Date,
    required: false,
  },
  dateOfBirth: {
    type: Date,
    required: false,
  },
  address: {
    type: String,
    required: false,
  },
  phone: {
    type: String,
    required: false,
  },
  designation: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Designation",
    required: false,
  },
  emergencyContact: {
    type: String,
    required: false,
  },
  leaves: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Leave",
    },
  ],
  zipCode: {
    type: String,
  },
  attendance: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Attendance",
    },
  ],
  performanceReviews: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PerformanceReview",
    },
  ],
  image: {
    type: String,
    required: false,
  },
  imageId: {
    type: String,
    required: false,
  },
  experience: [experienceSchema],
  education: [
    {
      institution: {
        type: String,
        required: true,
      },
      subject: {
        type: String,
        required: true,
      },
      startingDate: {
        type: Date,
        required: true,
      },
      completeDate: {
        type: Date,
        required: false,
      },
      degree: {
        type: String,
        required: true,
      },
      grade: {
        type: String,
        required: false,
      },
    },
  ],
  employeeId: {
    type: String,
    unique: true,
  },
  documents: [documentSchema],
  // Salary-related fields added to remove dependency on designation
  baseSalary: {
    type: Number,
    default: 0,
  },
  overtimeRate: {
    type: Number,
    default: 0,
  },
  leaveDeductionRate: {
    type: Number,
    default: 0,
  },
  expectedWorkHours: {
    type: Number,
    default: 160, // Default monthly work hours
  },
  weeklyOffDays: {
    type: Number,
    enum: [1, 2],
    default: 1,
  },
  startTime: {
    type: Date,
    default: () => {
      const date = new Date();
      date.setUTCHours(13, 0, 0, 0); // 6 PM for GMT +5
      return date;
    },
    required: [true, "Shift start time required"],
  },
  endTime: {
    type: Date,
    default: () => {
      const date = new Date();
      date.setUTCHours(23, 0, 0, 0); // 4 AM for GMT +5
      return date;
    },
    required: [true, "Shift end time required"],
  },
  // Upwork Department Role
  upworkRole: {
    type: String,
    enum: ["manager", "floor manager", "agent", "bidder"],
    required: false,
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date
});

const User = mongoose.model("User", userSchema);

module.exports = User;
