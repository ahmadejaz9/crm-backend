const DailyTracking = require("../../models/Upwork/DailyTrackingSchema");
const User = require("../../models/UsersSchema");
const mongoose = require("mongoose");

// Create a new tracking record
exports.createDailyTracking = async (req, res) => {
  try {
    const { agent, project, trackerStatus, appointments, workingHours, date } = req.body;
    console.log(req.body)
    // Validate required fields
    if (!agent || !project || !trackerStatus || !appointments || !workingHours) {
      return res.status(400).json({
        status: "failed",
        message:
          "Agent, Project, Tracker Status, Appointments, and Working Hours are required.",
      });
    }
    if (agent && !mongoose.Types.ObjectId.isValid(agent)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid Agent ID" });
    }
    if (project && !mongoose.Types.ObjectId.isValid(project)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid Project ID" });
    }

    // Set the date to start of the day if provided, otherwise use current date
    const trackingDate = date ? new Date(date) : new Date();
    trackingDate.setHours(0, 0, 0, 0);

    // Create the tracking record
    const tracking = await DailyTracking.create({
      agent: mongoose.Types.ObjectId(agent),
      project: mongoose.Types.ObjectId(project),
      trackerStatus,
      appointments,
      workingHours: workingHours,
      date: trackingDate,
    });

    res.status(201).json({
      status: "success",
      message: "Daily tracking record created successfully",
      data: tracking,
    });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Get all tracking records 
exports.getDailyTrackings = async (req, res) => {
  try {
    const { projectId, agentId, date } = req.query;
    const currentUser = req.user; 

    // Build query filters
    const filters = {};
    
    // If user is not a manager, they can only see their own tracking records
    if (currentUser.upworkRole == "bidder" || currentUser.upworkRole == "agent") {
      filters.agent = currentUser._id;
    } else {
      // For managers, apply optional agentId filter if provided
      if (agentId) filters.agent = agentId;
    }
    
    if (projectId) filters.project = projectId;

    // If date is provided, filter records for that specific date
    if (date) {
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      
      filters.createdAt = {
        $gte: startDate,
        $lte: endDate
      };
    }

    const trackings = await DailyTracking.find(filters)
      .populate({
        path: "project",
        select: "projectName clientName"
      })
      .populate({
        path: "agent",
        select: "firstName lastName email"
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: "success",
      results: trackings.length,
      data: { trackings }
    });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Get a single tracking record by ID
exports.getDailyTrackingById = async (req, res) => {
  try {
    const { trackingId } = req.params;

    const tracking = await DailyTracking.findById(trackingId)
      .populate("agent", "firstName lastName email")
      .populate("project", "clientName status");

    if (!tracking) {
      return res
        .status(404)
        .json({ status: "failed", message: "Tracking record not found." });
    }

    res.status(200).json({
      status: "success",
      data: tracking,
    });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Update a tracking record
exports.updateDailyTracking = async (req, res) => {
  try {
    const { trackingId } = req.params;
    const { agent, trackerStatus, appointments, isApproved, workingHours } = req.body;

    const updatedTracking = await DailyTracking.findByIdAndUpdate(
      trackingId,
      { agent, trackerStatus, appointments, isApproved, workingHours },
      { new: true, runValidators: true }
    );

    if (!updatedTracking) {
      return res
        .status(404)
        .json({ status: "failed", message: "Tracking record not found." });
    }

    res.status(200).json({
      status: "success",
      message: "Tracking record updated successfully",
      data: updatedTracking,
    });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Approve a tracking record
exports.approveDailyTracking = async (req, res) => {
  try {
    const { trackingId } = req.params;
    const { approverId } = req.body;

    const tracking = await DailyTracking.findById(trackingId);
    if (!tracking) {
      return res
        .status(404)
        .json({ status: "failed", message: "Tracking record not found." });
    }

    // Check if the approver is allowed to approve
    const approver = await User.findById(approverId);
    if (
      !approver ||
      !["Floor Manager", "Manager", "Bidder"].includes(approver.globalRole)
    ) {
      return res
        .status(403)
        .json({
          status: "failed",
          message: "User is not authorized to approve.",
        });
    }

    // Approve the tracking record
    tracking.isApproved = true;
    tracking.approvedBy = approverId;
    await tracking.save();

    res.status(200).json({
      status: "success",
      message: "Tracking record approved successfully",
      data: tracking,
    });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Delete a tracking record
exports.deleteDailyTracking = async (req, res) => {
  try {
    const { trackingId } = req.params;

    const deletedTracking = await DailyTracking.findByIdAndDelete(trackingId);

    if (!deletedTracking) {
      return res
        .status(404)
        .json({ status: "failed", message: "Tracking record not found." });
    }

    res.status(200).json({
      status: "success",
      message: "Tracking record deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};
