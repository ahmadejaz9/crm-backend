const Leave = require("../models/LeaveSchema");
const mongoose = require("mongoose");
const ApiFeatures = require("../utils/ApiFeatures");

// Create a new leave request
exports.createLeave = async (req, res) => {
  try {
    const { userId, leaveType, startDate, endDate, reason } = req.body;

    // Validate ObjectId references
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ status: "failed", message: "Invalid user ID" });
    }

    // Check for overlapping leave requests for the same user
    const overlappingLeaves = await Leave.find({
      userId,
      status: { $in: ["Pending", "Approved"] },
      $or: [
        { startDate: { $lte: new Date(endDate) }, endDate: { $gte: new Date(startDate) } }
      ]
    });

    if (overlappingLeaves.length > 0) {
      return res.status(400).json({
        status: "failed",
        message: "You already have a pending or approved leave request for these dates.",
      });
    }

    const leave = new Leave({
      userId: mongoose.Types.ObjectId(userId),
      leaveType,
      startDate,
      endDate,
      reason,
    });

    await leave.save();
    res.status(201).json({
      status: "success",
      data: { leave },
    });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all leave requests
exports.getAllLeaves = async (req, res) => {
  try {
    let query = { ...req.query };

    /* Deleting to get and count correct data, It will add later */
    delete query.page;
    delete query.limit;
    delete query.sort;
    delete query.fields;

    // Query for total users count (without pagination)
    const totalLeaves = await Leave.countDocuments(query);

    // Apply filtering, sortings, field limiting, and pagination
    const features = new ApiFeatures(Leave.find()
      .populate("userId", "firstName lastName email")
      .populate("approvedBy", "firstName lastName email"), req.query)
      .filter()
      .sort()
      .LimitFields()
      .Paginate();

    // Execute the query 
    const leaves = await features.query;
    // Return the total count and paginated results

    res.status(200).json({
      status: "success",
      total: totalLeaves,
      data: { leaves },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get leave requests by user ID
exports.getLeavesByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ status: "failed", message: "Invalid user ID" });
    }

    const leaves = await Leave.find({ userId: userId })
      .populate("userId", "firstName lastName email")
      .populate("approvedBy", "firstName lastName email");

    if (leaves.length === 0) {
      return res.status(404).json({ status: "failed", message: "No leave records found for this user" });
    }

    res.status(200).json({ status: "success", data: { leaves } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get a single leave request by ID
exports.getLeaveById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid leave ID" });
    }

    const leave = await Leave.findById(id)
      .populate("userId", "firstName lastName email")
      .populate("approvedBy", "firstName lastName email");

    if (!leave) {
      return res.status(404).json({ status: "success", message: "Leave record not found" });
    }

    res.status(200).json({ status: "success", data: { leave } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update a leave request by ID
exports.updateLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { leaveType, startDate, endDate, reason, status, approvedBy } = req.body;

    // Validate ObjectId references
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid leave ID" });
    }

    if (approvedBy && !mongoose.Types.ObjectId.isValid(approvedBy)) {
      return res.status(400).json({ status: "failed", message: "Invalid approvedBy ID" });
    }

    // Check if there are overlapping leaves for the same user
    const leaveToUpdate = await Leave.findById(id);

    if (!leaveToUpdate) {
      return res.status(404).json({ status: "failed", message: "Leave record not found" });
    }

    const overlappingLeaves = await Leave.find({
      userId: leaveToUpdate.userId,
      status: { $in: ["Pending", "Approved"] },
      _id: { $ne: id }, // Exclude the current leave being updated
      $or: [
        { startDate: { $lte: new Date(endDate) }, endDate: { $gte: new Date(startDate) } }
      ]
    });

    if (overlappingLeaves.length > 0) {
      return res.status(400).json({
        status: "failed",
        message: "Cannot update leave to overlap with another leave request that is pending or approved.",
      });
    }

    // Proceed to update leave request if no overlap found
    const leave = await Leave.findByIdAndUpdate(
      id,
      {
        leaveType,
        startDate,
        endDate,
        reason,
        status,
        approvedBy: approvedBy ? mongoose.Types.ObjectId(approvedBy) : null,
      },
      { new: true, runValidators: true }
    );

    if (!leave) {
      return res.status(404).json({ status: "failed", message: "Leave record not found" });
    }

    res.status(200).json({ status: "success", data: { leave } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Approve a leave request
exports.approveLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { approvedBy } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid leave ID" });
    }

    if (!mongoose.Types.ObjectId.isValid(approvedBy)) {
      return res.status(400).json({ status: "failed", message: "Invalid approvedBy ID" });
    }

    const leave = await Leave.findByIdAndUpdate(
      id,
      { status: "Approved", approvedBy: mongoose.Types.ObjectId(approvedBy) },
      { new: true }
    );

    if (!leave) {
      return res.status(404).json({ status: "failed", message: "Leave record not found" });
    }

    res.status(200).json({ status: "success", data: { leave } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Reject a leave request
exports.rejectLeave = async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectedBy } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid leave ID" });
    }

    if (!mongoose.Types.ObjectId.isValid(rejectedBy)) {
      return res.status(400).json({ status: "failed", message: "Invalid rejectedBy ID" });
    }

    const leave = await Leave.findByIdAndUpdate(
      id,
      { status: "Rejected", rejectedBy: mongoose.Types.ObjectId(rejectedBy) },
      { new: true }
    );

    if (!leave) {
      return res.status(404).json({ status: "failed", message: "Leave record not found" });
    }

    res.status(200).json({ status: "success", data: { leave } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete a leave request by ID
exports.deleteLeave = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid leave ID" });
    }

    const leave = await Leave.findByIdAndDelete(id);
    if (!leave) {
      return res.status(404).json({ status: "failed", message: "Leave record not found" });
    }

    res.status(200).json({ status: "success", message: "Leave record deleted successfully" });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};
