// services/SalaryService.js

const Attendance = require("../models/AttendanceSchema");
const Leave = require("../models/LeaveSchema");
const Designation = require("../models/DesignationSchema");
const User = require("../models/UsersSchema");
 
class SalaryService {
  static async calculateMonthlySalary(userId, month, year) {
    try { 
      // Fetch user details to get their designation
      const user = await User.findById(userId).populate("designation");
      if (!user || !user.designation) {
        throw new Error("User or Designation not found");
      }

      // Fetch the designation details dynamically
      const designation = await Designation.findById(user.designation._id);
      if (!designation) {
        throw new Error("Designation not found");
      }

      // Fetch all attendance records for the current running month
      const attendances = await Attendance.find({
        user: userId,
        date: {
          $gte: new Date(year, month - 1, 1), // Start of the month
          $lt: new Date(year, month, 1), // First day of the next month
        },
      });

      // Fetch all approved leaves for the specified month and year
      const approvedLeaves = await Leave.find({
        userId: userId,
        status: "Approved",
        startDate: { $lte: new Date(year, month, 0) }, // Last day of the current month
        endDate: { $gte: new Date(year, month - 1, 1) }, // First day of the current month
      });

      // Calculate the total number of leave days in the current month
      const leaveDays = approvedLeaves.reduce((total, leave) => {
        const leaveStart = new Date(leave.startDate);
        const leaveEnd = new Date(leave.endDate);

        // Calculate leave days within the current month
        const monthStart = new Date(year, month - 1, 1);
        const monthEnd = new Date(year, month, 0);
        const effectiveStart = leaveStart < monthStart ? monthStart : leaveStart;
        const effectiveEnd = leaveEnd > monthEnd ? monthEnd : leaveEnd;

        const days = Math.floor((effectiveEnd - effectiveStart) / (1000 * 60 * 60 * 24)) + 1; // Calculate inclusive days
        return total + days;
      }, 0);

      // Calculate the number of Sundays and other designated off days in the month
      const offDays = this.calculateOffDays(year, month, designation.weeklyOffDay);

      // Initialize variables for aggregated values directly from schema fields
      let monthlyTotalHours = 0;
      let monthlyOvertime = 0;

      // Aggregate values directly from attendance records
      attendances.forEach((attendance) => {
        monthlyTotalHours += attendance.monthlyTotalHours || 0; // Directly using pre-calculated field
        monthlyOvertime += attendance.monthlyOvertime || 0; // Directly using pre-calculated field
      });

      // Convert aggregated values to hours
      const totalWorkedHours = monthlyTotalHours / 60;
      const totalOvertimeHours = monthlyOvertime / 60;
      const totalExpectedDays = new Date(year, month, 0).getDate(); // Total days in the current month
      const totalWorkingDays = totalExpectedDays - leaveDays - offDays; // Adjusted working days after accounting for leaves and off days
      const expectedHoursPerDay = this.calculateExpectedHoursPerDay(
        designation.workStartTime,
        designation.workEndTime
      ); // Proper calculation of expected hours per day
      const totalExpectedHours = totalWorkingDays * expectedHoursPerDay;

      // Calculate penalties based on designation rules
      const shortfallHours = Math.max(0, totalExpectedHours - totalWorkedHours);
      const shortfallPenalty = shortfallHours * (designation.leaveDeductionRate / expectedHoursPerDay);

      // Calculate overtime pay and net salary
      const overtimePay = totalOvertimeHours * designation.overtimeRate;
      const basicPay = designation.baseSalary;
      const totalPenalties = shortfallPenalty;
      const netPay = basicPay + overtimePay - totalPenalties;

      // Return the calculated salary details
      return {
        basicPay,
        shortfallPenalty,
        overtimePay,
        totalPenalties,
        netPay,
        month,
        year,
        totalWorkedHours,
        shortfallHours,
        totalOvertimeHours,
        leaveDays,
        offDays,
      };
    } catch (err) {
      throw new Error(`Error calculating salary: ${err.message}`);
    }
  }

  // Helper function to calculate the number of Sundays and other designated off days in the month
  static calculateOffDays(year, month, weeklyOffDay) {
    const offDayIndices = {
      Sunday: 0,
      Monday: 1,
      Tuesday: 2,
      Wednesday: 3,
      Thursday: 4,
      Friday: 5,
      Saturday: 6,
    };
    const offDayIndex = offDayIndices[weeklyOffDay] || 0; // Default to Sunday if not set
    let offDays = 0;

    // Iterate through the month to count off days
    for (let day = 1; day <= new Date(year, month, 0).getDate(); day++) {
      const date = new Date(year, month - 1, day);
      if (date.getDay() === offDayIndex) {
        offDays++;
      }
    }

    return offDays;
  }

  // Helper function to calculate expected hours per day based on shift start and end times
  static calculateExpectedHoursPerDay(startTime, endTime) {
    const start = this.parseTime(startTime);
    const end = this.parseTime(endTime);

    // If the shift ends after midnight, adjust the calculation
    if (end < start) {
      return 24 - start + end; // Overnight shift calculation
    }
    return end - start; // Regular shift calculation
  }

  // Helper function to parse time from HH:MM format to decimal hours
  static parseTime(timeStr) {
    const [hours, minutes] = timeStr.split(":").map(Number);
    return hours + minutes / 60;
  }
}

module.exports = SalaryService;
