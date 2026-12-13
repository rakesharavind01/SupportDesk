import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import express from "express";
import { Comment } from "../src/models/Comment.js";
import { Ticket } from "../src/models/Ticket.js";
import { app as testApp } from "../src/app.js";
import { formatDashboardStats } from "../src/services/dashboardService.js";
import {
  deleteTicket,
  getTicket,
  updateTicket,
} from "../src/services/ticketService.js";
import { listComments } from "../src/services/commentService.js";
import { signUserToken } from "../src/utils/jwt.js";

let server;
let origin;

before(async () => {
  server = testApp.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
});

test("protected profile rejects a missing bearer token", async () => {
  const response = await fetch(`${origin}/api/v1/auth/me`);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, "UNAUTHENTICATED");
});

test("protected profile rejects an invalid bearer token", async () => {
  const response = await fetch(`${origin}/api/v1/auth/me`, {
    headers: { authorization: "Bearer not-a-valid-token" },
  });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).error.code, "INVALID_TOKEN");
});

test("authentication middleware accepts a valid signed token", async () => {
  const probe = express();
  const validToken = signUserToken({ id: "507f1f77bcf86cd799439011", role: "requester" });
  const { authenticate } = await import("../src/middleware/authenticate.js");
  probe.get("/protected", authenticate, (req, res) => res.json({ userId: req.auth.userId }));
  const probeServer = probe.listen(0);
  await new Promise((resolve) => probeServer.once("listening", resolve));

  try {
    const response = await fetch(`http://127.0.0.1:${probeServer.address().port}/protected`, {
      headers: { authorization: `Bearer ${validToken}` },
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).userId, "507f1f77bcf86cd799439011");
  } finally {
    await new Promise((resolve, reject) => probeServer.close((error) => (error ? reject(error) : resolve())));
  }
});

