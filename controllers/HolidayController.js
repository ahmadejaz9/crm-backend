const Holiday = require("../models/HolidaySchema");
const mongoose = require("mongoose");

// Create a new holiday
exports.createHoliday = async (req, res) => {
  try {
    const { title, holidayDate } = req.body;

    // Parse holidayDate to ensure it's a valid date
    const parsedDate = new Date(holidayDate);
    if (isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        status: "failed",
        message: "Invalid date format.",
      });
    }

    // Create new holiday with Mongoose validation handling duplicates
    const holiday = new Holiday({
      title,
      holidayDate: parsedDate,
    });

    await holiday.save();
    res.status(201).json({
      status: "success",
      data: { holiday },
    });
  } catch (err) {
    // Check if the error is related to unique constraint violation
    if (err.code === 11000 && err.keyPattern.title) {
      return res.status(400).json({
        status: "failed",
        message: "Holiday with the same title already exists.",
      });
    }
    if (err.code === 11000 && err.keyPattern.holidayDate) {
      return res.status(400).json({
        status: "failed",
        message: "Holiday with the same date already exists.",
      });
    }
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all holidays
exports.getAllHolidays = async (req, res) => {
  try {
    const holidays = await Holiday.find();
    res.status(200).json({
      status: "success",
      results: holidays.length,
      data: { holidays },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get holiday by ID
exports.getHolidayById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid holiday ID" });
    }

    const holiday = await Holiday.findById(id);
    if (!holiday) {
      return res.status(404).json({ status: "failed", message: "Holiday not found" });
    }

    res.status(200).json({ status: "success", data: { holiday } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update a holiday
exports.updateHoliday = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, holidayDate } = req.body.holidayData;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid holiday ID" });
    }

    // Validate and convert holidayDate to a proper Date object
    const parsedDate = new Date(holidayDate);
    console.log(req.body);
    // if (isNaN(parsedDate.getTime())) {
    //   return res.status(400).json({
    //     status: "failed",
    //     message: "Invalid date format for holidayDate.",
    //   });
    // }

    // Check for existing holiday with the same title or date, excluding the current holiday
    const existingHoliday = await Holiday.findOne({
      _id: { $ne: id },
      $or: [{ title }, { holidayDate: parsedDate }],
    });

    if (existingHoliday) {
      return res.status(400).json({
        status: "failed",
        message: "Another holiday with the same title or date already exists.",
      });
    }

    const updatedHoliday = await Holiday.findByIdAndUpdate(
      id,
      {
        title,
        holidayDate: parsedDate,
      },
      { new: true, runValidators: true }
    );

    if (!updatedHoliday) {
      return res.status(404).json({ status: "failed", message: "Holiday not found" });
    }

    res.status(200).json({ status: "success", data: { holiday: updatedHoliday } });
  } catch (err) {
    // Check if the error is related to unique constraint violation
    if (err.code === 11000 && err.keyPattern.title) {
      return res.status(400).json({
        status: "failed",
        message: "Holiday with the same title already exists.",
      });
    }
    if (err.code === 11000 && err.keyPattern.holidayDate) {
      return res.status(400).json({
        status: "failed",
        message: "Holiday with the same date already exists.",
      });
    }
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete a holiday
exports.deleteHoliday = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid holiday ID" });
    }

    const holiday = await Holiday.findByIdAndDelete(id);
    if (!holiday) {
      return res.status(404).json({ status: "failed", message: "Holiday not found" });
    }

    res.status(200).json({ status: "success", message: "Holiday deleted successfully" });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};
