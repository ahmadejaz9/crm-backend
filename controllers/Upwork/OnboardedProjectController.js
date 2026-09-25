const mongoose = require("mongoose");
const OnboardedProject = require("../../models/Upwork/ProjectSchema");
const Bidding = require("../../models/Upwork/BiddingSchema");

// Create a new onboarded project
exports.createOnboardedProject = async (req, res) => {
  try {
    const { biddingId, clientName, status, dialerProvided, contactMedium, workingDays, workingTime, ratePerHour } = req.body;

    // Validate IDs
    if (!mongoose.Types.ObjectId.isValid(biddingId)) {
      return res.status(400).json({ status: "failed", message: "Invalid ID provided" });
    }

    const bidding = await Bidding.findById(biddingId);
    if (!bidding) {
      return res.status(404).json({ status: "failed", message: "Bidding record not found" });
    }

    const project = await OnboardedProject.create({
      bidding: mongoose.Types.ObjectId(biddingId),
      clientName,
      status,
      dialerProvided,
      contactMedium,
      workingDays,
      workingTime,
      ratePerHour,
    });

    const populatedProject = await project.populate([
      { path: "bidding", populate: { path: "bidder", select: "firstName lastName email" } }
    ]);

    res.status(201).json({ status: "success", data: { project: populatedProject } });
  } catch (error) {
    res.status(400).json({ status: "failed", message: error.message });
  }
};

// Get all onboarded projects
exports.getAllOnboardedProjects = async (req, res) => {
  try {
    const currentUser = req.user;
    
    // Define query based on user role
    let query = {};
    
    // If user is an agent (not a manager), restrict to only their projects
    if (currentUser.upworkRole == "bidder" || currentUser.upworkRole == "agent") {
      // Find bids by this bidder
      const bids = await Bidding.find({ bidder: currentUser._id }).select('_id');
      const bidIds = bids.map(bid => bid._id);
      
      // Only show projects related to these bids
      query.bidding = { $in: bidIds };
    }
    
    const projects = await OnboardedProject.find(query)
      .populate({ 
        path: "bidding", 
        populate: { path: "bidder", select: "firstName lastName email" } 
      });

    res.status(200).json({ status: "success", results: projects.length, data: { projects } });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Get a single onboarded project by ID
exports.getOnboardedProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid project ID" });
    }

    const project = await OnboardedProject.findById(id)
      .populate({ path: "bidding", populate: { path: "bidder", select: "firstName lastName email" } })

    if (!project) {
      return res.status(404).json({ status: "failed", message: "Project not found" });
    }

    res.status(200).json({ status: "success", data: { project } });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Update an onboarded project
exports.updateOnboardedProject = async (req, res) => {
  try {
    const { id } = req.params;
    const { clientName, status, dialerProvided, contactMedium, workingDays, workingTime, ratePerHour } = req.body;

    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid project ID" });
    }

    const updatedProject = await OnboardedProject.findByIdAndUpdate(
      id,
      {
        clientName,
        status,
        dialerProvided,
        contactMedium,
        workingDays,
        workingTime,
        ratePerHour,
      },
      { new: true, runValidators: true }
    )
      .populate({ path: "bidding", populate: { path: "bidder", select: "firstName lastName email" } })

    if (!updatedProject) {
      return res.status(404).json({ status: "failed", message: "Project not found" });
    }

    res.status(200).json({ status: "success", data: { project: updatedProject } });
  } catch (error) {
    res.status(400).json({ status: "failed", message: error.message });
  }
};

// Delete an onboarded project
exports.deleteOnboardedProject = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid project ID" });
    }

    const project = await OnboardedProject.findByIdAndDelete(id);

    if (!project) {
      return res.status(404).json({ status: "failed", message: "Project not found" });
    }

    res.status(200).json({ status: "success", message: "Project deleted successfully" });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};
