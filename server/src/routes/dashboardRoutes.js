import { Router } from "express";
import { stats } from "../controllers/dashboardController.js";
import { authenticate } from "../middleware/authenticate.js";

export const dashboardRoutes = Router();

dashboardRoutes.get("/stats", authenticate, stats);
