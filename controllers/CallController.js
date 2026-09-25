const Call = require('../models/CallSchema');
const Department = require('../models/DepartmentSchema');
const Sales = require('../models/SalesSchema');
const mongoose = require("mongoose");
const ApiFeatures = require('../utils/ApiFeatures');

module.exports = {
    addCall: async (req, res) => {
        try {
            const { primaryContact, dialer, type, reason, comment, sale } = req.body;
            const user = req.user.id;

            let savedSale = {};
            if (sale) {
                savedSale = await Sales.findOne({ saleId: sale }).select('_id');
                if (!savedSale) {
                    return res.status(404).json({ status: "fail", message: "Sale not found" });
                }
            }

            const callId = await generateUniqueCallId();

            const newCall = new Call({
                primaryContact,
                dialer,
                callId,
                user,
                type,
                reason,
                comment,
                ...(sale && { sale: savedSale._id })
            });

            await newCall.save();

            res.status(201).json({ status: "success", data: newCall });
        } catch (err) {
            console.error('Request failed:', {
                message: err.message,
                code: err.code,
                stack: err.stack,
            });
            res.status(400).json({ status: "fail", message: err.message });
        }
    },

    updateCall: async (req, res) => {
        try {

            const callId = req.params.id;
            const { primaryContact, dialer, type, reason, comment, sale } = req.body;

            const user = req.user.id;
            const userRole = req.user.role;
            const userDepartmentId = req.user.department;
            const userDepartment = await Department.findById(userDepartmentId) || {};

            const call = await Call.findById(callId).select('user');
            if (!call) {
                return res.status(404).json({ status: "fail", message: "Call not found" });
            }

            // Authorization checks
            const isCreator = call.user.toString() === user;
            const isAdmin = userRole === 'admin';
            const isManager = userRole === 'manager' && (userDepartment.type === 'sales' || userDepartment.type === 'followup');
            const isSupervisor = userRole === 'supervisor' && (userDepartment.type === 'sales' || userDepartment.type === 'followup');

            // Can Update Admin, Manager, Supervisor, Creator, Assignee
            if (!isCreator && !isAdmin && !isManager && !isSupervisor) {
                return res.status(403).json({ status: "fail", message: "You are not authorized to update this call" });
            }

            // Additional validation for "Exempted" call type
            if (type === 'Exempted' && !reason) {
                return res.status(400).json({ status: "fail", message: "Reason is required for Exempted calls" });
            }

            // Prepare the update object
            const updateFields = { primaryContact, dialer, type, reason, comment };

            if (sale) {
                const saleRes = await Sales.findOne({ saleId: sale });
                if (!saleRes) {
                    return res.status(404).json({ status: "fail", message: "Sale not found" });
                }
                updateFields.sale = saleRes._id; // Assign sale ID if found
            }

            // Update fields
            Object.keys(updateFields).forEach(key => {
                if (updateFields[key] === undefined) {
                    delete updateFields[key];
                } else {
                    call[key] = updateFields[key];
                }
            });

            // Save the document (triggers `pre('save')`)
            const updatedCall = await call.save();

            res.status(200).json({ status: "success", data: updatedCall });
        } catch (err) {
            console.error('Request failed:', {
                message: err.message,
                code: err.code,
                stack: err.stack,
            });
            res.status(500).json({ status: "fail", message: err.message });
        }
    },

    getAllCalls: async (req, res) => {
        try {
            const user = req.user.id;
            const userRole = req.user.role;
            const userDepartmentId = req.user.department;
            const userDepartment = await Department.findById(userDepartmentId) || {};

            // Check if the user is allowed to access all calls
            const isAllowed =
                userRole === 'admin' ||
                (userRole === 'manager' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
                (userRole === 'supervisor' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
                (userDepartment.type === 'quality');

            if (req.query.startDate || req.query.endDate) {
                req.query.createdAt = {};
                if (req.query.startDate) {
                    req.query.createdAt.$gte = req.query.startDate;
                    req.query.createdAt.$lte = req.query.endDate ? req.query.endDate : new Date();
                }

                if (req.query.endDate && !req.query.startDate) {
                    req.query.createdAt.$lte = req.query.endDate;
                }
            }
            delete req.query.startDate;
            delete req.query.endDate;

            let query = { ...req.query };

            if (!isAllowed) {
                query.user = user;
            }
            /* Deleting to get and count correct data, It will add later */
            delete query.page;
            delete query.limit;

            // Get the total count before applying pagination
            const total = await Call.countDocuments(query);

            // Pass the query object directly (not the result) into ApiFeatures
            let callsQuery = Call.find(query)
                .populate('sale', '-__v -followup -cardNo -cardType -cvv')
                .populate('user', 'employeeId firstName lastName email role status');

            // Apply ApiFeatures class for filtering, sorting, field limiting, and pagination
            const features = new ApiFeatures(callsQuery, req.query)
                .filter()
                .sort()
                .LimitFields()
                .Paginate();

            // Execute the query
            const calls = await features.query;

            res.status(200).json({ status: "success", total, data: calls });
        } catch (err) {
            console.error('Request failed:', {
                message: err.message,
                code: err.code,
                stack: err.stack,
            });
            res.status(500).json({ status: "fail", message: err.message });
        }
    },

    getCallById: async (req, res) => {
        try {
            const callId = req.params.id;
            const call = await Call.findById(callId)
                .populate('sale', '-__v -followup -cardNo -cardType -cvv')
                .populate('user', 'employeeId firstName lastName email role status');

            if (!call) {
                return res.status(404).json({ message: "Call not found" });
            }

            res.status(200).json({ status: "success", data: call });
        } catch (err) {
            console.error('Request failed:', {
                message: err.message,
                code: err.code,
                stack: err.stack,
            });
            res.status(500).json({ status: "fail", message: err.message });
        }
    },

    deleteCall: async (req, res) => {
        try {
            const callId = req.params.id;

            // Delete the call by ID
            const deletedCall = await Call.findByIdAndDelete(callId);

            if (!deletedCall) {
                return res.status(404).json({ message: "Call not found" });
            }

            res.status(200).json({ status: "success", data: deletedCall });
        } catch (err) {
            console.error('Request failed:', {
                message: err.message,
                code: err.code,
                stack: err.stack,
            });
            res.status(500).json({ status: "fail", message: err.message });
        }
    },

    dailyReport: async (req, res) => {
        try {
            const { startDate, endDate, callType } = req.query;

            const userRole = req.user.role;
            const userDepartmentId = req.user.department;
            const userDepartment = await Department.findById(userDepartmentId) || {};

            // Check if the user is allowed to access all calls
            const isAllowed =
                userRole === 'admin' ||
                (userRole === 'manager' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
                (userRole === 'supervisor' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
                (userDepartment.type === 'quality');

            // Can Update Admin, Manager, Supervisor, Creator, Assignee
            if (!isAllowed) {
                return res.status(403).json({ status: "fail", message: "You are not authorized to update this call" });
            }

            // Ensure the dates are provided
            if (!startDate || !endDate) {
                return res.status(400).json({ error: "Start date and end date are required." });
            }

            const report = await getDailyReport(startDate, endDate, callType); // Get report with optional callType

            // Send the report data as JSON
            res.status(200).json({ status: "success", data: report });
        } catch (err) {
            console.error('Request failed:', {
                message: err.message,
                code: err.code,
                stack: err.stack,
            });
            // Handle errors and send error response
            res.status(500).json({ error: err.message });
        }
    },

    userReport: async (req, res) => {
        try {
            const { user, date } = req.query;

            const userRole = req.user.role;
            const userDepartmentId = req.user.department;
            const userDepartment = await Department.findById(userDepartmentId) || {};

            // Check if the user is allowed to access all calls
            const isAllowed =
                userRole === 'admin' ||
                (userRole === 'manager' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
                (userRole === 'supervisor' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
                (userDepartment.type === 'quality');

            if (!isAllowed) {
                return res.status(403).json({ status: "fail", message: "You are not authorized to update this call" });
            }

            // Ensure the dates are provided
            if (!date) {
                return res.status(400).json({ error: "Date is required." });
            }
            // Ensure the dates are provided
            if (!user) {
                return res.status(400).json({ error: "User is required." });
            }

            const report = await getUserReport(user, date); // Get report for specific user

            // Send the report data as JSON
            res.status(200).json({ status: "success", data: report });
        } catch (err) {
            console.error('Request failed:', {
                message: err.message,
                code: err.code,
                stack: err.stack,
            });
            // Handle errors and send error response
            res.status(500).json({ error: err.message });
        }
    },

}

async function getDailyReport(startDate, endDate, callType) {
    try {
        const startDateUTC = new Date(startDate);
        // Day ends at 9 AM PKT (4 AM UTC), so we need previous day's 9 AM
        const startDateObject = new Date(Date.UTC(startDateUTC.getUTCFullYear(), startDateUTC.getUTCMonth(), startDateUTC.getUTCDate() - 1, 4));
        startDateObject.setUTCHours(4, 0, 0, 0);

        const endDateUTC = new Date(endDate);
        const endDateObject = new Date(Date.UTC(endDateUTC.getUTCFullYear(), endDateUTC.getUTCMonth(), endDateUTC.getUTCDate(), 4));
        endDateObject.setUTCHours(3, 59, 59, 999);

        const pipeline = [
            {
                $addFields: {
                    adjustedDate: {
                        $cond: {
                            if: {
                                $and: [
                                    { $lt: [{ $hour: { date: "$createdAt", timezone: "UTC" } }, 0] }, // Hour < 12
                                    { $lt: [{ $minute: { date: "$createdAt", timezone: "UTC" } }, 59] }, // Minute < 59
                                    { $lt: [{ $second: { date: "$createdAt", timezone: "UTC" } }, 59] }  // Second < 59
                                ]
                            },
                            then: {
                                $subtract: ["$createdAt", 24 * 60 * 60 * 1000] // Subtract a day
                            },
                            else: "$createdAt"
                        }
                    }
                }
            },
            {
                $match: {
                    adjustedDate: {
                        $gte: startDateObject, // Ensure this is set correctly
                        $lte: endDateObject    // Ensure this is set correctly
                    }
                }
            },
            {
                $lookup: {
                    from: "sales",
                    localField: "sale",
                    foreignField: "_id",
                    as: "salesDetails"
                }
            },
            {
                $unwind: {
                    path: "$salesDetails",
                    preserveNullAndEmptyArrays: true // Keep calls without a matching sale
                }
            },
            ...(callType ? [
                {
                    $match: {
                        "salesDetails.callType": callType
                    }
                }
            ] : []),
            {
                $group: {
                    _id: "$user",  // Group only by user, not by date
                    totalCalls: { $sum: 1 },
                    exemptedCalls: { $sum: { $cond: [{ $eq: ["$type", "Exempted"] }, 1, 0] } },
                    deadAirCalls: { $sum: { $cond: [{ $eq: ["$type", "Dead Air"] }, 1, 0] } },
                    transactionCalls: { $sum: { $cond: [{ $eq: ["$type", "Transaction"] }, 1, 0] } },
                    declinedTransactions: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Declined"] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    acceptedTransactions: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Accepted"] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    acceptedTransactionTotal: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Accepted"] }
                                    ]
                                },
                                "$salesDetails.authorizedAmount",
                                0
                            ]
                        }
                    },
                    declinedTransactionTotal: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Declined"] }
                                    ]
                                },
                                "$salesDetails.authorizedAmount",
                                0
                            ]
                        }
                    }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "employeeDetails"
                }
            },
            {
                $unwind: {
                    path: "$employeeDetails",
                    preserveNullAndEmptyArrays: true // Preserve if no user details found
                }
            },
            {
                $project: {
                    user: "$_id",
                    employeeName: { $concat: ["$employeeDetails.firstName", " ", "$employeeDetails.lastName"] },
                    totalCalls: 1,
                    exemptedCalls: 1,
                    deadAirCalls: 1,
                    transactionCalls: 1,
                    declinedTransactions: 1,
                    acceptedTransactions: 1,
                    acceptedTransactionTotal: 1,
                    declinedTransactionTotal: 1
                }
            },
            {
                $sort: { employeeName: 1 }  // Sort by employee name
            }
        ];


        // Execute the pipeline
        const detailedReport = await Call.aggregate(pipeline);

        // Calculate summary totals
        const summaryTotals = detailedReport.reduce((acc, curr) => {
            acc.totalCalls += curr.totalCalls || 0;
            acc.exemptedCalls += curr.exemptedCalls || 0;
            acc.deadAirCalls += curr.deadAirCalls || 0;
            acc.transactionCalls += curr.transactionCalls || 0;
            acc.declinedTransactions += curr.declinedTransactions || 0;
            acc.acceptedTransactions += curr.acceptedTransactions || 0;
            acc.acceptedTransactionTotal += curr.acceptedTransactionTotal || 0;
            acc.declinedTransactionTotal += curr.declinedTransactionTotal || 0;
            return acc;
        }, {
            totalCalls: 0,
            exemptedCalls: 0,
            deadAirCalls: 0,
            transactionCalls: 0,
            declinedTransactions: 0,
            acceptedTransactions: 0,
            acceptedTransactionTotal: 0,
            declinedTransactionTotal: 0
        });

        // Add summary as the last row
        const summaryRow = {
            user: "All Users",
            employeeName: "Summary",
            totalCalls: summaryTotals.totalCalls,
            exemptedCalls: summaryTotals.exemptedCalls,
            deadAirCalls: summaryTotals.deadAirCalls,
            transactionCalls: summaryTotals.transactionCalls,
            declinedTransactions: summaryTotals.declinedTransactions,
            acceptedTransactions: summaryTotals.acceptedTransactions,
            acceptedTransactionTotal: summaryTotals.acceptedTransactionTotal,
            declinedTransactionTotal: summaryTotals.declinedTransactionTotal
            // salesDetails: [] // Assuming no sales details for the summary row
        };

        // Return the detailed report with the summary row added
        return [...detailedReport, summaryRow];
    } catch (err) {
        throw new Error('Error generating daily report: ' + err.message);
    }
}

