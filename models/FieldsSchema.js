const mongoose = require('mongoose');

const fieldsSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['PurposeOfCall', 'CurrentProvider', 'AccountType', 'PaymentProcessor', 'CardType', 'QualityControl', 'Status', 'PaidOver', 'CallBack', 'Dialer', 'ExemptedCalls', 'CallType']
  },
  name: {
    type: String,
    required: true
  }
});

// Create a compound index on 'type' and 'name' to make them unique together
fieldsSchema.index({ type: 1, name: 1 }, { unique: true });

const Fields = mongoose.model('Fields', fieldsSchema);

module.exports = Fields;
