const Designation = require("../models/DesignationSchema");
const mongoose = require("mongoose");

// Create a new designation
exports.createDesignation = async (req, res) => {
  try {
    const { title, description, department } = req.body;

    if (!mongoose.Types.ObjectId.isValid(department)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid department ID" });
    }

    const designation = new Designation({ title, description, department });
    await designation.save();

    res.status(201).json({ status: "success", data: { designation } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all designations
exports.getAllDesignations = async (req, res) => {
  try {
    const designations = await Designation.find().populate("department", "name");
    res.status(200).json({
      status: "success",
      results: designations.length,
      data: { designations },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get designations by department ID
exports.getDesignationsByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(departmentId)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid department ID" });
    }

    const designations = await Designation.find({ department: departmentId }).populate("department", "name");
    res.status(200).json({
      status: "success",
      results: designations.length,
      data: { designations },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get a single designation by ID
exports.getDesignationById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid designation ID" });
    }

    const designation = await Designation.findById(id).populate("department", "name");
    if (!designation) {
      return res
        .status(404)
        .json({ status: "failed", message: "Designation not found" });
    }

    res.status(200).json({ status: "success", data: { designation } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update a designation by ID
exports.updateDesignation = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, department } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid designation ID" });
    }

    if (department && !mongoose.Types.ObjectId.isValid(department)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid department ID" });
    }

    const designation = await Designation.findByIdAndUpdate(
      id,
      { title, description, department },
      { new: true, runValidators: true }
    ).populate("department", "name");

    if (!designation) {
      return res
        .status(404)
        .json({ status: "failed", message: "Designation not found" });
    }

    res.status(200).json({ status: "success", data: { designation } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete a designation by ID
exports.deleteDesignation = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ status: "failed", message: "Invalid designation ID" });
    }

    const designation = await Designation.findByIdAndDelete(id);
    if (!designation) {
      return res
        .status(404)
        .json({ status: "failed", message: "Designation not found" });
    }

    res
      .status(200)
      .json({ status: "success", message: "Designation deleted successfully" });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};