async function getUserReport(userId, date) {
    try {
        const dateObject = new Date(date);

        // Day ends at 9 AM PKT (4 AM UTC), so day starts at previous day's 9 AM
        const startOfDay = new Date(Date.UTC(dateObject.getUTCFullYear(), dateObject.getUTCMonth(), dateObject.getUTCDate() - 1, 4));
        startOfDay.setUTCHours(4, 0, 0, 0); // Start at previous day 9 AM PKT (4 AM UTC)

        const endOfDay = new Date(Date.UTC(dateObject.getUTCFullYear(), dateObject.getUTCMonth(), dateObject.getUTCDate(), 4));
        endOfDay.setUTCHours(3, 59, 59, 999); // End at current day 8:59:59 AM PKT (3:59:59 AM UTC)

        const pipeline = [
            {
                $match: {
                    user: mongoose.Types.ObjectId(userId), // Match specific user
                    createdAt: {
                        $gte: startOfDay, // From previous day 9 AM PKT (4 AM UTC)
                        $lte: endOfDay    // Until today 8:59:59 AM PKT (3:59:59 AM UTC)
                    }
                }
            },
            {
                $lookup: {
                    from: "sales",
                    localField: "sale",
                    foreignField: "_id",
                    as: "salesDetails"
                }
            },
            {
                $unwind: {
                    path: "$salesDetails",
                    preserveNullAndEmptyArrays: true // Keep calls without a matching sale
                }
            },
            {
                $group: {
                    _id: {
                        date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                        hour: {
                            $mod: [
                                { $add: [{ $hour: "$createdAt" }, 5] }, // Add 5 hours for UTC+5 adjustment
                                24
                            ]
                        },
                        user: "$user"
                    },
                    totalCalls: { $sum: 1 },
                    exemptedCalls: { $sum: { $cond: [{ $eq: ["$type", "Exempted"] }, 1, 0] } },
                    deadAirCalls: { $sum: { $cond: [{ $eq: ["$type", "Dead Air"] }, 1, 0] } },
                    transactionCalls: { $sum: { $cond: [{ $eq: ["$type", "Transaction"] }, 1, 0] } },
                    declinedTransactions: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Declined"] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    acceptedTransactions: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Accepted"] }
                                    ]
                                },
                                1,
                                0
                            ]
                        }
                    },
                    acceptedTransactionTotal: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Accepted"] }
                                    ]
                                },
                                "$salesDetails.authorizedAmount",
                                0
                            ]
                        }
                    },
                    declinedTransactionTotal: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $eq: ["$type", "Transaction"] },
                                        { $eq: ["$salesDetails.status", "Declined"] }
                                    ]
                                },
                                "$salesDetails.authorizedAmount",
                                0
                            ]
                        }
                    },
                    // salesDetails: { $push: "$salesDetails" }
                }
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id.user",
                    foreignField: "_id",
                    as: "employeeDetails"
                }
            },
            {
                $unwind: "$employeeDetails"
            },
            {
                $project: {
                    date: "$_id.date",
                    hour: "$_id.hour",
                    user: "$_id.user",
                    employeeName: { $concat: ["$employeeDetails.firstName", " ", "$employeeDetails.lastName"] },
                    totalCalls: 1,
                    exemptedCalls: 1,
                    deadAirCalls: 1,
                    transactionCalls: 1,
                    declinedTransactions: 1,
                    acceptedTransactions: 1,
                    acceptedTransactionTotal: 1,
                    declinedTransactionTotal: 1,
                    // salesDetails: 1
                }
            },
            {
                $sort: { date: 1, hour: 1 } // Sort by date and hour
            }
        ];

        // Execute the pipeline
        const detailedReport = await Call.aggregate(pipeline);

        // Calculate summary totals
        const summaryTotals = detailedReport.reduce((acc, curr) => {
            acc.totalCalls += curr.totalCalls || 0;
            acc.exemptedCalls += curr.exemptedCalls || 0;
            acc.deadAirCalls += curr.deadAirCalls || 0;
            acc.transactionCalls += curr.transactionCalls || 0;
            acc.declinedTransactions += curr.declinedTransactions || 0;
            acc.acceptedTransactions += curr.acceptedTransactions || 0;
            acc.acceptedTransactionTotal += curr.acceptedTransactionTotal || 0;
            acc.declinedTransactionTotal += curr.declinedTransactionTotal || 0;
            return acc;
        }, {
            totalCalls: 0,
            exemptedCalls: 0,
            deadAirCalls: 0,
            transactionCalls: 0,
            declinedTransactions: 0,
            acceptedTransactions: 0,
            acceptedTransactionTotal: 0,
            declinedTransactionTotal: 0
        });

        // Add summary as the last row
        const summaryRow = {
            user: "All Users",
            employeeName: "Summary",
            totalCalls: summaryTotals.totalCalls,
            exemptedCalls: summaryTotals.exemptedCalls,
            deadAirCalls: summaryTotals.deadAirCalls,
            transactionCalls: summaryTotals.transactionCalls,
            declinedTransactions: summaryTotals.declinedTransactions,
            acceptedTransactions: summaryTotals.acceptedTransactions,
            acceptedTransactionTotal: summaryTotals.acceptedTransactionTotal,
            declinedTransactionTotal: summaryTotals.declinedTransactionTotal
            // salesDetails: [] // Assuming no sales details for the summary row
        };

        // Return the detailed report with the summary row added
        return [...detailedReport, summaryRow];

    } catch (err) {
        throw new Error('Error generating user report: ' + err.message);
    }
};


async function generateUniqueCallId() {
    let uniqueCallId;
    let isUnique = false;

    while (!isUnique) {
        // Generate a new callId
        uniqueCallId = `CAL${generateUniqueId(6)}`;

        // Check if the callId already exists
        const existingCall = await Call.findOne({ callId: uniqueCallId });
        if (!existingCall) {
            isUnique = true; // Found a unique callId
        }
    }

    return uniqueCallId;
}

function generateUniqueId(length) {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let uniqueId = '';

    for (let i = 0; i < length; i++) {
        const isNumber = Math.random() < 0.3; // 30% chance to be a number
        if (isNumber) {
            uniqueId += Math.floor(Math.random() * 10).toString(); // Add random number (0-9)
        } else {
            const randomIndex = Math.floor(Math.random() * characters.length);
            uniqueId += characters[randomIndex]; // Add random letter
        }
    }

    return uniqueId;
}