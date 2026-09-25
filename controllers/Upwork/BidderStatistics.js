const OnboardedProject = require("../../models/Upwork/ProjectSchema");
const Bidding = require("../../models/Upwork/BiddingSchema");
const DailyTracking = require("../../models/Upwork/DailyTrackingSchema");
const ApiFeatures = require("../../utils/ApiFeatures");

exports.getBidderStatistics = async (req, res) => {
  try {
    // Get all bids with populated bidder information
    const bids = await Bidding.find()
      .populate('bidder', 'firstName lastName email')
      .lean();

    // Get all onboarded projects with their bidding info
    const projects = await OnboardedProject.find()
      .populate('bidding')
      .populate('agent', 'firstName lastName email')
      .lean();

    // Get all tracking data
    const trackingFeatures = new ApiFeatures(
      DailyTracking.find()
        .populate('project')
        .lean(),
      req.query
    ).filter()
      .sort()
      .LimitFields()
      .Paginate();
    const trackingData = await trackingFeatures.query;

    // Create a Map to store statistics for each bidder
    const bidderStats = new Map();

    // First, process bids to initialize bidder statistics
    bids.forEach((bid) => {
      if (!bid.bidder) return;

      const bidderId = bid.bidder._id.toString();

      // Initialize stats for the bidder if not already present
      if (!bidderStats.has(bidderId)) {
        bidderStats.set(bidderId, {
          bidderName: `${bid.bidder.firstName} ${bid.bidder.lastName}`,
          email: bid.bidder.email,
          totalBids: 0,
          successfulBids: 0,
          pendingBids: 0,
          unsuccessfulBids: 0,
          totalConnects: 0,
          projects: new Set(),
          ongoingProjects: 0,
          completedProjects: 0,
          totalEarnings: 0,
          ongoingEarnings: 0,
          successRate: 0,
          averageConnectsPerBid: 0,
          projectDetails: new Map() // Track per-project statistics
        });
      }

      const stats = bidderStats.get(bidderId);
      stats.totalBids++;
      stats.totalConnects += bid.connectNumber || 0;

      // Track bid status
      if (bid.response === true) {
        stats.successfulBids++;
      } else if (bid.response === false) {
        stats.unsuccessfulBids++;
      } else {
        stats.pendingBids++;
      }

      // Calculate average connects per bid
      stats.averageConnectsPerBid = +(stats.totalConnects / stats.totalBids).toFixed(2);

      // Calculate success rate (excluding pending bids)
      const completedBids = stats.successfulBids + stats.unsuccessfulBids;
      stats.successRate = completedBids > 0
        ? +((stats.successfulBids / completedBids) * 100).toFixed(2)
        : 0;
    });

    // Create a map of projects to their bidders for quick lookup
    const projectToBidder = new Map();
    projects.forEach(project => {
      if (project.bidding && project.bidding.bidder) {
        projectToBidder.set(project._id.toString(), {
          bidderId: project.bidding.bidder.toString(),
          status: project.status,
          ratePerHour: project.ratePerHour || 0
        });
      }
    });

    // Process tracking data to calculate accurate earnings
    trackingData.forEach(tracking => {
      if (!tracking.project) return;

      const projectId = tracking.project._id.toString();
      const projectInfo = projectToBidder.get(projectId);

      if (!projectInfo) return;

      const stats = bidderStats.get(projectInfo.bidderId);
      if (!stats) return;

      // Add project to bidder's projects if not already added
      stats.projects.add(projectId);

      // Initialize or update project-specific details
      if (!stats.projectDetails.has(projectId)) {
        stats.projectDetails.set(projectId, {
          status: projectInfo.status,
          workingHours: 0,
          earnings: 0
        });
      }

      const projectStats = stats.projectDetails.get(projectId);
      projectStats.workingHours += tracking.workingHours || 0;
      projectStats.earnings += (tracking.workingHours || 0) * projectInfo.ratePerHour;
    });

    // Calculate final statistics from project details
    for (let [bidderId, stats] of bidderStats) {
      let ongoingProjects = 0;
      let completedProjects = 0;
      let ongoingEarnings = 0;
      let totalEarnings = 0;

      for (let [projectId, projectStats] of stats.projectDetails) {
        if (projectStats.status === 'Active') {
          ongoingProjects++;
          ongoingEarnings += projectStats.earnings;
        } else if (projectStats.status === 'Ended') {
          completedProjects++;
        }
        totalEarnings += projectStats.earnings;
      }

      // Update the final statistics
      stats.ongoingProjects = ongoingProjects;
      stats.completedProjects = completedProjects;
      stats.ongoingEarnings = +ongoingEarnings.toFixed(2);
      stats.totalEarnings = +totalEarnings.toFixed(2);
      stats.projects = stats.projects.size;
      delete stats.projectDetails; // Remove temporary project details
    }

    // Convert the Map to an array of statistics
    const statistics = Array.from(bidderStats.values());

    res.status(200).json({
      status: "success",
      data: statistics,
    });
  } catch (error) {
    console.error('Error in getBidderStatistics:', error);
    res.status(500).json({
      status: "failed",
      message: error.message
    });
  }
};
