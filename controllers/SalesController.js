const Department = require("../models/DepartmentSchema");
const Sales = require("../models/SalesSchema");
const ApiFeatures = require("../utils/ApiFeatures");
const cloudinary = require("../utils/cloudinary");

module.exports = {
  addSales: async (req, res) => {
    const employeeId = req.user.id;
    let saleCreated = false;
    let receipt;
    let receiptPublicId;
    const MAX_RETRIES = 3
    let retryCount = 0;

    const {
      accountName,
      servicesAddress,
      billingAddress,
      primaryContact,
      altContact,
      mobileCarrier,
      callType,
      purposeOfCall,
      currentProvider,
      accountType,
      accountBalance,
      pastDue,
      accountNumber,
      securityCode,
      dueDate,
      nameOnCard,
      cardType,
      cardNo,
      last4Digits,
      cvv,
      expiryCard,
      authorizedAmount,
      dob,
      ssn,
      status,
      paymentProcessor,
      paidOver,
      callBack,
      paymentConfirmationNumber,
      billingTeamComments,
    } = req.body;

    // Handle receipt upload
    if (req.files && req.files.receipt) {
      try {
        const receiptUpload = await cloudinary.uploader.upload(req.files.receipt[0].path);
        receipt = receiptUpload.secure_url;
        receiptPublicId = receiptUpload.public_id;
      } catch (err) {
        console.error('Request failed:', {
          message: err.message,
          code: err.code,
          stack: err.stack,
        });
        return res.status(400).json({ status: "fail", message: err.message });
      }
    }

    // Retry loop for generating unique saleId
    while (!saleCreated && retryCount < MAX_RETRIES) {  // Loop until sale is created or retry limit reached
      let saleId = `SAL${generateUniqueId(6)}`;  // Generate a new saleId
      retryCount++;

      try {
        const newSales = new Sales({
          saleId,
          employeeId,
          accountName,
          servicesAddress,
          billingAddress,
          primaryContact,
          altContact,
          mobileCarrier,
          callType,
          purposeOfCall,
          currentProvider,
          accountType,
          accountBalance,
          pastDue,
          accountNumber,
          securityCode,
          dueDate,
          cardType,
          nameOnCard,
          cardNo,
          last4Digits,
          cvv,
          expiryCard,
          authorizedAmount,
          dob,
          ssn,
          status,
          receipt,
          receiptPublicId,
          paymentProcessor,
          paidOver,
          callBack,
          paymentConfirmationNumber,
          billingTeamComments,
        });

        const sales = await newSales.save();  // Attempt to save the sale

        if (sales) {
          saleCreated = true;  // Mark sale as created
          return res.status(201).json({ status: "success", data: sales });  // Send response after success
        }

      } catch (err) {
        if (err.code === 11000) {
          console.log('Duplicate saleId detected. Retrying with a new saleId...');
          continue;
        }
        console.error('Request failed:', {
          message: err.message,
          code: err.code,
          stack: err.stack,
        });

        // Handle other errors and send a response
        return res.status(400).json({ status: "fail", message: err.message });
      }
    }

    // If retry limit reached, send an error response
    if (!saleCreated) {
      return res.status(400).json({ status: "fail", message: "Failed to create sale after multiple attempts" });
    }
  },

  getSales: async (req, res) => {
    try {
      const userId = req.user.id;
      const userRole = req.user.role;
      const userDepartmentId = req.user.department;
      const userDepartment = await Department.findById(userDepartmentId) || {};
      const isAllowed =
        userRole === 'admin' ||
        (userRole === 'manager' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
        (userRole === 'supervisor' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
        (userDepartment.type === 'quality');

      if (userDepartment.type === 'followup' && userRole === 'employee') {
        if (!req.query.createdAt) req.query.createdAt = {};
        const currentDate = new Date();
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(currentDate.getMonth() - 3);
        req.query.createdAt.$gte = threeMonthsAgo.toISOString();
      }

      let query = { ...req.query };

      // Filter sales based on department and role
      if (userDepartment.type === 'quality' || isAllowed) {
        // No modification to query for admin or quality department
      } else if (userDepartment.type === 'followup') {
        query.assignedTo = userId;
      }
      else {
        query.employeeId = userId;
      }

      if (query.last4Digits || query.cardNo) {
        delete query.employeeId;
      }

      /* Deleting to get and count correct data, It will add later */
      delete query.page;
      delete query.limit;

      // Count total sales based on the filters (before pagination)
      const total = await Sales.countDocuments(query);

      // Query sales with filtering applied
      let salesQuery = Sales.find(query)
        .populate('employeeId', 'firstName lastName')
        .populate('assignedTo', 'employeeId firstName lastName role')
        .populate({
          path: 'followUp.assignee',
          select: 'employeeId firstName lastName role'
        });

      // Exclude sensitive card details for non-admin roles
      if (userRole !== 'admin') {
        salesQuery = salesQuery.select('-cardNo -cardType -cvv');
      } else {
        salesQuery = salesQuery.select('-cvv');
      }

      // Apply filtering, sorting, field limiting, and pagination
      const features = new ApiFeatures(salesQuery, req.query)
        .filter()
        .sort()
        .LimitFields()
        .Paginate();

      // Execute the query
      const sales = await features.query;

      // Add employee names to the sales data
      const salesWithEmployeeName = sales.map(sale => ({
        ...sale._doc,
        employeeName: `${sale.employeeId.firstName} ${sale.employeeId.lastName}`,
      }));

      // Return the response with the total number of filtered sales and the paginated sales data
      res.status(200).json({
        status: 'success',
        total, // Total sales count after filtering, before pagination
        data: salesWithEmployeeName
      });
    } catch (err) {
      console.error('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      // Handle any errors that occur during the process
      res.status(500).json({ status: 'fail', message: err.message });
    }
  },

  /*** Read Single Sale ***/
  getSingleSale: async (req, res) => {
    try {
      const userRole = req.user.role;

      let saleQuery = Sales.findById(req.params.id)
        .populate('employeeId', 'firstName lastName')
        .populate('assignedTo', 'employeeId firstName lastName role')
        .populate({
          path: 'followUp.assignee',
          select: 'employeeId firstName lastName role'
        });

      if (userRole !== 'admin') {
        saleQuery = saleQuery.select('-cardNo -cardType -cvv');
      } else {
        saleQuery = saleQuery.select('-cvv');
      }

      const sale = await saleQuery;

      if (!sale) {
        return res.status(404).json({ status: "fail", message: "Sale not found" });
      }

      const saleWithEmployeeName = {
        ...sale._doc,
        employeeName: `${sale.employeeId.firstName} ${sale.employeeId.lastName}`
      };

      res.status(200).json({ status: "success", data: saleWithEmployeeName });
    } catch (err) {
      console.error('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  updateSale: async (req, res) => {
    try {
      const sale = await Sales.findById(req.params.id).select('employeeId');

      if (!sale) {
        return res.status(404).json({ status: "fail", message: "Sale not found" });
      }

      const userId = req.user.id;
      const userRole = req.user.role;
      const updateData = req.body;

      const userDepartmentId = req.user.department;
      const userDepartment = await Department.findById(userDepartmentId) || {};

      const isCreator = sale.employeeId.toString() === userId;
      const isQualityControlDept = userDepartment.type === 'quality';
      const isFollowUpDept = userDepartment.type === 'followup';
      const isAllowed =
        userRole === 'admin' ||
        (userRole === 'manager' && (userDepartment.type === 'sales' || userDepartment.type === 'followup')) ||
        (userRole === 'supervisor' && (userDepartment.type === 'sales' || userDepartment.type === 'followup'))

      // Quality Control Department: Can only update qualityControl and qualityComments
      if (isQualityControlDept && !isAllowed) {
        if (Object.keys(updateData).some(key => !['_id', 'qualityControl', 'qualityComments'].includes(key))) {
          return res.status(403).json({ status: "fail", message: "You are not authorized to update other fields" });
        }
      }

      // Follow Up Department: Can only update followup field
      if (isFollowUpDept && !isAllowed) {
        if (Object.keys(updateData).some(key => key !== 'followup')) {
          return res.status(403).json({ status: "fail", message: "You are not authorized to update other fields" });
        }
      }

      // Sale Creator: Can only update specific fields
      if (isCreator && !isAllowed) {
        if (Object.keys(updateData).some(key => ['qualityControl', 'qualityComments', 'followup'].includes(key))) {
          return res.status(403).json({ status: "fail", message: "You are not authorized to update other fields" });
        }
      }

      // Non-allowed users (not creator, not admin, not manager, not supervisor) can't update
      if (!isAllowed && !isCreator && !isQualityControlDept && !isFollowUpDept) {
        return res.status(403).json({ status: "fail", message: "You are not authorized to update this sale" });
      }

      if (req.files) {
        if (req.files.receipt) {
          const receiptUpload = await cloudinary.uploader.upload(req.files.receipt[0].path);
          updateData.receipt = receiptUpload.secure_url;
          updateData.receiptPublicId = receiptUpload.public_id;
        }
      }

      const updatedSale = await Sales.findByIdAndUpdate(req.params.id, updateData, {
        new: true,
        runValidators: true,
      }).populate('employeeId', 'firstName lastName');

      const responseSale = {
        ...updatedSale._doc,
        employeeName: `${updatedSale.employeeId.firstName} ${updatedSale.employeeId.lastName}`
      };

      res.status(200).json({ status: "success", data: responseSale });
    } catch (err) {
      console.error('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      res.status(400).json({ status: "fail", message: err.message });
    }
  },

  updateMultilpeSales: async (req, res) => {
    const { ids, field, value } = req.body;
    try {
      const updatedSales = await Sales.updateMany(
        { _id: { $in: ids } },
        { [field]: value },
      );
      res.status(200).json({ status: "success", data: updatedSales });
    } catch (err) {
      console.error('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  /*** Delete Sale ***/
  deleteSale: async (req, res) => {
    try {
      const result = await Sales.findByIdAndDelete(req.params.id);
      if (!result) {
        return res.status(404).json({ status: "fail", message: "Sale not found" });
      }
      res.status(200).json({ status: "success", message: "Sale item deleted" });
    } catch (err) {
      console.error('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  addFollowUpComment: async (req, res) => {
    try {
      console.log('hit addFollowUpComment');
      const { saleId, comment, status } = req.body; // Get saleId from request parameters
      const userId = req.user._id;

      // Create the new comment
      const newComment = {
        date: new Date(),
        assignee: userId,
        comment,
        status,
      };

      const updatedSale = await Sales.findOneAndUpdate(
        { _id: saleId, assignedTo: userId }, // Combine existence and authorization check
        { $push: { followUp: newComment } },
        { new: true, runValidators: true }
      );

      if (!updatedSale) {
        return res.status(404).json({ message: "Sale not found or not authorized." });
      }

      // Return the updated sale
      res.status(200).json({
        status: "success",
        data: updatedSale
      });
    } catch (err) {
      console.error('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      console.log('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      res.status(400).json({
        status: "fail",
        message: "Error adding follow-up comment.",
        error: err.message
      });
    }
  },

  updateFollowUpComment: async (req, res) => {
    try {
      console.log('hit updateFollowUpComment');
      const { saleId, commentId, comment, status } = req.body; // Get commentId from request body
      const userId = req.user._id; // Assuming user ID is available in the request object (e.g., from a JWT token)

      // Validate input
      if (!saleId || !commentId || !comment || !status) {
        return res.status(400).json({ message: "Sale ID, comment ID, Status and at least one field comment are required." });
      }

      const updatedSale = await Sales.findOneAndUpdate(
        {
          _id: saleId, // Find the sale by ID
          "followUp._id": commentId, // Find the specific comment by ID
          assignedTo: userId // Check if the user is authorized to update the comment
        },
        {
          $set: {
            "followUp.$.comment": comment, // Update the comment
            "followUp.$.status": status // Update the status
          }
        },
        {
          new: true, // Return the updated document
          runValidators: true // Run validation on the updated fields
        }
      );

      // If updatedSale is null, the sale wasn't found or the user is unauthorized
      if (!updatedSale) {
        return res.status(404).json({ message: "Sale or follow-up comment not found, or you are not authorized to update this comment." });
      }

      // Return the updated sale
      res.status(200).json({
        status: "success",
        data: updatedSale
      });
    } catch (err) {
      console.error('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      console.log('Request failed:', {
        message: err.message,
        code: err.code,
        stack: err.stack,
      });
      res.status(400).json({
        status: "fail",
        message: "Error updating follow-up comment.",
        error: err.message
      });
    }
  }

};

function generateUniqueId(length) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let uniqueId = '';

  for (let i = 0; i < length; i++) {
    const isNumber = Math.random() < 0.3;
    if (isNumber) {
      uniqueId += Math.floor(Math.random() * 10).toString();
    } else {
      const randomIndex = Math.floor(Math.random() * characters.length);
      uniqueId += characters[randomIndex];
    }
  }

  return uniqueId;
}