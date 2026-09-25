const mongoose = require("mongoose");

const performanceReviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "User is required!"],
  },
  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: [true, "Reviewer is required!"],
  },
  reviewDate: {
    type: Date,
    required: [true, "Review date is required!"],
  },
  comments: {
    type: String,
    required: false,
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    required: [true, "Rating is required!"],
  },
});

const PerformanceReview = mongoose.model("PerformanceReview", performanceReviewSchema);

module.exports = PerformanceReview;
