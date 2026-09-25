const OnboardedProject = require("../../models/Upwork/ProjectSchema");
const DailyTracking = require("../../models/Upwork/DailyTrackingSchema");
const ApiFeatures = require("../../utils/ApiFeatures");

exports.getAgentStatistics = async (req, res) => {
  try {
    // First get all tracking data with populated agent and project information
    const user = req?.user.upworkRole; // Assuming auth middleware adds user to request
    
    // Base query
    let query = DailyTracking.find()
      .populate('agent', 'firstName lastName email')
      .populate('project', 'ratePerHour status');
    
    // If user is an agent, only show their own data
    if (user === 'agent') {
      query = DailyTracking.find({ agent: req.user._id })
        .populate('agent', 'firstName lastName email')
        .populate('project');
    }
    
    // Apply filtering, sorting, etc.
    const features = new ApiFeatures(
      query,
      req.query
    ).filter()
      .sort()
      .LimitFields()
      .Paginate();

    const trackingData = await features.query;

    // Create a Map to store statistics for each agent
    const agentStats = new Map();

    // Process tracking data to build agent statistics
    trackingData.forEach((tracking) => {
      if (!tracking.agent || !tracking.project) return;

      const agentId = tracking.agent._id.toString();
      const project = tracking.project;

      // Initialize stats for the agent if not already present
      if (!agentStats.has(agentId)) {
        agentStats.set(agentId, {
          agentName: `${tracking.agent.firstName} ${tracking.agent.lastName}`,
          email: tracking.agent.email,
          projects: new Set(), // Use Set to track unique projects
          ongoingProjects: 0,
          completedProjects: 0,
          totalEarnings: 0,
          ongoingEarnings: 0,
          totalWorkingHours: 0,
          averageWorkingHours: 0,
          trackingDays: 0,
          projectDetails: new Map() // Track per-project statistics
        });
      }

      const stats = agentStats.get(agentId);
      stats.projects.add(project._id.toString());

      // Update project-specific details
      if (!stats.projectDetails.has(project._id.toString())) {
        stats.projectDetails.set(project._id.toString(), {
          status: project.status,
          workingHours: 0,
          earnings: 0
        });
      }

      const projectStats = stats.projectDetails.get(project._id.toString());
      projectStats.workingHours += tracking.workingHours || 0;
      projectStats.earnings += (tracking.workingHours || 0) * (project.ratePerHour || 0);

      // Update total statistics
      stats.totalWorkingHours += tracking.workingHours || 0;
      stats.trackingDays += 1;
      stats.averageWorkingHours = +(stats.totalWorkingHours / stats.trackingDays).toFixed(2);

      // Update the project details back to the map
      stats.projectDetails.set(project._id.toString(), projectStats);
    });

    // Process project-specific statistics
    for (let [agentId, stats] of agentStats) {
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
      stats.projects = stats.projects.size; // Convert Set to count
      delete stats.projectDetails; // Remove temporary project details
    }

    // Convert the Map to an array of statistics
    const statistics = Array.from(agentStats.values());

    res.status(200).json({
      status: "success",
      data: statistics,
    });
  } catch (error) {
    console.error('Error in getAgentStatistics:', error);
    res.status(500).json({
      status: "failed",
      message: error.message
    });
  }
};
