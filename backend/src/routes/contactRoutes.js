import express from "express";
import {
  createContact,
  getContacts,
  markAsRead,
  deleteContact,
} from "../controllers/contactController.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();

router.post("/", createContact);
router.get("/", requireAdministrator, getContacts);
router.put("/:id/read", requireAdministrator, markAsRead);
router.delete("/:id", requireAdministrator, deleteContact);

export default router;
