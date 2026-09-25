// controllers/SalaryController.js

const Salary = require("../models/SalarySchema");
const SalaryService = require("../services/salaryService");
const mongoose = require("mongoose");
const ApiFeatures = require("../utils/ApiFeatures");

module.exports = {
  /*** Create Salary ***/
  addSalary: async (req, res) => {
    try {
      const { user, month, year } = req.body;

      if (!mongoose.Types.ObjectId.isValid(user)) {
        return res
          .status(400)
          .json({ status: "fail", message: "Invalid user ID" });
      }

      // Calculate the salary using the service, dynamically based on designation
      const salaryData = await SalaryService.calculateMonthlySalary(
        user,
        month,
        year
      );

      // Create a new salary record with the calculated values
      const newSalary = new Salary({
        user: mongoose.Types.ObjectId(user),
        basicPay: salaryData.basicPay,
        overtimePay: salaryData.overtimePay,
        deductions: salaryData.totalPenalties, // Use deductions calculated from the service
        netPay: salaryData.netPay,
        salaryMonth: month,
        salaryYear: year,
        status: "Pending",
      });

      await newSalary.save();
      res.status(201).json({ status: "success", data: newSalary });
    } catch (err) {
      res.status(400).json({ status: "fail", message: err.message });
    }
  },

  /*** Read All Salaries ***/
  getSalaries: async (req, res) => {
    try {
      const salaries = new ApiFeatures(
        Salary.find().populate("user", "firstName lastName email"),
        req.query
      )
        .filter()
        .sort()
        .LimitFields()
        .Paginate();

      // Execute the Query
      const salaryData = await salaries.query;
      res.status(200).json({
        status: "success",
        results: salaryData.length,
        data: salaryData,
      });
    } catch (err) {
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  // Get salaries for the logged-in user
  getSalariesByUser: async (req, res) => {
    try {
      const userId = req.user._id; // Assuming req.user contains the authenticated user info
      const salaries = await Salary.find({ user: userId }).populate(
        "user",
        "firstName lastName email"
      );

      if (!salaries.length) {
        return res
          .status(404)
          .json({
            status: "fail",
            message: "No salary records found for this user",
          });
      }

      res.status(200).json({ status: "success", data: salaries });
    } catch (err) {
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  /*** Read Single Salary ***/
  getSingleSalary: async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res
          .status(400)
          .json({ status: "fail", message: "Invalid salary ID" });
      }

      const salary = await Salary.findById(id).populate({
        path: "user",
        select: "firstName lastName email",
      });

      if (!salary) {
        return res
          .status(404)
          .json({ status: "fail", message: "Salary record not found" });
      }

      res.status(200).json({ status: "success", data: salary });
    } catch (err) {
      res.status(404).json({ status: "fail", message: err.message });
    }
  },

  /*** Update Salary ***/
  updateSalary: async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res
          .status(400)
          .json({ status: "fail", message: "Invalid salary ID" });
      }

      const salary = await Salary.findByIdAndUpdate(id, req.body, {
        new: true,
        runValidators: true,
      });

      if (!salary) {
        return res
          .status(404)
          .json({ status: "fail", message: "Salary record not found" });
      }

      // Recalculate netPay if necessary
      salary.netPay =
        salary.basicPay -
        salary.deductions +
        salary.bonuses +
        salary.overtimePay;

      await salary.save();

      res.status(200).json({ status: "success", data: salary });
    } catch (err) {
      res.status(400).json({ status: "fail", message: err.message });
    }
  },

  /*** Delete Salary ***/
  deleteSalary: async (req, res) => {
    try {
      const { id } = req.params;

      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res
          .status(400)
          .json({ status: "fail", message: "Invalid salary ID" });
      }

      const salary = await Salary.findByIdAndDelete(id);

      if (!salary) {
        return res
          .status(404)
          .json({ status: "fail", message: "Salary record not found" });
      }

      res.status(204).json({ status: "success", data: null });
    } catch (err) {
      res.status(500).json({ status: "fail", message: err.message });
    }
  },
};
