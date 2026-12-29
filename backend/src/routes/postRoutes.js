import express from "express";
import {
  getPosts,
  getPostById,
  getPostBySlug,
  createPost,
  updatePost,
  deletePost,
} from "../controllers/postController.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();
router.get("/", (req, res, next) =>
  req.query.all === "true" ? requireAdministrator(req, res, next) : next(),
  getPosts,
);
router.get("/id/:id", requireAdministrator, getPostById);
router.get("/:slug", getPostBySlug);
router.post("/", requireAdministrator, createPost);
router.put("/:id", requireAdministrator, updatePost);
router.delete("/:id", requireAdministrator, deletePost);

export default router;
