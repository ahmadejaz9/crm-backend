const express = require("express");
const upload = require("../middleware/MulterMiddleware");
const router = express.Router();

// Import Controllers
const UserController = require("../controllers/UserController");
const SalaryController = require("../controllers/SalaryController");
const SalesController = require("../controllers/SalesController");
const BiddingController = require("../controllers/Upwork/BiddingController");
const TrackingController = require("../controllers/Upwork/TrackingController");
const PerformanceController = require("../controllers/PerformanceController");
const DepartmentController = require("../controllers/DepartmentController");
const DesignationController = require("../controllers/DesignationController");
const AttendanceController = require("../controllers/AttendanceController");
const AuthController = require("../controllers/AuthController");
const LeaveController = require("../controllers/LeavesController");
const FieldsController = require("../controllers/FieldsController");
const AssetController = require("../controllers/AssetController");
const HolidayController = require("../controllers/HolidayController");
const ResignationController = require("../controllers/ResignationController");
const CallController = require("../controllers/CallController");
const OnboardedProjectController = require("../controllers/Upwork/OnboardedProjectController");
const bidderStatisticsController = require("../controllers/Upwork/BidderStatistics");
const agentStatisticsController = require("../controllers/Upwork/AgentStatistics");
const ChatController = require("../controllers/ChatController");
const taskController = require("../controllers/TaskController");
const IPAddressController = require("../controllers/IPAddressController");

// Homepage Route
router.get("/", (req, res) => {
  res.send("Welcome to Zolara Employee Management System...Api's Running");
});

// Authentication Routes
router.post("/auth/login", AuthController.login);

// Salary Routes
router
  .route("/api/salary")
  .get(AuthController.protect, SalaryController.getSalaries)
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    SalaryController.addSalary
  );

router.get(
  "/api/salary/user",
  AuthController.protect,
  SalaryController.getSalariesByUser
);

router
  .route("/api/salary/:id")
  .get(AuthController.protect, SalaryController.getSingleSalary)
  .patch(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    SalaryController.updateSalary
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    SalaryController.deleteSalary
  );

// Upword Routes
// Bidding...
router
  .route("/api/bids")
  .get(AuthController.protect, BiddingController.getAllBids) // Get all bids
  .post(AuthController.protect, BiddingController.createBid); // Create a new bid

router
  .route("/api/bids/:id")
  .get(AuthController.protect, BiddingController.getBidById) // Get a single bid
  .patch(AuthController.protect, BiddingController.updateBid) // Update a bid
  .delete(AuthController.protect, BiddingController.deleteBid); // Delete a bid

router.get(
  "/api/bidder-statistics",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr", "manager", "supervisor", "employee"),
  bidderStatisticsController.getBidderStatistics
);
router.get(
  "/api/agent-statistics",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr", "manager", "supervisor", "employee"),
  agentStatisticsController.getAgentStatistics
);
router.get(
  "/api/users/upwork",
  AuthController.protect, // Ensure the user is authenticated
  UserController.getUpworkUsers
);

router.post(
  "/api/users/password",
  UserController.sendResetPasswordEmail
);

router.post(
  "/api/users/reset-password",
  UserController.resetPassword
);

// Projects...
router
  .route("/api/projects")
  .get(
    AuthController.protect,
    OnboardedProjectController.getAllOnboardedProjects
  ) // Get all onboarded projects
  .post(
    AuthController.protect,
    OnboardedProjectController.createOnboardedProject
  ); // Create a new onboarded project

router
  .route("/api/projects/:id")
  .get(
    AuthController.protect,
    OnboardedProjectController.getOnboardedProjectById
  ) // Get a single onboarded project
  .patch(
    AuthController.protect,
    OnboardedProjectController.updateOnboardedProject
  ) // Update a project
  .delete(
    AuthController.protect,
    OnboardedProjectController.deleteOnboardedProject
  ); // Delete a project

// Routes for tracking
router
  .route("/api/tracking")
  .get(AuthController.protect, TrackingController.getDailyTrackings) // Get all tracking records
  .post(AuthController.protect, TrackingController.createDailyTracking); // Create a new tracking record

router
  .route("/api/tracking/:trackingId")
  .get(AuthController.protect, TrackingController.getDailyTrackingById) // Get a specific tracking record
  .patch(AuthController.protect, TrackingController.updateDailyTracking) // Update a tracking record
  .delete(TrackingController.deleteDailyTracking); // Delete a tracking record

router.patch(
  "/api/tracking/:trackingId/approve",
  TrackingController.approveDailyTracking // Approve a tracking record
);

// Fields Routes
router
  .route("/api/fields")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    FieldsController.getAllFieldsItems
  )
  .post(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    FieldsController.addFieldItem
  );

router
  .route("/api/fields/:type")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    FieldsController.getFieldItemsByType
  );

router
  .route("/api/fields/:id")
  .patch(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    FieldsController.updateFieldItem
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    FieldsController.deleteFieldItem
  );

