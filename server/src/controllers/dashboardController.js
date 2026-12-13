import { getDashboardStats } from "../services/dashboardService.js";

export async function stats(req, res, next) {
  try {
    const data = await getDashboardStats(req.auth);
    return res.status(200).json({ data });
  } catch (error) {
    return next(error);
  }
}
