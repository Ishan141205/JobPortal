import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";

import userRoutes from "./routes/userRoutes.js";
import jobRoutes from "./routes/jobRoutes.js";
import createTables from "./config/initDB.js";
import applicationRoutes from "./routes/applicationRoutes.js";


dotenv.config();
const app = express();

//security middleware
app.use(helmet());
app.use(cors({
  origin: "http://localhost:3001",
  credentials:true
}));




//middleware to use JSON
app.use(express.json());

//rate limiter
const limiter = rateLimit({
  windowMs : 60*1000,
  max : 100
})
app.use(limiter);

// create tables if not exist
createTables();

//logger 
app.use((req,res,next)=> {
  console.log(`${req.method} ${req.url}`);
  next();
})


// ROUTES
// Home route
app.get("/", (req, res) => res.send("🚀 Job Portal API is running"));
// get route : get user info
app.use("/api/users",userRoutes);
// get route : get job info 
app.use("/api/jobs",jobRoutes);
//get route : application info
app.use("/api/applications", applicationRoutes);

//error handler
app.use((err,req,res,next)=>{
  console.error("Error:", err);
  res.status(err.status||500).json({error:err.message||"Internal Server Error"});
});

// Start server
const PORT = process.env.PORT||3000;
app.listen(PORT, () => console.log("✅ Server running at http://localhost:${PORT}"));