const router = require("express").Router()
const reportController = require("../controllers/ReportController")

router.post("/report", reportController.createReport)
router.get("/report", reportController.getReports)

module.exports = router