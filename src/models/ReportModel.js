const mongoose = require("mongoose")
const Schema = mongoose.Schema

const reportSchema = new Schema(
{
  reportType: {
    type: String,
    enum: ["sales", "auction", "user", "revenue"]
  },

  generatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "users"
  },

  data: {
    type: Object
  }
},
{ timestamps: true }
);

module.exports = mongoose.model("reports", reportSchema);