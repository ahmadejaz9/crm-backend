const mongoose = require("mongoose");

const biddingSchema = new mongoose.Schema({
  date: {
    type: Date,
    default: Date.now,
  },
  bidder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  upworkId: {
    type: String,
    required: true,
  },
  jobPostingLink: {
    type: String,
    required: true,
    validate: {
      validator: function (v) {
        return /^(ftp|http|https):\/\/[^ "]+$/.test(v); // Validate URL
      },
      message: "Invalid job posting link URL",
    },
  },
  jobTitle: {
    type: String,
    required: true, // Title of the job where the bid is added
  },
  connectNumber: {
    type: Number,
    required: true, // Number of connects used for this bid
  },
  response: {
    type: Boolean,
    default: false, // Response is false initially; updated later
  },
});

const Bidding = mongoose.model("Bidding", biddingSchema);

module.exports = Bidding;
