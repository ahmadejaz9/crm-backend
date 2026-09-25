const mongoose = require("mongoose");

const AccessorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ["Mouse", "Headset", "Keyboard", "Charger"],  
    required: true,
  },
  serialNumber: {
    type: String,
  },
});
const AssetSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  assetId: {
    type: String,
    required: true,
    unique: true,
  },
  purchaseDate: {
    type: Date
  },
  warranty: {
    type: Number
  },
  warrantyEnd: {
    type: Date
  },
  amount: {
    type: Number
  },
  assignedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  status: {
    type: String,
    enum: ["Available", "Assigned", "In Repair", "Retired"],
    default: "Available",
  },
  specs: {
    os: { type: String },
    ram: { type: String },
    ssd: { type: String },
    hdd: { type: String },
    generation: { type: String },
    model: { type: String },
    processor: { type: String },
  },
  accessories: [AccessorySchema], // Adding an array of accessory objects
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

AssetSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

const Asset = mongoose.model("Asset", AssetSchema);

module.exports = Asset;
