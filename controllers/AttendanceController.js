const Attendance = require("../models/AttendanceSchema");
const mongoose = require("mongoose");
const ApiFeatures = require("../utils/ApiFeatures");
const User = require("../models/UsersSchema");
const { timeZone, attendancePenaltyTime } = require("../utils/settings");

// Create a new attendance record
exports.createAttendance = async (req, res) => {
  try {
    const { user, date, punches, breaks, overtime } = req.body;
    const attendance = new Attendance({
      user,
      date: adjustDateForShift(date),
      punches,
      breaks,
      overtime,
    });
    await attendance.save();
    res.status(201).json({
      status: "success",
      data: { attendance },
    });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all attendance records// Get all attendance records
exports.getAllAttendances = async (req, res) => {
  try {
    // Initialize the query to fetch Attendance data
    let query = Attendance.find().populate('user', 'firstName lastName email image department');

    // Apply ApiFeatures class for filtering, sorting, field limiting, and pagination
    const features = new ApiFeatures(query, req.query)
      .filter()
      .sort()
      .LimitFields()
      .Paginate();

    // Execute the query
    const attendance = await features.query;

    res.status(200).json({
      status: 'success',
      results: attendance.length,
      data: { attendance },
    });
  } catch (err) {
    res.status(500).json({ status: 'failed', message: err.message });
  }
};
// Get attendance records by user ID
// exports.getAttendancesByUserId = async (req, res) => {
//   try {
//     const { userId } = req.params;
//     const query = { user: req.params.userId, ...req.query };

//     delete query.page;
//     delete query.limit;

//     // Get the total count before applying pagination
//     const total = await Attendance.countDocuments(query);

//     if (!mongoose.Types.ObjectId.isValid(userId)) {
//       return res
//         .status(400)
//         .json({ status: "failed", message: "Invalid user ID" });
//     }
//     const attendancesQuery = Attendance.find(query).populate(
//       "user",
//       "firstName lastName email"
//     );

//     const attendanceFeature = new ApiFeatures(attendancesQuery, req.query)
//       .filter()
//       .sort()
//       .LimitFields()
//       .Paginate();

//     const attendances = await attendanceFeature.query;

//     if (attendances.length === 0) {
//       return res
//         .status(404)
//         .json({ status: "failed", message: "No attendance records found for this user" });
//     }
//     res.status(200).json({ status: "success", total, data: { attendances } });
//   } catch (err) {
//     res.status(500).json({ status: "failed", message: err.message });
//   }
// };

exports.getAttendancesByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid user ID" });
    }
    const attendances = await Attendance.find({ user: userId }).populate(
      "user",
      "firstName lastName email"
    );
    if (attendances.length === 0) {
      return res
        .status(404)
        .json({ status: "failed", message: "No attendance records found for this user" });
    }
    res.status(200).json({ status: "success", data: { attendances } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get a single attendance record by ID
exports.getAttendanceById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid attendance ID" });
    }
    const attendance = await Attendance.findById(id).populate(
      "user",
      "firstName lastName email"
    );
    if (!attendance) {
      return res
        .status(404)
        .json({ status: "failed", message: "Attendance record not found" });
    }
    res.status(200).json({ status: "success", data: { attendance } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update an attendance record by ID
exports.updateAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid attendance ID" });
    }
    const { user, date, punches, breaks, overtime } = req.body;
    const attendance = await Attendance.findByIdAndUpdate(
      id,
      { user, date: adjustDateForShift(date), punches, breaks, overtime },
      { new: true, runValidators: true }
    );
    if (!attendance) {
      return res
        .status(404)
        .json({ status: "failed", message: "Attendance record not found" });
    }
    res.status(200).json({ status: "success", data: { attendance } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete an attendance record by ID
exports.deleteAttendance = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid attendance ID" });
    }
    const attendance = await Attendance.findByIdAndDelete(id);
    if (!attendance) {
      return res
        .status(404)
        .json({ status: "failed", message: "Attendance record not found" });
    }
    res.status(200).json({
      status: "success",
      message: "Attendance record deleted successfully",
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Punch in
exports.punchIn = async (req, res) => {
  try {
    const { userId } = req.body;
    const currentTime = new Date();

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid user ID" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ status: "failed", message: "User not found" });
    }

    if (!user.startTime || !user.endTime) {
      return res
        .status(404)
        .json({ status: "failed", message: "Working hours not set" });
    }

    // Check if current time is past midnight but before startTime
    const startTime = new Date(currentTime);
    startTime.setUTCHours(user.startTime.getUTCHours(), user.startTime.getUTCMinutes(), 0, 0);

    // Adjust current time to previous day if it's after midnight but before the start time
    if (currentTime < startTime) {
      startTime.setUTCDate(startTime.getUTCDate() - 1);
    }

    let endTime = new Date(startTime);
    endTime.setUTCHours(user.endTime.getUTCHours(), user.endTime.getUTCMinutes(), 0, 0);

    // If endTime is before startTime
    const timeDifference = endTime - startTime;

    if (timeDifference < 0) {
      // Adjust endTime to the next day
      endTime.setUTCDate(endTime.getUTCDate() + 1);
    }

    if (currentTime < startTime || currentTime > endTime) {
      const options = { timeZone, hour: '2-digit', minute: '2-digit' };
      return res.status(400).json({
        status: 'fail',
        message: `Shift will start at: ${user.startTime.toLocaleTimeString('en-US', options)}`
      })
    }

    let attendance = await Attendance.findOne({ user: userId, date: startTime });

    if (!attendance) {
      const isLate = (currentTime - startTime) > attendancePenaltyTime;

      attendance = new Attendance({
        user: userId,
        date: startTime,
        punches: [{ type: "in", time: currentTime }],
        late: isLate,
      });
    } else {
      const lastPunch = attendance.punches[attendance.punches.length - 1];

      if (lastPunch && lastPunch.type === "in") {
        return res
          .status(400)
          .json({ status: "failed", message: "Already punched in" });
      }

      attendance.punches.push({ type: "in", time: currentTime });
    }

    const response = await attendance.save();

    res.status(200).json({
      status: "success",
      message: "Punched In",
      data: { attendance: response }
    });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Punch out
exports.punchOut = async (req, res) => {
  try {
    const { userId } = req.body;
    let currentTime = new Date();

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid user ID" });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res
        .status(404)
        .json({ status: "failed", message: "User not found" });
    }

    if (!user.startTime || !user.endTime) {
      return res
        .status(404)
        .json({ status: "failed", message: "Working hours not set" });
    }

    // Check if current time is past midnight but before startTime
    const startTime = new Date(currentTime);
    startTime.setUTCHours(user.startTime.getUTCHours(), user.startTime.getUTCMinutes(), 0, 0);

    // Adjust current time to previous day if it's after midnight but before the start time
    if (currentTime < startTime) {
      startTime.setUTCDate(startTime.getUTCDate() - 1);
    }

    let endTime = new Date(startTime);
    endTime.setUTCHours(user.endTime.getUTCHours(), user.endTime.getUTCMinutes(), 0, 0);

    // If endTime is before startTime
    const timeDifference = endTime - startTime;

    if (timeDifference < 0) {
      // Adjust endTime to the next day
      endTime.setUTCDate(endTime.getUTCDate() + 1);
    }

    const cutoffTime = new Date(endTime)
    cutoffTime.setUTCHours(cutoffTime.getUTCHours() + 1);

    if (currentTime < cutoffTime && currentTime > endTime) {
      currentTime = endTime;
    }

    if (currentTime < startTime || currentTime > cutoffTime) {
      const options = { timeZone, hour: '2-digit', minute: '2-digit' };
      return res.status(400).json({
        status: 'fail',
        message: `Shift End At ${user.endTime.toLocaleTimeString('en-US', options)}`
      });
    }

    let attendance = await Attendance.findOne({ user: userId, date: startTime });
    if (!attendance) {
      return res
        .status(404)
        .json({ status: "failed", message: "No attendance record found for today." });
    }

    const lastPunch = attendance.punches[attendance.punches.length - 1];
    if (lastPunch && lastPunch.type === "out") {
      return res
        .status(400)
        .json({ status: "failed", message: "Already punched out" });
    }

    attendance.punches.push({ type: "out", time: currentTime });
    await attendance.save();
    res.status(200).json({ status: "success", data: { attendance } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

function adjustDateForShift(date) {
  const adjustedDate = new Date(date);

  const cutoffTime = new Date(
    Date.UTC(
      adjustedDate.getUTCFullYear(),
      adjustedDate.getUTCMonth(),
      adjustedDate.getUTCDate(),
      4, 0, 0)
  );

  // If time is >= 9 AM PKT (4 AM UTC), move to next day
  if (adjustedDate >= cutoffTime) {
    adjustedDate.setUTCDate(adjustedDate.getUTCDate() + 1);
  }

  // Day ends at 4AM UTC (9 AM PKT)
  adjustedDate.setUTCHours(4, 0, 0, 0);
  return adjustedDate;
}