// Sales Routes
router
  .route("/api/sales")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    SalesController.getSales
  )
  .post(
    upload.fields([{ name: "receipt", maxCount: 1 }]),
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    SalesController.addSales
  )
  .patch(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "manager",
      "supervisor",
    ),
    SalesController.updateMultilpeSales
  );

router
  .route("/api/sales/:id")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    SalesController.getSingleSale
  )
  .patch(
    upload.fields([{ name: "receipt", maxCount: 1 }]),
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    SalesController.updateSale
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    SalesController.deleteSale
  );

router
  .route("/api/sales/followUp")
  .post(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    SalesController.addFollowUpComment
  );
router
  .route("/api/sales/followUp")
  .put(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    SalesController.updateFollowUpComment
  );

// Call Routes
router
  .route("/api/call")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    CallController.getAllCalls
  )
  .post(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    CallController.addCall
  );

router
  .route("/api/call/:id")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    CallController.getCallById
  )
  .patch(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    CallController.updateCall
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    CallController.deleteCall
  );

router
  .route("/api/daily-report")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    CallController.dailyReport
  );
router
  .route("/api/user-report")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    CallController.userReport
  );

// Users Routes
router
  .route("/api/users")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    UserController.getUsers
  )
  .post(
    upload.fields([{ name: "image", maxCount: 1 }]),
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    UserController.addUser
  );

router
  .route("/api/users/:id")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    UserController.getSingleUser
  )
  .patch(
    upload.fields([
      { name: "image", maxCount: 1 },
      { name: "resume", maxCount: 1 },
      { name: "cnic", maxCount: 1 },
      { name: "expLetter", maxCount: 1 },
      { name: "degree", maxCount: 1 },
    ]),
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    UserController.updateUser
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    UserController.removeUser
  );

router.patch(
  "/api/users/:id/upwork-role",
  AuthController.protect,
  AuthController.restrictTo("admin", "manager"),
  UserController.updateUpworkRole
);

// Department Management Routes
router
  .route("/api/departments")
  .get( 
    DepartmentController.getAllDepartments
  )
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    DepartmentController.createDepartment
  );

router
  .route("/api/departments/:id")
  .get( 
    DepartmentController.getDepartmentById
  )
  .patch(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    DepartmentController.updateDepartment
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    DepartmentController.deleteDepartment
  );

// Add-Remove Employee from Department Routes
router
  .route("/api/departments/:departmentId/employees/:employeeId")
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    DepartmentController.addEmployeeToDepartment
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    DepartmentController.removeEmployeeFromDepartment
  );

// Assign Manager to Department Route
router
  .route("/api/departments/:departmentId/manager/:managerId")
  .patch(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    DepartmentController.assignManagerToDepartment
  );

// Designation Management Routes
router
  .route("/api/designations")
  .get(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    DesignationController.getAllDesignations
  )
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    DesignationController.createDesignation
  );

router
  .route("/api/designations/:id")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    DesignationController.getDesignationById
  )
  .patch(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    DesignationController.updateDesignation
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    DesignationController.deleteDesignation
  );

// Performance Review Routes
router
  .route("/api/performance-reviews")
  .get(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    PerformanceController.getAllPerformanceReviews
  )
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    PerformanceController.createPerformanceReview
  );

router
  .route("/api/performance-reviews/:id")
  .get(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    PerformanceController.getPerformanceReviewById
  )
  .patch(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    PerformanceController.updatePerformanceReview
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    PerformanceController.deletePerformanceReview
  );

router
  .route("/api/performance-reviews/user/:userId")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "hr",
      "manager",
      "supervisor",
      "employee"
    ),
    PerformanceController.getPerformanceReviewsByUserId
  );

// Attendance Routes
router
  .route("/api/attendance")
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "manager", "hr"),
    AttendanceController.createAttendance
  )
  .get(
    AuthController.protect,
    AuthController.restrictTo("admin", "manager", "hr"),
    AttendanceController.getAllAttendances
  );

router
  .route("/api/attendance/:userId")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "manager",
      "hr",
      "supervisor",
      "employee"
    ),
    AttendanceController.getAttendancesByUserId
  );

router
  .route("/api/attendance/record/:id")
  .get(
    AuthController.protect,
    AuthController.restrictTo(
      "admin",
      "manager",
      "hr",
      "supervisor",
      "employee"
    ),
    AttendanceController.getAttendanceById
  )
  .put(
    AuthController.protect,
    AuthController.restrictTo("admin", "manager", "hr"),
    AttendanceController.updateAttendance
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "manager", "hr"),
    AttendanceController.deleteAttendance
  );

// Punch In/Out Routes
router.post(
  "/api/attendance/punch-in",
  AuthController.protect,
  AuthController.restrictTo("supervisor", "employee", "admin", "hr", "manager"),
  AttendanceController.punchIn
);

router.post(
  "/api/attendance/punch-out",
  AuthController.protect,
  AuthController.restrictTo("supervisor", "employee", "admin", "hr", "manager"),
  AttendanceController.punchOut
);

