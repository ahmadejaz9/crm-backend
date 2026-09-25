const Resignation = require("../models/ResignationSchema");
const mongoose = require("mongoose");

// Create a new resignation
exports.createResignation = async (req, res) => {
    try {
        const { userId, resignationDate, reason, department, designation } = req.body;

        // Check if the user already has a resignation record
        const existingResignation = await Resignation.findOne({ userId });
        if (existingResignation) {
            return res.status(400).json({ status: "failed", message: "User already resigned." });
        }

        if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(designation) || !mongoose.Types.ObjectId.isValid(department)) {
            return res.status(400).json({ status: "failed", message: "Invalid resignation ID" });
        }
        const resignation = new Resignation({
            userId: mongoose.Types.ObjectId(userId),
            resignationDate,
            reason,
            department: mongoose.Types.ObjectId(department),
            designation: mongoose.Types.ObjectId(designation),
        });

        await resignation.save();
        res.status(201).json({
            status: "success",
            data: { resignation },
        });
    } catch (err) {
        res.status(400).json({ status: "failed", message: err.message });
    }
};

// Get all resignations
exports.getAllResignations = async (req, res) => {
    try {
        const resignations = await Resignation.find()
            .populate("userId", "firstName lastName email")
            .populate("department", "name")
            .populate("designation", "title");

        res.status(200).json({
            status: "success",
            results: resignations.length,
            data: { resignations },
        });
    } catch (err) {
        res.status(500).json({ status: "failed", message: err.message });
    }
};

// Get a single resignation by ID
exports.getResignationById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ status: "failed", message: "Invalid resignation ID" });
        }

        const resignation = await Resignation.findById(id)
            .populate("userId", "firstName lastName email")
            .populate("department", "name")
            .populate("designation", "title");

        if (!resignation) {
            return res.status(404).json({ status: "failed", message: "Resignation not found." });
        }

        res.status(200).json({ status: "success", data: { resignation } });
    } catch (err) {
        res.status(500).json({ status: "failed", message: err.message });
    }
};

// Update a resignation by ID
exports.updateResignation = async (req, res) => {
    try {
        const { id } = req.params;
        const { resignationDate, reason, department, designation } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ status: "failed", message: "Invalid resignation ID" });
        }

        const resignation = await Resignation.findByIdAndUpdate(
            id,
            {
                resignationDate,
                reason,
                department: department && mongoose.Types.ObjectId(department),
                designation: designation && mongoose.Types.ObjectId(designation),
            },
            { new: true, runValidators: true }
        );

        if (!resignation) {
            return res.status(404).json({ status: "failed", message: "Resignation not found." });
        }

        res.status(200).json({ status: "success", data: { resignation } });
    } catch (err) {
        res.status(400).json({ status: "failed", message: err.message });
    }
};

// Update resignation status (Accept or Reject)
exports.updateResignationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        // Check if status is either Accepted or Rejected
        if (!["Accepted", "Rejected"].includes(status)) {
            return res.status(400).json({ status: "failed", message: "Invalid status value." });
        }

        const resignation = await Resignation.findByIdAndUpdate(
            id,
            { status },
            { new: true, runValidators: true }
        );

        if (!resignation) {
            return res.status(404).json({ status: "failed", message: "Resignation not found." });
        }

        res.status(200).json({ status: "success", data: { resignation } });
    } catch (err) {
        res.status(400).json({ status: "failed", message: err.message });
    }
};

// Delete a resignation by ID
exports.deleteResignation = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ status: "failed", message: "Invalid resignation ID" });
        }

        const resignation = await Resignation.findByIdAndDelete(id);
        if (!resignation) {
            return res.status(404).json({ status: "failed", message: "Resignation not found." });
        }

        res.status(200).json({ status: "success", message: "Resignation deleted successfully." });
    } catch (err) {
        res.status(500).json({ status: "failed", message: err.message });
    }
};
