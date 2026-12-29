import express from "express";
import {
  getLabs,
  getLabById,
  getLabBySlug,
  createLab,
  updateLab,
  deleteLab,
} from "../controllers/labController.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();

router.get(
  "/",
  (req, res, next) =>
    req.query.all === "true" ? requireAdministrator(req, res, next) : next(),
  getLabs,
);
router.get("/id/:id", requireAdministrator, getLabById);
router.get("/:slug", getLabBySlug);
router.post("/", requireAdministrator, createLab);
router.put("/:id", requireAdministrator, updateLab);
router.delete("/:id", requireAdministrator, deleteLab);

export default router;
