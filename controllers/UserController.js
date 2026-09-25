// src/controllers/UserController.js

const User = require("../models/UsersSchema");
const crypto = require("crypto");
const mongoose = require("mongoose");
const cloudinary = require("../utils/cloudinary");
const sendEmail = require("../utils/emailService");
const ApiFeatures = require("../utils/ApiFeatures");

module.exports = {
  // Add User to Database
  addUser: async (req, res) => {
    try {
      const {
        email,
        firstName,
        lastName,
        role,
        department,
        designation,
        salary,
        gender,
        dateOfJoining,
        dateOfBirth,
        address,
        contactNumber,
        emergencyContact,
        zipCode,
        phone,
        experience,
        education,
        weeklyOffDays,
        startTime,
        endTime,
      } = req.body;

      let image = null;
      let imageId = null;

      if (!firstName || !lastName || !email) {
        return res.status(400).json({
          status: "failed",
          message: "Please provide first name, last name, and email",
        });
      }

      const passwordLength = 16;
      const plainPassword = crypto
        .randomBytes(passwordLength)
        .toString("base64")
        .slice(0, passwordLength)
        .replace(/[^a-zA-Z0-9]/g, "");

      const employeeId = `EMP${Math.floor(1000 + Math.random() * 9000)}`;

      if (req.files) {
        if (req.files.image) {
          const imageUpload = await cloudinary.uploader.upload(
            req.files.image[0].path
          );
          image = imageUpload.secure_url;
          imageId = imageUpload.public_id;
        }
      }

      const newUser = new User({
        firstName,
        lastName,
        email,
        password: plainPassword,
        role,
        department: department ? mongoose.Types.ObjectId(department) : null,
        designation: designation ? mongoose.Types.ObjectId(designation) : null,
        salary,
        dateOfJoining,
        dateOfBirth,
        address,
        contactNumber,
        emergencyContact,
        gender,
        zipCode,
        phone,
        experience: experience ? JSON.parse(experience) : [],
        education: education ? JSON.parse(education) : [],
        image,
        imageId,
        employeeId,
        weeklyOffDays,
        startTime,
        endTime,
      });

      const user = await newUser.save();

      // Send welcome email
      const emailSubject = "Welcome to Zolara Employee Management System";

      try {
        const emailResponse = await sendEmail({
          email: user.email,
          subject: emailSubject,
          html: emailTemplate(firstName, email, plainPassword),
        });
        console.log("emailResponse",emailResponse);
        // Respond with success and email response
        res.status(201).json({
          status: "success",
          data: {
            user,
            password: plainPassword,
            emailResponse: emailResponse.response,
          },
        });
      } catch (emailError) {
        res.status(500).json({
          status: "failed",
          message: "User created, but email sending failed",
          error: emailError.message,
        });
      }
    } catch (err) {
      if (err.name === "MongoServerError" && err.code === 11000) {
        res
          .status(400)
          .json({ status: "fail", message: "User already exists" });
      } else {
        res.status(400).json({ status: "fail", message: err.message });
      }
    }
  },

  // Get Users from Database
  getUsers: async (req, res) => {
    try {
      console.log('Users are here----->', req.user);
      const user = req.user;
      const { role } = req.query;
      let query = { ...req.query };

      
      // Filter users by role if specified
      if (role) {
        query.role = role;
      }
     
      /* Deleting to get and count correct data, It will add later */
      delete query.page;
      delete query.limit;
      delete query.sort;
      delete query.fields;
      
      // Query for total users count (without pagination) 
      let countQuery = query;
      if (user.role === "employee" || user.role === "supervisor") {
        userQuery = User.find(query)
          .select("_id lastName firstName employeeId upworkRole")
          .populate("department", "-__v");
      }
      else if (user.role === 'manager') {
        // Manager gets only active users from their department
        userQuery = User.find({ 
          department: user.department,
          status: "active" 
        }).select('-password').populate("department", "-__v");
        countQuery = { 
          department: user.department,
          status: "active" 
        };
      }
      
      else {
        userQuery = User.find(query)
          .populate("department", "-__v")
          .populate("attendance", "-__v")
          .populate("designation", "title")
          .populate("performanceReviews", "-__v");
      }
      const totalUsers = await User.countDocuments(countQuery);
      // Apply filtering, sortings, field limiting, and pagination
      const features = new ApiFeatures(User.find(userQuery), req.query)
        .filter()
        .sort()
        .LimitFields()
        .Paginate();

      // Execute the query 
      const users = await features.query;
      // Return the total count and paginated results
      res.status(200).json({
        status: "success",
        total: totalUsers,
        results: users.length,
        data: { users },
        currentPage: req.query.page,
        totalPages: Math.ceil(totalUsers / req.query.limit),
      });
    } catch (err) {
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  // Get a Single User
  getSingleUser: async (req, res) => {
    try {
      const user = await User.findById(req.params.id)
        .populate("department", "-__v")
        .populate("designation", "title")
        .populate("attendance", "-__v")
        .populate("performanceReviews", "-__v");
      if (!user) {
        return res
          .status(404)
          .json({ status: "fail", message: "User not found" });
      }
      res.status(200).json({
        status: "success",
        data: { user },
      });
    } catch (err) {
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  // Update User
  updateUser: async (req, res) => {
    try {
      const updatedData = req.body;
      const user = req.user;

      // First, find the user by ID
      let employee = await User.findById(req.params.id);

      if (!employee) {
        return res
          .status(404)
          .json({ status: "fail", message: "User not found" });
      }

      let existingDocuments = employee.documents[0] || {};

      updatedData.documents = {
        resume: existingDocuments.resume || undefined,
        cnic: existingDocuments.cnic || undefined,
        expLetter: existingDocuments.expLetter || undefined,
        degree: existingDocuments.degree || undefined,
      };
      if (req.files) {
        if (req.files.image) {
          const imageUpload = await cloudinary.uploader.upload(
            req.files.image[0].path
          );
          updatedData.image = imageUpload.secure_url;
          updatedData.imageId = imageUpload.public_id;
        }

        if (req.files.resume) {
          const resumeUpload = await cloudinary.uploader.upload(
            req.files.resume[0].path,
            {
              resource_type: "raw",
            }
          );
          updatedData.documents.resume = {
            url: resumeUpload.secure_url,
            public_id: resumeUpload.public_id,
          };
        }

        if (req.files.cnic) {
          const cnicUpload = await cloudinary.uploader.upload(
            req.files.cnic[0].path,
            {
              resource_type: "raw",
            }
          );
          updatedData.documents.cnic = {
            url: cnicUpload.secure_url,
            public_id: cnicUpload.public_id,
          };
        }

        if (req.files.expLetter) {
          const expLetterUpload = await cloudinary.uploader.upload(
            req.files.expLetter[0].path,
            {
              resource_type: "raw",
            }
          );
          updatedData.documents.expLetter = {
            url: expLetterUpload.secure_url,
            public_id: expLetterUpload.public_id,
          };
        }

        if (req.files.degree) {
          const degreeUpload = await cloudinary.uploader.upload(
            req.files.degree[0].path,
            {
              resource_type: "raw",
            }
          );
          updatedData.documents.degree = {
            url: degreeUpload.secure_url,
            public_id: degreeUpload.public_id,
          };
        }
      }

      let allowedFields = {
        firstName: true,
        lastName: true,
        password: true,
        salary: true,
        dateOfJoining: true,
        dateOfBirth: true,
        address: true,
        phone: true,
        gender: true,
        emergencyContact: true,
        education: true,
        experience: true,
        zipCode: true,
        image: true,
        imageId: true,
        documents: true,
        upworkRole: true
      };
      
      // Role hierarchy based access control logic for role field
      // 1. Check if attempting to change role
      if (updatedData.role && updatedData.role !== employee.role) {
        // Check if user is trying to update their own role
        if (user._id.toString() === employee._id.toString()) {
          return res
            .status(403)
            .json({ status: "fail", message: "You cannot change your own role" });
        }
        
        // Check permissions based on role hierarchy
        const roleHierarchy = { 
          "employee": 1, 
          "supervisor": 1,
          "manager": 2, 
          "hr": 3, 
          "admin": 4 
        };
        
        const actorRoleWeight = roleHierarchy[user.role] || 0;
        const targetNewRoleWeight = roleHierarchy[updatedData.role] || 0;
        
        // Implement role-based restrictions - consolidated checks
        let hasPermission = true;
        
        if (user.role === "employee" || user.role === "supervisor") {
          // Employees and supervisors can't change any roles
          hasPermission = false;
        } else if (user.role === "hr") {
          // HR can change employees and managers, not admins
          if (employee.role === "admin") {
            hasPermission = false;
          }
        } else if (user.role === "manager") {
          // Managers can change roles of employees but not HR, other managers, or admins
          if (employee.role === "hr" || employee.role === "manager" || employee.role === "admin") {
            hasPermission = false;
          }
        }
        
        // Return error if no permission
        if (!hasPermission) {
          return res
            .status(403)
            .json({ status: "fail", message: "You don't have permission to change this role" });
        }
        // Admins can change anyone's role except their own (already checked above)
        
        // Check if trying to set a role with equal or higher weight than actor
        if (targetNewRoleWeight >= actorRoleWeight && user.role !== "admin") {
          return res
            .status(403)
            .json({ 
              status: "fail", 
              message: "You don't have permission to change this role" 
            });
        }
      }
      
      // Add role and other admin fields only for authorized users
      if (user.role !== "employee" && user.role !== "supervisor") {
        allowedFields = {
          ...allowedFields,
          department: true,
          designation: true,
          status: true,
          weeklyOffDays: true,
          startTime: true,
          endTime: true,
          upworkRole: true
        };
        
        // Only add role to allowed fields if they passed all the checks above
        if (updatedData.role) {
          allowedFields.role = true;
        }
      }

      if (updatedData.education) {
        updatedData.education = JSON.parse(updatedData.education);
      }
      if (updatedData.experience) {
        updatedData.experience = JSON.parse(updatedData.experience);
      }

      let filteredData = {};
      Object.keys(updatedData).forEach((field) => {
        if (allowedFields[field]) {
          if (
            (field === "department" || field === "designation") &&
            updatedData[field]
          ) {
            filteredData[field] = mongoose.Types.ObjectId(updatedData[field]);
          } else {
            filteredData[field] = updatedData[field];
          }
        }
      });

      employee = await User.findByIdAndUpdate(req.params.id, filteredData, {
        new: true,
        runValidators: true,
      })
        .populate("department", "name")
        .populate("designation", "title")
        .populate("attendance", "-__v")
        .populate("performanceReviews", "-__v");

      res.status(200).json({
        status: "success",
        data: { employee },
      });
    } catch (err) {
      res.status(400).json({ status: "fail", message: err.message });
    }
  },

  // Remove a User
  removeUser: async (req, res) => {
    try {
      const user = await User.findByIdAndDelete(req.params.id);
      if (!user) {
        return res
          .status(404)
          .json({ status: "fail", message: "User not found" });
      }
      res
        .status(204)
        .json({ status: "success", data: "User deleted Successfully!" });
    } catch (err) {
      res.status(500).json({ status: "fail", message: err.message });
    }
  },

  // Add Attendance for a User
  addAttendance: async (req, res) => {
    try {
      const { userId, date, punches, breaks, overtime } = req.body;

      const newAttendance = new Attendance({
        user: userId,
        date,
        punches,
        breaks,
        overtime,
      });
      const savedAttendance = await newAttendance.save();

      await User.findByIdAndUpdate(
        userId,
        { $push: { attendance: savedAttendance._id } },
        { new: true, useFindAndModify: false }
      );

      res.status(201).json({
        status: "success",
        data: { attendance: savedAttendance },
      });
    } catch (err) {
      res.status(400).json({ status: "fail", message: err.message });
    }
  },

  getUpworkUsers: async (req, res) => {
    try {
      const { upworkRole, department } = req.query;

      const query = { status: "active" };

      // Filter by upworkRole if provided
      if (upworkRole) {
        query.upworkRole = upworkRole;
      }

      // Filter by department if provided
      if (department) {
        query.department = mongoose.Types.ObjectId(department);
      }

      const users = await User.find(query).select(
        "employeeId firstName lastName email role upworkRole department gender dateOfJoining"
      ) .populate("designation", "title");

      res.status(200).json({
        status: "success",
        results: users.length,
        data: { users },
      });
    } catch (error) {
      res.status(500).json({
        status: "failed",
        message: error.message,
      });
    }
  },

  updateUpworkRole: async (req, res) => {
    try {
      const { id } = req.params;
      const { upworkRole } = req.body;

      // Validate role
      const validRoles = ["manager", "floor manager", "agent", "bidder"];
      if (!validRoles.includes(upworkRole)) {
        return res.status(400).json({
          status: "failed",
          message: `Invalid role: ${upworkRole}`,
        });
      }

      // Update user's Upwork role
      const user = await User.findByIdAndUpdate(
        id,
        { upworkRole },
        { new: true, runValidators: true }
      );

      if (!user) {
        return res.status(404).json({
          status: "failed",
          message: "User not found",
        });
      }

      res.status(200).json({
        status: "success",
        message: "Upwork role updated successfully",
        data: user,
      });
    } catch (error) {
      res.status(500).json({
        status: "failed",
        message: error.message,
      });
    }
  },

  // Reset-password by sending email
  sendResetPasswordEmail: async (req, res) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          status: "fail",
          message: "Email is required"
        });
      }

      const user = await User.findOne({ email });

      if (!user) {
        return res.status(404).json({
          status: "fail",
          message: "User not found"
        });
      }

      // Generate reset token
      const resetToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = resetToken;
      user.resetPasswordExpires = Date.now() + 60 * 60 * 1000;
      await user.save({ validateBeforeSave: false });

      // Frontend reset URL
      const resetUrl = `${process.env.BASE_URL}/reset-password/${resetToken}`;

      // Send reset email
      try {
        await sendEmail({
          email: user.email,
          subject: "Password Reset Request",
          html: passwordResetTemplate(user.firstName, resetUrl)
        });

        res.status(200).json({
          status: "success",
          message: "Password reset link sent to email"
        });
      } catch (error) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save({ validateBeforeSave: false });

        return res.status(500).json({
          status: "fail",
          message: "Error sending email"
        });
      }
    } catch (error) {
      res.status(500).json({
        status: "failed",
        message: error.message
      });
    }
  },

  //Reset Password
  resetPassword: async (req, res) => {
    try {
      const { token, password } = req.body;

      if (!token || !password) {
        return res.status(400).json({
          status: "fail",
          message: "Token and new password are required"
        });
      }

      const user = await User.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() }
      });

      if (!user) {
        return res.status(400).json({
          status: "fail",
          message: "Invalid or expired reset token"
        });
      }

      // Update password and clear reset token
      user.password = password;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      res.status(200).json({
        status: "success",
        message: "Password updated successfully"
      });
    } catch (error) {
      res.status(500).json({
        status: "failed",
        message: error.message
      });
    }
  },

};



