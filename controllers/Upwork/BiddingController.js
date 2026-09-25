const mongoose = require("mongoose");
const Bidding = require("../../models/Upwork/BiddingSchema");

// Create a new bid
exports.createBid = async (req, res) => {
  try {
    const { bidder, upworkId, jobPostingLink, jobTitle, connectNumber } = req.body;
    if (bidder && !mongoose.Types.ObjectId.isValid(bidder)) {
        return res.status(400).json({ status: "failed", message: "Invalid User ID" });
      }
    // Create a new bid
    const bid = await Bidding.create({
      bidder:  mongoose.Types.ObjectId(bidder),
      upworkId,
      jobPostingLink,
      jobTitle,
      connectNumber,
    });

    // Populate the bidder details
    const populatedBid = await bid.populate("bidder", "firstName lastName email");
    console.log(populatedBid)
    res.status(201).json({ status: "success", data: { bid: populatedBid } });
  } catch (error) {
    res.status(400).json({ status: "failed", message: error.message });
  }
};

exports.getAllBids = async (req, res) => {
  try {
    const currentUser = req.user; // Assuming auth middleware sets req.user
    
    // Define query based on user role
    let query = {};
    
    // If user is a bidder (not a manager), restrict to only their bids
    if (currentUser.upworkRole == "bidder") {
      query.bidder = currentUser._id;
    }
    
    const bids = await Bidding.find(query).populate("bidder", "firstName lastName email");
    
    res.status(200).json({ status: "success", results: bids.length, data: { bids } });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Get a single bid by ID
exports.getBidById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid bid ID" });
    }

    const bid = await Bidding.findById(id).populate("bidder", "firstName lastName email");

    if (!bid) {
      return res.status(404).json({ status: "failed", message: "Bid not found" });
    }

    res.status(200).json({ status: "success", data: { bid } });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};

// Update a bid by ID
exports.updateBid = async (req, res) => {
  try {
    const { id } = req.params;
    const { upworkId, jobPostingLink, jobTitle, connectNumber, response } = req.body;

    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid bid ID" });
    }

    const updatedBid = await Bidding.findByIdAndUpdate(
      id,
      { upworkId, jobPostingLink, jobTitle, connectNumber, response },
      { new: true }
    ).populate("bidder", "firstName lastName email");

    if (!updatedBid) {
      return res.status(404).json({ status: "failed", message: "Bid not found" });
    }

    res.status(200).json({ status: "success", data: { bid: updatedBid } });
  } catch (error) {
    res.status(400).json({ status: "failed", message: error.message });
  }
};

// Delete a bid by ID
exports.deleteBid = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate the ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid bid ID" });
    }

    const deletedBid = await Bidding.findByIdAndDelete(id);

    if (!deletedBid) {
      return res.status(404).json({ status: "failed", message: "Bid not found" });
    }

    res.status(200).json({ status: "success", message: "Bid deleted successfully" });
  } catch (error) {
    res.status(500).json({ status: "failed", message: error.message });
  }
};
