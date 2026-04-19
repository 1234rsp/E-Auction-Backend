const reportSchema = require("../models/ReportModel")

// CREATE REPORT
const createReport = async(req,res)=>{
  const report = await reportSchema.create(req.body)
  res.json(report)
}

// GET REPORTS
const getReports = async(req,res)=>{
  const reports = await reportSchema.find()
  res.json(reports)
}

module.exports = {createReport,getReports}