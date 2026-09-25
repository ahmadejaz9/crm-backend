const mongoose = require("mongoose");

const callSchema = new mongoose.Schema({
    callId: {
        type: String,
        required: true,
        unique: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    primaryContact: {
        type: String,
        required: [true, 'Call contact is required']
    },
    // Native, Streams
    dialer: {
        type: String
    },
    type: {
        type: String,
        required: [true, "Call type is required!"],
        enum: ["Transaction", "Dead Air", "Exempted"]
    },
    reason: {
        type: String,
        required: function () {
            return this.type === "Exempted";
        },
        default: null,
    },
    comment: {
        type: String,
    },
    sale: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Sales',
        required: function () {
            return this.type === "Transaction";
        },
        default: null,
    }
}, {timestamps: true});

callSchema.pre('save', async function (next) {
    if (this.isModified('sale')) {
        const existingCall = await this.constructor.findOne({ sale: this.sale });
        if (existingCall && existingCall._id.toString() !== this._id.toString()) {
            return next(new Error("Sale must be unique!"));
        }
    }
    next();
});

const Call = mongoose.model('Call', callSchema);

module.exports = Call;
