import mongoose from "mongoose";
import { Comment } from "../models/Comment.js";
import { Ticket, ticketPriorities, ticketStatuses } from "../models/Ticket.js";
import { User } from "../models/User.js";
import { HttpError } from "../utils/httpError.js";

const supportRoles = new Set(["agent", "admin"]);
const sortableFields = new Set(["createdAt", "updatedAt", "priority", "subject"]);
const requesterFields = ["subject", "description"];
const supportFields = ["subject", "description", "status", "priority", "assignedTo"];

function isSupportUser(user) {
  return supportRoles.has(user.role);
}

function ownershipFilter(user) {
  return isSupportUser(user) ? {} : { createdBy: user.userId };
}

function validateTicketText(value, field, min, max) {
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max) {
    throw new HttpError(400, "VALIDATION_ERROR", `${field} must be between ${min} and ${max} characters.`);
  }
  return value.trim();
}

export function parseTicketListQuery(query) {
  const page = Number(query.page ?? 1);
  const limit = Number(query.limit ?? 20);
  const status = query.status;
  const priority = query.priority;
  const assignedTo = query.assignedTo;
  const search = typeof query.q === "string" ? query.q.trim() : "";
  const sortBy = query.sortBy ?? "updatedAt";
  const order = query.order ?? "desc";

  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new HttpError(400, "VALIDATION_ERROR", "Page must be positive and limit must be between 1 and 100.");
  }
  if (status && !ticketStatuses.includes(status)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Status filter is invalid.");
  }
  if (priority && !ticketPriorities.includes(priority)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Priority filter is invalid.");
  }
  if (assignedTo && !mongoose.isValidObjectId(assignedTo)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Assignee filter is invalid.");
  }
  if (search.length > 100) {
    throw new HttpError(400, "VALIDATION_ERROR", "Search query must be 100 characters or fewer.");
  }
  if (!sortableFields.has(sortBy) || !["asc", "desc"].includes(order)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Sort field or order is invalid.");
  }

  return { page, limit, status, priority, assignedTo, search, sortBy, order };
}

export async function listTickets(user, query) {
  const options = parseTicketListQuery(query);
  if (options.assignedTo && !isSupportUser(user)) {
    throw new HttpError(403, "FORBIDDEN", "Only support staff can filter by assignee.");
  }
  const filter = { ...ownershipFilter(user) };
  if (options.status) filter.status = options.status;
  if (options.priority) filter.priority = options.priority;
  if (options.assignedTo) filter.assignedTo = options.assignedTo;
  if (options.search) filter.$text = { $search: options.search };

  const sort = { [options.sortBy]: options.order === "asc" ? 1 : -1 };
  const [tickets, total] = await Promise.all([
    Ticket.find(filter)
      .sort(sort)
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .lean(),
    Ticket.countDocuments(filter),
  ]);

  return {
    data: tickets,
    pagination: {
      page: options.page,
      limit: options.limit,
      total,
      pages: Math.ceil(total / options.limit),
    },
  };
}

export async function createTicket(user, input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Ticket data must be a JSON object.");
  }
  if (Object.keys(input).some((field) => !["subject", "description"].includes(field))) {
    throw new HttpError(400, "VALIDATION_ERROR", "Ticket data contains unsupported fields.");
  }
  const ticket = await Ticket.create({
    subject: validateTicketText(input.subject, "Subject", 3, 160),
    description: validateTicketText(input.description, "Description", 5, 10000),
    createdBy: user.userId,
  });
  return ticket;
}

export async function getTicket(user, ticketId) {
  const ticket = await Ticket.findOne({ _id: ticketId, ...ownershipFilter(user) })
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email");
  if (!ticket) throw new HttpError(404, "TICKET_NOT_FOUND", "Ticket was not found.");
  return ticket;
}

export async function updateTicket(user, ticketId, input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Ticket update must be a JSON object.");
  }
  const allowedFields = isSupportUser(user) ? supportFields : requesterFields;
  const supportOnlyFields = ["status", "priority", "assignedTo"];
  if (!isSupportUser(user) && Object.keys(input).some((field) => supportOnlyFields.includes(field))) {
    throw new HttpError(403, "FORBIDDEN", "Only support staff can change status, priority, or assignee.");
  }
  if (Object.keys(input).some((field) => !allowedFields.includes(field))) {
    throw new HttpError(400, "VALIDATION_ERROR", "Ticket update contains unsupported fields.");
  }
  const update = {};

  for (const field of allowedFields) {
    if (Object.hasOwn(input, field)) update[field] = input[field];
  }
  if (!Object.keys(update).length) {
    throw new HttpError(400, "VALIDATION_ERROR", "No editable ticket fields were supplied.");
  }

  if (Object.hasOwn(update, "subject")) update.subject = validateTicketText(update.subject, "Subject", 3, 160);
  if (Object.hasOwn(update, "description")) {
    update.description = validateTicketText(update.description, "Description", 5, 10000);
  }
  if (Object.hasOwn(update, "status") && !ticketStatuses.includes(update.status)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Ticket status is invalid.");
  }
  if (Object.hasOwn(update, "priority") && !ticketPriorities.includes(update.priority)) {
    throw new HttpError(400, "VALIDATION_ERROR", "Ticket priority is invalid.");
  }
  if (Object.hasOwn(update, "assignedTo")) {
    if (update.assignedTo !== null && !mongoose.isValidObjectId(update.assignedTo)) {
      throw new HttpError(400, "VALIDATION_ERROR", "Assignee ID is invalid.");
    }
    if (update.assignedTo) {
      const assignee = await User.findById(update.assignedTo).select("role");
      if (!assignee || !supportRoles.has(assignee.role)) {
        throw new HttpError(400, "VALIDATION_ERROR", "Assignee must be an existing agent or admin.");
      }
    }
  }

  const ticket = await Ticket.findOneAndUpdate(
    { _id: ticketId, ...ownershipFilter(user) },
    { $set: update },
    { new: true, runValidators: true },
  )
    .populate("createdBy", "name email")
    .populate("assignedTo", "name email");
  if (!ticket) throw new HttpError(404, "TICKET_NOT_FOUND", "Ticket was not found.");
  return ticket;
}

export async function deleteTicket(user, ticketId) {
  const ticket = await Ticket.findOneAndDelete({ _id: ticketId, ...ownershipFilter(user) });
  if (!ticket) throw new HttpError(404, "TICKET_NOT_FOUND", "Ticket was not found.");
  await Comment.deleteMany({ ticket: ticket._id });
}
