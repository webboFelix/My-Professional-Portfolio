import express from "express";
import {
  getVideos,
  getVideoById,
  getVideoBySlug,
  createVideo,
  updateVideo,
  deleteVideo,
} from "../controllers/videoController.js";
import upload from "../middleware/upload.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();

router.get(
  "/",
  (req, res, next) =>
    req.query.all === "true" ? requireAdministrator(req, res, next) : next(),
  getVideos,
);
router.get("/id/:id", requireAdministrator, getVideoById);
router.get("/:slug", getVideoBySlug);
router.post("/", requireAdministrator, upload.single("video"), createVideo);
router.put("/:id", requireAdministrator, updateVideo);
router.delete("/:id", requireAdministrator, deleteVideo);

export default router;
