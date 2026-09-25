const mongoose = require("mongoose");
const User = require("../models/UsersSchema");

const attendanceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    date: {
      type: Date,
      index: true,
      required: [true, "Date is required!"],
    },
    punches: [
      {
        type: {
          type: String,
          enum: ["in", "out"],
          required: [true, "Punch type (in/out) is required!"],
        },
        time: {
          type: Date,
          required: [true, "Punch time is required!"],
        },
      },
    ],
    breaks: {
      type: Number,
      default: 0,
    },
    totalHours: {
      type: Number,
      default: 0,
    },
    overtime: {
      type: Number,
      default: 0,
    },
    weeklyTotalHours: {
      type: Number,
      default: 0,
    },
    monthlyTotalHours: {
      type: Number,
      default: 0,
    },
    monthlyOvertime: {
      type: Number,
      default: 0,
    },
    late: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Helper function to convert minutes to HH:MM format
function convertMinutesToHoursAndMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = Math.floor(minutes % 60);
  return `${hours.toString().padStart(2, "0")}:${remainingMinutes
    .toString()
    .padStart(2, "0")}`;
}

// Calculate total work minutes, breaks, and overtime
attendanceSchema.methods.calculateTimes = async function () {
  if (this.punches.length === 0) return;
      
  let totalWorkMinutes = 0;
  let totalBreakMinutes = 0;
  let punchInTime;
  let punchOutTime;

  // Calculate total work and break minutes
  for (let i = 0; i < this.punches.length; i++) {
    const { type, time } = this.punches[i];

    if (type === "in") {
      // Calculate break time before the next punch-in
      if (punchOutTime) {
        const breakMinutes = (time - punchOutTime) / 60000; // Convert milliseconds to minutes
        totalBreakMinutes += Math.max(0, breakMinutes); // Add only positive break times
        punchOutTime = null; // Reset punchOutTime
      }
      punchInTime = time;
    } else if (type === "out" && punchInTime) {
      // Calculate work time for this in/out pair
      punchOutTime = time;
      if (punchOutTime > punchInTime) {
        const workMinutes = (punchOutTime - punchInTime) / 60000; // Convert milliseconds to minutes
        totalWorkMinutes += workMinutes;
      }
      punchInTime = null; // Reset punchInTime for the next pair
    }
  }

   // Set daily totals
   this.totalHours = totalWorkMinutes; // Total work time in minutes
   this.breaks = totalBreakMinutes; // Total break time in minutes

  // Await the calculation of weekly and monthly totals
  await this.updateWeeklyAndMonthlyTotals();
};

// Calculate weekly and monthly total hours and monthly overtime
attendanceSchema.methods.updateWeeklyAndMonthlyTotals = async function () {
  const startOfWeek = new Date(this.date);
  startOfWeek.setDate(this.date.getDate() - this.date.getDay()); // Start of the week (Sunday)

  const startOfMonth = new Date(this.date.getFullYear(), this.date.getMonth(), 1); // Start of the month

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6); // End of the week (Saturday)

  const endOfMonth = new Date(this.date.getFullYear(), this.date.getMonth() + 1, 0); // End of the month

  // Fetch all attendance records for the user for the current week
  const weeklyRecords = await mongoose.model("Attendance").find({
    user: this.user,
    date: {
      $gte: startOfWeek,
      $lte: endOfWeek,
    },
  });

  // Fetch all attendance records for the user for the current month
  const monthlyRecords = await mongoose.model("Attendance").find({
    user: this.user,
    date: {
      $gte: startOfMonth,
      $lte: endOfMonth,
    },
  });

  // Calculate weekly total hours
  let weeklyTotalMinutes = 0;
  for (const record of weeklyRecords) {
    weeklyTotalMinutes += record.totalHours || 0;
  }
  this.weeklyTotalHours = weeklyTotalMinutes;

  // Calculate monthly total hours and overtime
  let monthlyTotalMinutes = 0;
  let monthlyOvertimeMinutes = 0;
  for (const record of monthlyRecords) {
    monthlyTotalMinutes += record.totalHours || 0;
    monthlyOvertimeMinutes += record.overtime || 0;
  }
  this.monthlyTotalHours = monthlyTotalMinutes;
  this.monthlyOvertime = monthlyOvertimeMinutes;
};

// Pre-save hook to adjust attendance date and calculate times
attendanceSchema.pre("save", async function (next) {
  // this.date = adjustDateForShift(this.date);
  await this.calculateTimes();
  next();
});

// Post-save hook to update user's attendance array
attendanceSchema.post("save", async function (doc) {
  try {
    await User.findByIdAndUpdate(
      doc.user,
      { $push: { attendance: doc._id } },
      { new: true, useFindAndModify: false }
    );
  } catch (err) {
    console.error("Error updating user with attendance:", err);
  }
});

// Convert the hours to a readable format before sending the response
attendanceSchema.methods.getFormattedTimes = function () {
  // Ensure formatted times are retrieved only after calculations
  return {
    totalHours: convertMinutesToHoursAndMinutes(this.totalHours),
    overtime: convertMinutesToHoursAndMinutes(this.overtime),
    weeklyTotalHours: convertMinutesToHoursAndMinutes(this.weeklyTotalHours),
    monthlyTotalHours: convertMinutesToHoursAndMinutes(this.monthlyTotalHours),
    monthlyOvertime: convertMinutesToHoursAndMinutes(this.monthlyOvertime),
  };
};

attendanceSchema.set("toJSON", { virtuals: true });
attendanceSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Attendance", attendanceSchema);