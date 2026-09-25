const PerformanceReview = require("../models/PerformanceSchema");
const mongoose = require("mongoose");

// Create a new performance review
exports.createPerformanceReview = async (req, res) => {
  try {
    const { user, reviewer, reviewDate, comments, rating } = req.body;

    // Validate ObjectId references
    if (!mongoose.Types.ObjectId.isValid(user)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid user ID" });
    }
    if (!mongoose.Types.ObjectId.isValid(reviewer)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid reviewer ID" });
    }

    const performanceReview = new PerformanceReview({
      user: mongoose.Types.ObjectId(user),
      reviewer: mongoose.Types.ObjectId(reviewer),
      reviewDate,
      comments,
      rating,
    });

    await performanceReview.save();
    res.status(201).json({
      status: "success",
      data: { performanceReview },
    });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all performance reviews
exports.getAllPerformanceReviews = async (req, res) => {
  try {
    const performanceReviews = await PerformanceReview.find()
      .populate("user", "firstName lastName email")
      .populate("reviewer", "firstName lastName email");

    res.status(200).json({
      status: "success",
      results: performanceReviews.length,
      data: { performanceReviews },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get performance reviews by user ID
exports.getPerformanceReviewsByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid user ID" });
    }

    const performanceReviews = await PerformanceReview.find({ user: userId })
      .populate("user", "firstName lastName email")
      .populate("reviewer", "firstName lastName email");

    if (performanceReviews.length === 0) {
      return res
        .status(404)
        .json({
          status: "failed",
          message: "No performance reviews found for this user",
        });
    }

    res.status(200).json({ status: "success", data: { performanceReviews } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get a single performance review by ID
exports.getPerformanceReviewById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid performance review ID" });
    }

    const performanceReview = await PerformanceReview.findById(id)
      .populate("user", "firstName lastName email")
      .populate("reviewer", "firstName lastName email");

    if (!performanceReview) {
      return res
        .status(404)
        .json({ status: "failed", message: "Performance review not found" });
    }

    res.status(200).json({ status: "success", data: { performanceReview } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update a performance review by ID
exports.updatePerformanceReview = async (req, res) => {
  try {
    const { id } = req.params;
    const { reviewer, reviewDate, comments, rating } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid performance review ID" });
    }

    if (reviewer && !mongoose.Types.ObjectId.isValid(reviewer)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid reviewer ID" });
    }

    const performanceReview = await PerformanceReview.findByIdAndUpdate(
      id,
      {
        reviewer: reviewer ? mongoose.Types.ObjectId(reviewer) : undefined,
        reviewDate,
        comments,
        rating,
      },
      { new: true, runValidators: true }
    );

    if (!performanceReview) {
      return res
        .status(404)
        .json({ status: "failed", message: "Performance review not found" });
    }

    res.status(200).json({ status: "success", data: { performanceReview } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete a performance review by ID
exports.deletePerformanceReview = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid performance review ID" });
    }

    const performanceReview = await PerformanceReview.findByIdAndDelete(id);
    if (!performanceReview) {
      return res
        .status(404)
        .json({ status: "failed", message: "Performance review not found" });
    }

    res
      .status(200)
      .json({
        status: "success",
        message: "Performance review deleted successfully",
      });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};
