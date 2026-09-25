const Task = require("../models/TaskSchema");
const User = require("../models/UsersSchema");
const ApiFeatures = require("../utils/ApiFeatures");
// const mongoose = require("mongoose");

exports.createTask = async (req, res) => {
  try {
    // Validate assignedTo is an array
    if (!Array.isArray(req.body.assignedTo)) {
      return res.status(400).json({
        status: "failed",
        message: "assignedTo must be an array of user IDs",
      });
    }

    // Create task with multiple assignees
    const task = new Task({
      title: req.body.title,
      description: req.body.description,
      assignedBy: req.body.assignedBy,
      assignedTo: req.body.assignedTo,
      status: req.body.status,
      priority: req.body.priority,
      comments: req.body.comments,
      dueDate: req.body.dueDate,
    });

    
    const saveTask = await task.save();

    const populatedTask = await Task.findById(saveTask._id)
      .populate("assignedTo", "firstName lastName")
      .populate("assignedBy", "firstName lastName");

    return res.status(201).json({
      status: "success",
      data: populatedTask,
    });
  } catch (error) {
    res.status(400).json({ status: "failed", message: error.message });
  }
};
// ["admin", "manager", "hr", "supervisor", "employee"]
exports.getAllTasks = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(req.user.id).populate("department");
    const departmentType = user.department.type;
    const userRole = req.user.role;

    // Admin, HR, and managers from any department can see all tasks
    const canViewAllTasks = 
      userRole === "admin" || 
      userRole === "hr" || 
      userRole === "manager";
      

    let baseQuery = Task.find();
    if (!canViewAllTasks) {
      baseQuery = baseQuery.find({
        $or: [{ assignedTo: { $in: [userId] } }, { assignedBy: userId }],
      });
    }
    
    const total = await Task.countDocuments(baseQuery);

    const features = new ApiFeatures(
      baseQuery
        .populate("assignedTo", "firstName lastName")
        .populate("assignedBy", "firstName lastName"),
      req.query
    )
      .filter()
      .sort()
      .LimitFields()
      .Paginate();

    const tasks = await features.query;

    res.status(200).json({
      status: "success",
      total,
      results: tasks.length,
      data: tasks,
    });
  } catch (error) {
    res.status(500).json({
      status: "fail",
      message: error.message,
    });
  }
};

exports.getTaskById = async (req, res) => {
  try {
    const user_id = req.user._id;
    console.log("user_id is here", user_id);
    const task = await Task.findById(req.params.id);
    console.log("task_assignBy id is here", task.assignedBy);
    if (!task) {
      return res
        .status(404)
        .json({ status: "failed", message: "Task not found" });
    }
    res.status(200).json({ status: "success", data: task });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.deleteTaskById = async (req, res) => {
  try {
    // const userId = req.user.id;
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res
        .status(404)
        .json({ status: "failed", message: "Task not found" });
    }
    await Task.findByIdAndDelete(req.params.id);
    return res
      .status(200)
      .json({ status: "success", message: "Task deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

exports.UpdateTaskById = async (req, res) => {
  try {
    const {
      title,
      description,
      comments,
      status,
      priority,
      dueDate,
      assignedTo,
      assignedBy,
    } = req.body;
    const userRole = req.role;
    const checkTask = await Task.findById(req.params.id);

    if (checkTask && userRole === "employee") {
      return res
        .status(404)
        .json({ status: "failed", message: "Task not found" });
    }

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      {
        title,
        description,
        comments,
        status,
        priority,
        dueDate,
        assignedTo,
        assignedBy,
      },
      { new: true, runValidators: true }
    )
      .populate("assignedTo", "firstName lastName")
      .populate("assignedBy", "firstName lastName");

    return res.status(200).json({ status: "success", data: updatedTask });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
