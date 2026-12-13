import mongoose from "mongoose";

export const ticketStatuses = ["open", "in_progress", "resolved", "closed"];
export const ticketPriorities = ["low", "medium", "high", "urgent"];

const ticketSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
      maxlength: 10000,
    },
    status: {
      type: String,
      enum: ticketStatuses,
      default: "open",
    },
    priority: {
      type: String,
      enum: ticketPriorities,
      default: "medium",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

ticketSchema.index({ createdBy: 1, updatedAt: -1 });
ticketSchema.index({ status: 1, priority: 1, updatedAt: -1 });
ticketSchema.index({ subject: "text", description: "text" });

export const Ticket = mongoose.model("Ticket", ticketSchema);