test("login is rate-limited after five attempts from the same client", async () => {
  const responses = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    responses.push(
      await fetch(`${origin}/api/v1/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
    );
  }

  assert.deepEqual(responses.slice(0, 5).map((response) => response.status), [400, 400, 400, 400, 400]);
  assert.equal(responses[5].status, 429);
});

test("ticket routes require authentication", async () => {
  const response = await fetch(`${origin}/api/v1/tickets`);
  assert.equal(response.status, 401);
});

test("ticket listing validates filters before querying MongoDB", async () => {
  const token = signUserToken({ id: "507f1f77bcf86cd799439011", role: "requester" });
  const response = await fetch(`${origin}/api/v1/tickets?priority=not-a-priority`, {
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
});

test("requesters cannot change staff-managed ticket fields", async () => {
  const token = signUserToken({ id: "507f1f77bcf86cd799439011", role: "requester" });
  const response = await fetch(`${origin}/api/v1/tickets/507f1f77bcf86cd799439012`, {
    method: "PATCH",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ status: "resolved" }),
  });
  assert.equal(response.status, 403);
  assert.equal((await response.json()).error.code, "FORBIDDEN");
});

test("ticket creation rejects client-supplied ownership fields", async () => {
  const token = signUserToken({ id: "507f1f77bcf86cd799439011", role: "requester" });
  const response = await fetch(`${origin}/api/v1/tickets`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      subject: "A valid support request",
      description: "This ticket body has enough characters.",
      createdBy: "507f1f77bcf86cd799439012",
    }),
  });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error.code, "VALIDATION_ERROR");
});

test("comment and dashboard endpoints require authentication", async () => {
  const commentsResponse = await fetch(
    `${origin}/api/v1/tickets/507f1f77bcf86cd799439012/comments`,
  );
  const statsResponse = await fetch(`${origin}/api/v1/dashboard/stats`);
  assert.equal(commentsResponse.status, 401);
  assert.equal(statsResponse.status, 401);
});

test("comment creation rejects empty or client-assigned author data", async () => {
  const token = signUserToken({ id: "507f1f77bcf86cd799439011", role: "requester" });
  const emptyResponse = await fetch(
    `${origin}/api/v1/tickets/507f1f77bcf86cd799439012/comments`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ body: " " }),
    },
  );
  const spoofedResponse = await fetch(
    `${origin}/api/v1/tickets/507f1f77bcf86cd799439012/comments`,
    {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({ body: "A valid comment", author: "507f1f77bcf86cd799439012" }),
    },
  );

  assert.equal(emptyResponse.status, 400);
  assert.equal(spoofedResponse.status, 400);
});

test("dashboard stats include zero-count status and priority buckets", () => {
  assert.deepEqual(formatDashboardStats([]), {
    total: 0,
    byStatus: { open: 0, in_progress: 0, resolved: 0, closed: 0 },
    byPriority: { low: 0, medium: 0, high: 0, urgent: 0 },
  });
  assert.deepEqual(
    formatDashboardStats([{ _id: "open", count: 2 }, { _id: "urgent", count: 1 }]),
    {
      total: 2,
      byStatus: { open: 2, in_progress: 0, resolved: 0, closed: 0 },
      byPriority: { low: 0, medium: 0, high: 0, urgent: 1 },
    },
  );
});

test("requester ticket reads are scoped to their ownership", async () => {
  const originalFindOne = Ticket.findOne;
  const filters = [];
  Ticket.findOne = (filter) => {
    filters.push(filter);
    return {
      populate() {
        return this;
      },
      then(resolve) {
        resolve({ _id: "507f1f77bcf86cd799439012" });
      },
    };
  };

  try {
    await getTicket(
      { userId: "507f1f77bcf86cd799439011", role: "requester" },
      "507f1f77bcf86cd799439012",
    );
    assert.deepEqual(filters[0], {
      _id: "507f1f77bcf86cd799439012",
      createdBy: "507f1f77bcf86cd799439011",
    });
  } finally {
    Ticket.findOne = originalFindOne;
  }
});

test("support staff can read tickets without an owner restriction", async () => {
  const originalFindOne = Ticket.findOne;
  let filter;
  Ticket.findOne = (value) => {
    filter = value;
    return {
      populate() {
        return this;
      },
      then(resolve) {
        resolve({ _id: "507f1f77bcf86cd799439012" });
      },
    };
  };

  try {
    await getTicket(
      { userId: "507f1f77bcf86cd799439013", role: "agent" },
      "507f1f77bcf86cd799439012",
    );
    assert.deepEqual(filter, { _id: "507f1f77bcf86cd799439012" });
  } finally {
    Ticket.findOne = originalFindOne;
  }
});

test("requester ticket updates and deletes remain owner-scoped", async () => {
  const originalUpdate = Ticket.findOneAndUpdate;
  const originalDelete = Ticket.findOneAndDelete;
  const originalCommentDelete = Comment.deleteMany;
  const filters = [];
  Ticket.findOneAndUpdate = (filter) => {
    filters.push(filter);
    return {
      populate() {
        return this;
      },
      then(resolve) {
        resolve({ _id: filter._id });
      },
    };
  };
  Ticket.findOneAndDelete = async (filter) => {
    filters.push(filter);
    return { _id: filter._id };
  };
  Comment.deleteMany = async () => ({ deletedCount: 0 });

  try {
    const user = { userId: "507f1f77bcf86cd799439011", role: "requester" };
    const ticketId = "507f1f77bcf86cd799439012";
    await updateTicket(user, ticketId, { subject: "Updated ticket subject" });
    await deleteTicket(user, ticketId);
    assert.deepEqual(filters, [
      { _id: ticketId, createdBy: user.userId },
      { _id: ticketId, createdBy: user.userId },
    ]);
  } finally {
    Ticket.findOneAndUpdate = originalUpdate;
    Ticket.findOneAndDelete = originalDelete;
    Comment.deleteMany = originalCommentDelete;
  }
});

test("requester comments are only listed after an owner-scoped ticket lookup", async () => {
  const originalTicketFindOne = Ticket.findOne;
  const originalCommentFind = Comment.find;
  let ticketFilter;
  let commentFilter;
  Ticket.findOne = (filter) => {
    ticketFilter = filter;
    return { select: async () => ({ _id: filter._id }) };
  };
  Comment.find = (filter) => {
    commentFilter = filter;
    return {
      sort() {
        return this;
      },
      populate() {
        return this;
      },
      lean: async () => [],
    };
  };

  try {
    const user = { userId: "507f1f77bcf86cd799439011", role: "requester" };
    const ticketId = "507f1f77bcf86cd799439012";
    await listComments(user, ticketId);
    assert.deepEqual(ticketFilter, { _id: ticketId, createdBy: user.userId });
    assert.deepEqual(commentFilter, { ticket: ticketId });
  } finally {
    Ticket.findOne = originalTicketFindOne;
    Comment.find = originalCommentFind;
  }
});
