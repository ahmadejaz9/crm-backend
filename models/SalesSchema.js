const mongoose = require('mongoose');

const salesSchema = new mongoose.Schema({
  saleId: {
    type: String,
    required: true,
    unique: true,
  },
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  accountName: {
    type: String,
    required: true,
  },
  servicesAddress: {
    type: String
  },
  billingAddress: {
    type: String
  },
  primaryContact: {
    type: String
  },
  altContact: {
    type: String
  },
  mobileCarrier: {
    type: String
  },
  // ['Inbound', 'Outbound', ...] configurable in FieldsSchema under CallType
  callType: {
    type: String,
  },
  // ['Bill Payment', 'Billing Support', 'Cancel Account', 'Ghost Call', 'Missed Call', 'Moving', 'New Service', 'Technical Support', 'Language Barrier', 'Wrong Number']
  purposeOfCall: {
    type: String,
  },
  // ['ADT', 'Apollo Group TV', 'Astound Broadband','AT&T', 'Boost Mobile', 'Breezeline', 'Brightspeed', 'CenturyLink', 'Comcast', 'Countrymen Communications', 'Cox Communications', 'Cricket Wireless', 'DirecTV', 'Dish Network', 'EarthLink', 'Frontier Communications', 'HughesNet', 'Mediacom', 'Metro by T-Mobile', 'Midco', 'Optimum', 'Peoples Telephone Cooperative', 'Q Link Wireless', 'Quantum Fiber', 'Sling TV', 'Sparklight', 'Spectrum', 'SuddenLink', 'Summit Broadband', 'TDS Telecom', 'T-Mobile', 'U.S. Cellular', 'Valley Telecom Group', 'Verizon', 'ViaSat', 'Vyve Broadband', 'Windstream', 'Wow', 'Ziply Fiber', 'EPB', 'Buckeye Broadband']
  currentProvider: {
    type: String,
  },
  // ['Home/Fios', 'Business', 'Mobile', 'Prepaid', 'Business Mobile', 'Business Fios']
  accountType: {
    type: String,
  },
  accountBalance: {
    type: Number
  },
  pastDue: {
    type: Number
  },
  accountNumber: {
    type: String
  },
  securityCode: {
    type: String
  },
  dueDate: {
    type: Date
  },
  nameOnCard: {
    type: String,
  },
  // ['Amex', 'Discover', 'Master', 'VISA']
  cardType: {
    type: String,
  },
  cardNo: {
    type: String
  },
  last4Digits: {
    type: String,
  },
  cvv: {
    type: Number,
  },
  expiryCard: {
    type: String,
  },
  authorizedAmount: {
    type: Number
  },
  dob: {
    type: Date,
  },
  ssn: {
    type: String,
  },
  // ['Accepted', 'Declined', 'Pending', 'Refund']
  status: {
    type: String,
  },
  receipt: {
    type: String
  },
  receiptPublicId: {
    type: String
  },
  // ['TAQ Networks (EMS)', 'Jayde Web Media', 'Seamcraft Markiting', 'Blue Flame Solutions Authorized', 'Smart Home Support', 'Blue Flame Solutions NMI', 'Seamcraft consultants']
  paymentProcessor: {
    type: String,
  },
  // ['IVR', 'Chat Support', 'Representative', 'Online Website']
  paidOver: {
    type: String,
  },
  // ['Yes', 'No']
  callBack: {
    type: String,
  },
  paymentConfirmationNumber: {
    type: String
  },
  billingTeamComments: {
    type: String
  },
  // ['Passed', 'Failed']
  qualityControl: {
    type: String,
  },
  qualityComments: {
    type: String,
  },
  assignedTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  followUp: [{
    date: {
      type: Date,
      required: true,
      default: Date.now
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    comment: {
      type: String,
      required: true
    },
    status: {
      type: String,
      default: 'pending',
      enum: ['completed', 'pending']
    }
  }],
}, { timestamps: true });  // This adds createdAt and updatedAt


const Sales = mongoose.model('Sales', salesSchema);

module.exports = Sales;