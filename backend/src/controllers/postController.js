import {
  createRecord,
  deleteRecord,
  getRecordById,
  getRecordBySlug,
  listRecords,
  updateRecord,
} from "../db/contentRepository.js";
import { respondWithApiError } from "../utils/apiError.js";

export const getPosts = async (req, res) => {
  try {
    res.json(await listRecords("posts", { includeDrafts: req.query.all === "true" }));
  } catch (err) {
    respondWithApiError(res, err, "retrieve posts");
  }
};

export const getPostById = async (req, res) => {
  try {
    const record = await getRecordById("posts", req.params.id);
    if (!record) return res.status(404).json({ error: "Post not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "retrieve post");
  }
};

export const getPostBySlug = async (req, res) => {
  try {
    const post = await getRecordBySlug("posts", req.params.slug);
    if (!post) return res.status(404).json({ error: "Post not found." });
    res.json(post);
  } catch (err) {
    respondWithApiError(res, err, "retrieve post");
  }
};

export const createPost = async (req, res) => {
  try {
    const record = await createRecord("posts", req.body);
    res.status(201).json(record);
  } catch (err) {
    respondWithApiError(res, err, "create post");
  }
};

export const updatePost = async (req, res) => {
  try {
    const record = await updateRecord("posts", req.params.id, req.body);
    if (!record) return res.status(404).json({ error: "Post not found." });
    res.json(record);
  } catch (err) {
    respondWithApiError(res, err, "update post");
  }
};

export const deletePost = async (req, res) => {
  try {
    const deleted = await deleteRecord("posts", req.params.id);
    if (!deleted) return res.status(404).json({ error: "Post not found." });
    res.status(204).end();
  } catch (err) {
    respondWithApiError(res, err, "delete post");
  }
};
