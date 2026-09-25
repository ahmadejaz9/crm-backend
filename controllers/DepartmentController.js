const Department = require("../models/DepartmentSchema");
const mongoose = require("mongoose");

// Create a new department
exports.createDepartment = async (req, res) => {
  try {
    const { name, description, type, manager, employees } = req.body;

    // Validate that manager and employees are ObjectId references
    if (manager && !mongoose.Types.ObjectId.isValid(manager)) {
      return res.status(400).json({ status: "failed", message: "Invalid manager ID" });
    }
    if (employees && !Array.isArray(employees)) {
      return res.status(400).json({ status: "failed", message: "Employees should be an array of user IDs" });
    }
    if (employees) {
      for (let i = 0; i < employees.length; i++) {
        if (!mongoose.Types.ObjectId.isValid(employees[i])) {
          return res.status(400).json({ status: "failed", message: `Invalid employee ID at index ${i}` });
        }
      }
    }

    // Create the department with valid ObjectId references
    const department = new Department({
      name,
      description,
      type,
      manager: manager ? mongoose.Types.ObjectId(manager) : null,
      employees: employees ? employees.map(id => mongoose.Types.ObjectId(id)) : [],
    });

    await department.save();
    res.status(201).json({
      status: "success",
      data: { department },
    });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Get all departments
exports.getAllDepartments = async (req, res) => {
  try {
    const departments = await Department.find()
      .populate("manager", "firstName lastName email")
      .populate("employees", "firstName lastName email");
    res.status(200).json({
      status: "success",
      results: departments.length,
      data: { departments },
    });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Get a department by ID
exports.getDepartmentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid department ID" });
    }
    const department = await Department.findById(id)
      .populate("manager", "firstName lastName email")
      .populate("employees", "firstName lastName email");
    if (!department) {
      return res.status(404).json({ status: "failed", message: "Department not found" });
    }
    res.status(200).json({ status: "success", data: { department } });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Update a department by ID
exports.updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, type, manager, employees } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid department ID" });
    }

    if (manager && !mongoose.Types.ObjectId.isValid(manager)) {
      return res.status(400).json({ status: "failed", message: "Invalid manager ID" });
    }
    if (employees && !Array.isArray(employees)) {
      return res.status(400).json({ status: "failed", message: "Employees should be an array of user IDs" });
    }
    if (employees) {
      for (let i = 0; i < employees.length; i++) {
        if (!mongoose.Types.ObjectId.isValid(employees[i])) {
          return res.status(400).json({ status: "failed", message: `Invalid employee ID at index ${i}` });
        }
      }
    }

    const department = await Department.findByIdAndUpdate(
      id,
      {
        name,
        description,
        type,
        manager: manager ? mongoose.Types.ObjectId(manager) : null,
        employees: employees ? employees.map(id => mongoose.Types.ObjectId(id)) : [],
      },
      { new: true, runValidators: true }
    );
    if (!department) {
      return res.status(404).json({ status: "failed", message: "Department not found" });
    }
    res.status(200).json({ status: "success", data: { department } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Delete a department by ID
exports.deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: "failed", message: "Invalid department ID" });
    }
    const department = await Department.findByIdAndDelete(id);
    if (!department) {
      return res.status(404).json({ status: "failed", message: "Department not found" });
    }
    res.status(200).json({ status: "success", message: "Department deleted successfully" });
  } catch (err) {
    res.status(500).json({ status: "failed", message: err.message });
  }
};

// Add an employee to a department
exports.addEmployeeToDepartment = async (req, res) => {
  try {
    const { departmentId, employeeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(departmentId) || !mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ status: "failed", message: "Invalid department or employee ID" });
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ status: "failed", message: "Department not found" });
    }

    if (!department.employees.includes(employeeId)) {
      department.employees.push(mongoose.Types.ObjectId(employeeId));
      await department.save();
    }

    res.status(200).json({ status: "success", data: { department } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Remove an employee from a department
exports.removeEmployeeFromDepartment = async (req, res) => {
  try {
    const { departmentId, employeeId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(departmentId) || !mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ status: "failed", message: "Invalid department or employee ID" });
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ status: "failed", message: "Department not found" });
    }

    department.employees = department.employees.filter(id => id.toString() !== employeeId);
    await department.save();

    res.status(200).json({ status: "success", data: { department } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};

// Assign a manager to a department
exports.assignManagerToDepartment = async (req, res) => {
  try {
    const { departmentId, managerId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(departmentId) || !mongoose.Types.ObjectId.isValid(managerId)) {
      return res.status(400).json({ status: "failed", message: "Invalid department or manager ID" });
    }

    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ status: "failed", message: "Department not found" });
    }

    department.manager = mongoose.Types.ObjectId(managerId);
    await department.save();

    res.status(200).json({ status: "success", data: { department } });
  } catch (err) {
    res.status(400).json({ status: "failed", message: err.message });
  }
};
