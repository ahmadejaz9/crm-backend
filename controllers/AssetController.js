const mongoose = require("mongoose");
const Asset = require("../models/AssetSchema");

// Create a new asset
exports.createAsset = async (req, res) => {
  try {
    const { name, assetId, purchaseDate, warranty, amount, assignedUser, status, specs, accessories } = req.body;

    // Check if the assigned user already has an assigned asset
    // if (assignedUser) {
    //   const userHasAsset = await Asset.findOne({ assignedUser: mongoose.Types.ObjectId(assignedUser) });
    //   if (userHasAsset) {
    //     return res.status(400).json({
    //       status: "failed",
    //       message: "The user already has an assigned asset.",
    //     });
    //   }
    // }

    // Calculate the warranty end date based on the warranty period
    const warrantyEnd = new Date(purchaseDate);
    warrantyEnd.setMonth(warrantyEnd.getMonth() + warranty);

    let asset = new Asset({
      name,
      assetId,
      purchaseDate,
      warranty,
      warrantyEnd,
      amount,
      assignedUser: assignedUser && mongoose.Types.ObjectId(assignedUser),
      status,
      specs,
      accessories,
    });

    await asset.save();

    // Populate the assigned user data after saving
    asset = await asset.populate("assignedUser", "firstName lastName email");

    res.status(201).json({
      status: "success",
      data: { asset },
    });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all assets
exports.getAllAssets = async (req, res) => {
  try {
    const assets = await Asset.find().populate("assignedUser", "firstName lastName email");
    res.status(200).json({
      status: "success",
      results: assets.length,
      data: { assets },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get asset by ID
exports.getAssetById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid asset ID" });
    }

    const asset = await Asset.findById(id).populate("assignedUser", "firstName lastName email");
    if (!asset) {
      return res.status(404).json({ status: "failed", message: "Asset not found" });
    }

    res.status(200).json({ status: "success", data: { asset } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get assets by User ID
exports.getAssetsByUserId = async (req, res) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ status: "failed", message: "Invalid user ID" });
    }

    // Find assets assigned to the specified user
    const assets = await Asset.find({ assignedUser: mongoose.Types.ObjectId(userId) }).populate(
      "assignedUser",
      "firstName lastName email"
    );

    if (assets.length === 0) {
      return res.status(404).json({
        status: "failed",
        message: "No assets found for this user.",
      });
    }

    res.status(200).json({
      status: "success",
      results: assets.length,
      data: { assets },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update an asset
exports.updateAsset = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, purchaseDate, warranty, amount, assignedUser, status, specs, accessories } = req.body.assetData;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid asset ID" });
    }

    // Find the asset to update
    const assetToUpdate = await Asset.findById(id);
    if (!assetToUpdate) {
      return res.status(404).json({ status: "failed", message: "Asset not found" });
    }

    // Check if the asset is already assigned to another user
    // if (assignedUser && assignedUser !== assetToUpdate.assignedUser.toString()) {         // Remove *?* to test
    //   const userHasAsset = await Asset.findOne({ assignedUser: mongoose.Types.ObjectId(assignedUser) });
    //   if (userHasAsset) {
    //     return res.status(400).json({
    //       status: "failed",
    //       message: "The user already has an assigned asset.",
    //     });
    //   }
    // }

    // Calculate the warranty end date based on the warranty period
    let warrantyEnd;
    if (purchaseDate) {
      warrantyEnd = new Date(purchaseDate);
      warrantyEnd.setMonth(warrantyEnd.getMonth() + warranty);
    }

    const updatedAsset = await Asset.findByIdAndUpdate(
      id,
      {
        name,
        purchaseDate,
        warranty,
        warrantyEnd,
        amount,
        assignedUser: assignedUser && mongoose.Types.ObjectId(assignedUser),
        status,
        specs,
        accessories, // Update accessories along with other fields
      },
      { new: true, runValidators: true }
    ).populate("assignedUser", "firstName lastName email");

    res.status(200).json({ status: "success", data: { asset: updatedAsset } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete an asset
exports.deleteAsset = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid asset ID" });
    }

    const asset = await Asset.findByIdAndDelete(id);
    if (!asset) {
      return res.status(404).json({ status: "failed", message: "Asset not found" });
    }

    res.status(200).json({ status: "success", message: "Asset deleted successfully" });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};
