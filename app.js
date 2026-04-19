const express = require("express")
const app = express()
const cors = require("cors")
//load env file.. using process
require("dotenv").config()
app.use(express.json())
app.use(cors()) //allow all requests
const path = require("path")

const DBConnection = require("./src/utils/DBConnection")
DBConnection()

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// --- ROUTES ---
const UserRoutes = require("./src/routes/UserRoutes")
app.use("/user",UserRoutes)

const AdminRoutes = require("./src/routes/AdminRoutes");
app.use("/admin",AdminRoutes); 

const DashboardRoutes = require("./src/routes/DashboardRoutes");
app.use("/dashboard", DashboardRoutes); 

const ProductRoutes = require("./src/routes/ProductRoutes")
app.use("/",ProductRoutes)

const CategoryRoutes = require("./src/routes/CategoryRoutes"); 
app.use("/categories",CategoryRoutes);

const AuctionRoutes = require("./src/routes/AuctionRoutes")
app.use("/auctions",AuctionRoutes)

const BidRoutes = require("./src/routes/BidRoutes")
app.use("/bids",BidRoutes)

const PaymentRoutes = require("./src/routes/PaymentRoutes")
app.use("/payment",PaymentRoutes)

const TransactionRoutes = require("./src/routes/TransactionRoutes")
app.use("/transactions",TransactionRoutes)

const ReportRoutes = require("./src/routes/ReportRoutes")
app.use("/report",ReportRoutes)

const NotificationRoutes = require("./src/routes/NotificationRoutes")
app.use("/notifications",NotificationRoutes)


// 👉 BULLETPROOF AUTOMATED CRON JOB BACKGROUND WORKER
const cron = require("node-cron");
const Auction = require("./src/models/AuctionModel"); 
const Product = require("./src/models/ProductModel"); // 👉 FIXED: Added the missing Product import!

// This runs every single minute ("* * * * *")
cron.schedule("* * * * *", async () => {
  try {
    // 👉 FIXED: Converted to ISO String for bulletproof MongoDB date comparison
    const now = new Date().toISOString(); 
    
    const expiredAuctions = await Auction.find({ 
      status: "Active", 
      endTime: { $lte: now } 
    });

    if (expiredAuctions.length > 0) {
      console.log(`[SYSTEM] Found ${expiredAuctions.length} expired auctions. Updating...`);

      // 1. Update the Auctions
      await Auction.updateMany(
        { _id: { $in: expiredAuctions.map(a => a._id) } },
        { $set: { status: "Ended" } }
      );

      // 2. Sync the original Products
      const productIds = expiredAuctions.map(a => a.product);
      await Product.updateMany(
        { _id: { $in: productIds } },
        { $set: { status: "Ended" } } 
      );

      console.log(`[SYSTEM] ⏰ Auto-closed ${expiredAuctions.length} expired auction(s) and synced products.`);
    }
  } catch (error) {
    console.error("[SYSTEM] Cron Job Error:", error);
  }
});


// --- SERVER START ---
const PORT = process.env.PORT || 3000;
app.listen(PORT,()=>{
    console.log(`🚀 Server started on port ${PORT}`)
})