import express from "express";
import{
    getUsers,
    registerUser,
    updateUser,
    deleteUser,
    loginUser
} from "../controllers/userController.js";

import { authMiddleware } from "../middleware/authMiddleware.js"; //import middleware
import { requireRole } from "../middleware/roleMiddleware.js";


const router = express.Router();


//public routes(dont need token)
router.post("/register",registerUser);
router.post("/login",loginUser);
router.get("/", getUsers);

//protected routes(need token)
router.put("/:username", authMiddleware, updateUser);   
router.delete("/:username",authMiddleware, deleteUser);

export default router;
