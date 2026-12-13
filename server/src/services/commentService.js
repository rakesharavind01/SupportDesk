import mongoose from "mongoose";
import { Comment } from "../models/Comment.js";
import { Ticket } from "../models/Ticket.js";
import { HttpError } from "../utils/httpError.js";

const supportRoles = new Set(["agent", "admin"]);

function ticketScope(user) {
  return supportRoles.has(user.role) ? {} : { createdBy: user.userId };
}

async function requireAccessibleTicket(user, ticketId) {
  if (!mongoose.isValidObjectId(ticketId)) {
    throw new HttpError(404, "TICKET_NOT_FOUND", "Ticket was not found.");
  }
  const ticket = await Ticket.findOne({ _id: ticketId, ...ticketScope(user) }).select("_id");
  if (!ticket) throw new HttpError(404, "TICKET_NOT_FOUND", "Ticket was not found.");
}

function validateCommentInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Comment data must be a JSON object.");
  }
  if (Object.keys(input).some((field) => field !== "body")) {
    throw new HttpError(400, "VALIDATION_ERROR", "Comment data contains unsupported fields.");
  }
  if (typeof input.body !== "string" || input.body.trim().length < 1 || input.body.trim().length > 5000) {
    throw new HttpError(400, "VALIDATION_ERROR", "Comment must be between 1 and 5000 characters.");
  }
  return input.body.trim();
}

export async function listComments(user, ticketId) {
  await requireAccessibleTicket(user, ticketId);
  const comments = await Comment.find({ ticket: ticketId })
    .sort({ createdAt: 1, _id: 1 })
    .populate("author", "name email")
    .lean();
  return { data: comments };
}

export async function addComment(user, ticketId, input) {
  const body = validateCommentInput(input);
  await requireAccessibleTicket(user, ticketId);
  const comment = await Comment.create({
    ticket: ticketId,
    author: user.userId,
    body,
  });
  return comment.populate("author", "name email");
}
