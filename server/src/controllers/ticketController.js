import {
  createTicket,
  deleteTicket,
  getTicket,
  listTickets,
  updateTicket,
} from "../services/ticketService.js";

export async function list(req, res, next) {
  try {
    const result = await listTickets(req.auth, req.query);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const ticket = await createTicket(req.auth, req.body);
    return res.status(201).json({ data: ticket });
  } catch (error) {
    return next(error);
  }
}

export async function read(req, res, next) {
  try {
    const ticket = await getTicket(req.auth, req.params.ticketId);
    return res.status(200).json({ data: ticket });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const ticket = await updateTicket(req.auth, req.params.ticketId, req.body);
    return res.status(200).json({ data: ticket });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteTicket(req.auth, req.params.ticketId);
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
