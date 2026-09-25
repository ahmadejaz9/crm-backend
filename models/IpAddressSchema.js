const mongoose = require("mongoose");

const ipSchema = new mongoose.Schema({
  addressName: {
    type: String,
    required: true,
  },
  address: {
    type: String,
    required: true,
  },
});

module.exports = mongoose.model("IpAddress", ipSchema);