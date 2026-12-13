import { Ticket, ticketPriorities, ticketStatuses } from "../models/Ticket.js";

const supportRoles = new Set(["agent", "admin"]);

export function formatDashboardStats(groups) {
  const byStatus = Object.fromEntries(ticketStatuses.map((status) => [status, 0]));
  const byPriority = Object.fromEntries(ticketPriorities.map((priority) => [priority, 0]));

  for (const { _id, count } of groups) {
    if (Object.hasOwn(byStatus, _id)) byStatus[_id] = count;
    if (Object.hasOwn(byPriority, _id)) byPriority[_id] = count;
  }

  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);
  return { total, byStatus, byPriority };
}

export async function getDashboardStats(user) {
  const match = supportRoles.has(user.role) ? {} : { createdBy: user.userId };
  const groups = await Ticket.aggregate([
    { $match: match },
    {
      $facet: {
        statuses: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        priorities: [{ $group: { _id: "$priority", count: { $sum: 1 } } }],
      },
    },
  ]);
  const { statuses = [], priorities = [] } = groups[0] ?? {};
  const statusStats = formatDashboardStats(statuses);
  const priorityStats = formatDashboardStats(priorities);

  return {
    total: statusStats.total,
    byStatus: statusStats.byStatus,
    byPriority: priorityStats.byPriority,
  };
}