const passwordResetTemplate = (firstName, resetUrl) => `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f4f4f4; border-radius: 8px;">
        <div style="background-color: #cb6ce6; padding: 15px; border-radius: 8px 8px 0 0;">
          <h2 style="color: #fff; margin: 0; font-size: 24px; text-align: center;">Password Reset Request</h2>
        </div>
        <div style="padding: 20px; background-color: #fff; border-radius: 0 0 8px 8px;">
          <p style="font-size: 16px; color: #333;">Hello <strong>${firstName}</strong>,</p>
          <p style="font-size: 16px; color: #333;">We received a request to reset your password. Click the button below to reset it:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background-color: #cb6ce6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
          </div>
          <p style="font-size: 16px; color: #333;">This link will expire in 1 hour for security reasons.</p>
          <p style="font-size: 16px; color: #333;">Best regards,</p>
          <p style="font-size: 16px; color: #cb6ce6;"><strong>Zolara Team</strong></p>
        </div>
      </div>
    `;

const emailTemplate = (firstName, email, plainPassword) => `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f4f4f4; border-radius: 8px;">
        <div style="background-color: #cb6ce6; padding: 15px; border-radius: 8px 8px 0 0;">
          <h2 style="color: #fff; margin: 0; font-size: 24px; text-align: center;">Welcome to Zolara</h2>
        </div>
        <div style="padding: 20px; background-color: #fff; border-radius: 0 0 8px 8px;">
          <p style="font-size: 16px; color: #333;">Hello <strong>${firstName}</strong>,</p>
          <p style="font-size: 16px; color: #333;">We're excited to have you on board! Your account has been created successfully.</p>
          <p style="font-size: 16px; color: #333;">Here are your login credentials:</p>
          <ul style="font-size: 16px; color: #333; list-style-type: none; padding: 0;">
          <strong>CRM: </strong> <a href="https://www.zolaratechsystem.com/">https://www.zolaratechsystem.com/</a>
            <li><strong>Email:</strong> ${email}</li>
            <li><strong>Password:</strong> ${plainPassword}</li>
          </ul>
          <p style="font-size: 16px; color: #333;">If you have any questions or need assistance, feel free to reach out to us.</p>
          <p style="font-size: 16px; color: #333;">Best regards,</p>
          <p style="font-size: 16px; color: #cb6ce6;"><strong>Zolara Team</strong></p>
        </div>
        <div style="background-color: #cb6ce6; padding: 10px; border-radius: 0 0 8px 8px; text-align: center; color: #fff;">
          <p style="font-size: 14px; margin: 0;">Zolara Employee Management System</p>
        </div>
      </div>
    `;
