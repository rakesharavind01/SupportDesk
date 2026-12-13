import { addComment, listComments } from "../services/commentService.js";

export async function list(req, res, next) {
  try {
    const result = await listComments(req.auth, req.params.ticketId);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const comment = await addComment(req.auth, req.params.ticketId, req.body);
    return res.status(201).json({ data: comment });
  } catch (error) {
    return next(error);
  }
}
