import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { create, list, read, remove, update } from "../controllers/ticketController.js";
import { create as createComment, list as listComments } from "../controllers/commentController.js";

export const ticketRoutes = Router();

ticketRoutes.use(authenticate);
ticketRoutes.get("/", list);
ticketRoutes.post("/", create);
ticketRoutes.get("/:ticketId", read);
ticketRoutes.patch("/:ticketId", update);
ticketRoutes.delete("/:ticketId", remove);
ticketRoutes.get("/:ticketId/comments", listComments);
ticketRoutes.post("/:ticketId/comments", createComment);
