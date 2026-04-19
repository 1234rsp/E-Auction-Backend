const mongoose = require("mongoose")
const Schema = mongoose.Schema

const paymentSchema = new Schema(
{
  auctionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "auctions"
  },

  buyerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "users"
  },

  amount: {
    type: Number,
    required: true
  },

  paymentMode: {
    type: String,
    enum: ["card", "upi", "netbanking"]
  },

  paymentStatus: {
    type: String,
    enum: ["pending", "success", "failed"],
    default: "pending"
  }
},
{ timestamps: true }
);

module.exports = mongoose.model("payments", paymentSchema);