// Leave Management Routes
router.post(
  "/api/leaves",
  AuthController.protect,
  AuthController.restrictTo("supervisor", "employee", "admin", "hr", "manager"),
  LeaveController.createLeave
);

router.get(
  "/api/leaves",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  LeaveController.getAllLeaves
);

router.get(
  "/api/leaves/user/:userId",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr", "manager", "supervisor", "employee"),
  LeaveController.getLeavesByUserId
);

router.get(
  "/api/leaves/:id",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr", "manager"),
  LeaveController.getLeaveById
);

router.patch(
  "/api/leaves/:id",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr", "manager"),
  LeaveController.updateLeave
);

router.patch(
  "/api/leaves/:id/approve",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  LeaveController.approveLeave
);
router.get(
  "/api/designations/department/:departmentId",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr", "manager"),
  DesignationController.getDesignationsByDepartment
);
router.patch(
  "/api/leaves/:id/reject",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  LeaveController.rejectLeave
);

router.delete(
  "/api/leaves/:id",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  LeaveController.deleteLeave
);

// Asset Management Routes
router
  .route("/api/assets")
  .get(AuthController.protect, AssetController.getAllAssets)
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    AssetController.createAsset
  );

router
  .route("/api/assets/:id")
  .get(AuthController.protect, AssetController.getAssetById)
  .patch(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr", "manager"),
    AssetController.updateAsset
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    AssetController.deleteAsset
  );

// Get Assets by User ID
router.get(
  "/api/assets/user/:userId",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr", "manager", "supervisor", "employee"),
  AssetController.getAssetsByUserId
);

// Holiday Management Routes
router
  .route("/api/holidays")
  .get(AuthController.protect, HolidayController.getAllHolidays)
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    HolidayController.createHoliday
  );

router
  .route("/api/holidays/:id")
  .get(AuthController.protect, HolidayController.getHolidayById)
  .patch(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    HolidayController.updateHoliday
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    HolidayController.deleteHoliday
  );

// Resignation Routes
router.post(
  "/api/resignations",
  AuthController.protect,
  AuthController.restrictTo("supervisor", "employee", "hr"),
  ResignationController.createResignation
);

router.get(
  "/api/resignations",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  ResignationController.getAllResignations
);

router.get(
  "/api/resignations/:id",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  ResignationController.getResignationById
);

router.patch(
  "/api/resignations/:id",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  ResignationController.updateResignation
);

router.patch(
  "/api/resignations/:id/status",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  ResignationController.updateResignationStatus
);

router.delete(
  "/api/resignations/:id",
  AuthController.protect,
  AuthController.restrictTo("admin", "hr"),
  ResignationController.deleteResignation
);

// Chat Routes
router.route("/api/chat")
  .post(AuthController.protect, ChatController.accessChat)
  .get(AuthController.protect, ChatController.fetchChats);

router.post("/api/message", 
  AuthController.protect, 
  upload.single('file'),  
  ChatController.sendMessage
);

router.delete("/api/chat/:chatId", AuthController.protect, ChatController.deleteChat);
router.post("/api/chat/removeFromGroup", AuthController.protect, ChatController.removeFromGroup);
router.post("/api/chat/makeAdmin", AuthController.protect, ChatController.makeAdmin);
router.post("/api/chat/addToGroup", AuthController.protect, ChatController.addToGroup);

router.post("/api/chat/group", AuthController.protect, ChatController.createGroupChat);

router.post("/api/message/react", AuthController.protect, ChatController.reactToMessage);

router.delete("/api/message/:messageId", AuthController.protect, ChatController.deleteMessage);

router.get("/api/message/:chatId", AuthController.protect, ChatController.allMessages);

router.put("/api/chat/groupremove", AuthController.protect, ChatController.removeFromGroup);

// Task Routes
router.post(
  "/api/tasks",
  AuthController.protect,
  taskController.createTask
);
router.delete(
  "/api/tasks/:id",
  AuthController.protect,
  taskController.deleteTaskById
);
//Get All Tasks
router.get(
  "/api/tasks",
  AuthController.protect,
  taskController.getAllTasks
);

// Get Task By Id
router.get(
  "/api/tasks/:id",
  AuthController.protect,
  taskController.getTaskById
);

router.put(
  "/api/tasks/:id",
  AuthController.protect,
  taskController.UpdateTaskById
);

// IP Address Routes
router
  .route("/api/ip-addresses")
  .get(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    IPAddressController.getAllIpAddresses
  )
  .post(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    IPAddressController.createIpAddress
  );

// Public endpoint for active IP addresses (no auth required)
router.get("/api/active-ip-addresses", IPAddressController.getActiveIpAddresses);

// Public endpoint to check if an IP address exists in the database
router.post("/api/check-ip-address", IPAddressController.checkIpAddress);

router
  .route("/api/ip-addresses/:id")
  .get(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    IPAddressController.getIpAddressById
  )
  .put(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    IPAddressController.updateIpAddressById
  )
  .delete(
    AuthController.protect,
    AuthController.restrictTo("admin", "hr"),
    IPAddressController.deleteIpAddressById
  );

module.exports = router;
