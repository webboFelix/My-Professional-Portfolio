import express from "express";
import {
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from "../controllers/projectController.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();

router.get("/", getProjects);
router.get("/:id", getProjectById);
router.post("/", requireAdministrator, createProject);
router.put("/:id", requireAdministrator, updateProject);
router.delete("/:id", requireAdministrator, deleteProject);

export default router;
