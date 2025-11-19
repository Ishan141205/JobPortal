import express from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { requireRole } from "../middleware/roleMiddleware.js";
import{
    createJob,
    getJobs,
    getJobById,
    updateJob,
    deleteJob
} from "../controllers/jobController.js";

const router = express.Router();

//Public
router.get("/",getJobs);
router.get("/:id",getJobById);

//Protected
router.post("/",authMiddleware,requireRole("employer"),createJob);
router.put("/:id",authMiddleware,requireRole("employer"),updateJob);
router.delete("/:id",authMiddleware,requireRole("employer"),deleteJob);

export default router;
