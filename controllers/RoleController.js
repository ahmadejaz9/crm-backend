const Role = require("../models/RoleSchema");
const mongoose = require("mongoose");

// Create a new role
exports.createRole = async (req, res) => {
  try {
    const { roleName, permissions } = req.body;

    // Validate roleName and permissions
    if (!roleName) {
      return res.status(400).json({ status: "failed", message: "Role name is required!" });
    }
    if (!permissions || !Array.isArray(permissions)) {
      return res.status(400).json({ status: "failed", message: "Permissions must be an array of strings!" });
    }

    // Check if the roleName is unique
    const existingRole = await Role.findOne({ roleName });
    if (existingRole) {
      return res.status(400).json({ status: "failed", message: "Role name already exists!" });
    }

    // Create the new role
    const role = new Role({
      roleName,
      permissions,
    });

    await role.save();
    res.status(201).json({
      status: "success",
      data: { role },
    });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all roles
exports.getAllRoles = async (req, res) => {
  try {
    const roles = await Role.find();
    res.status(200).json({
      status: "success",
      results: roles.length,
      data: { roles },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get a role by ID
exports.getRoleById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid role ID" });
    }

    const role = await Role.findById(id);
    if (!role) {
      return res.status(404).json({ status: "failed", message: "Role not found" });
    }

    res.status(200).json({ status: "success", data: { role } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update a role by ID
exports.updateRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { roleName, permissions } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid role ID" });
    }

    // Check if the updated roleName is unique
    const existingRole = await Role.findOne({ roleName });
    if (existingRole && existingRole._id.toString() !== id) {
      return res.status(400).json({ status: "failed", message: "Role name already exists!" });
    }

    // Validate permissions if provided
    if (permissions && !Array.isArray(permissions)) {
      return res.status(400).json({ status: "failed", message: "Permissions must be an array of strings!" });
    }

    const role = await Role.findByIdAndUpdate(
      id,
      { roleName, permissions },
      { new: true, runValidators: true }
    );

    if (!role) {
      return res.status(404).json({ status: "failed", message: "Role not found" });
    }

    res.status(200).json({ status: "success", data: { role } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete a role by ID
exports.deleteRole = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid role ID" });
    }

    const role = await Role.findByIdAndDelete(id);
    if (!role) {
      return res.status(404).json({ status: "failed", message: "Role not found" });
    }

    res.status(200).json({ status: "success", message: "Role deleted successfully" });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};
