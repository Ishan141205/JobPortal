import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import { applyJob, getJobApplications, acceptApplication, rejectApplication } from "../controllers/applicationController.js";

const router = express.Router();

// seeker applies for job
router.post("/", authMiddleware, requireRole("seeker"), applyJob);

// employer views applications for their job
router.get("/:jobId", authMiddleware, requireRole("employer"), getJobApplications);

//accept application 
router.put("/:applicationId/accept",authMiddleware,requireRole("employer"),acceptApplication);

//reject application
router.put("/:applicationId/reject",authMiddleware,requireRole("employer"),rejectApplication);


export default router;
