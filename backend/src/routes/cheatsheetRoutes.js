import express from "express";
import rateLimit from "express-rate-limit";
import {
  createAdminDiscipline,
  createAdminSection,
  deleteAdminDiscipline,
  deleteAdminSection,
  getAdminDiscipline,
  getPublicDiscipline,
  listAdminDisciplines,
  listPublicSectionsPage,
  listPublicDisciplines,
  reorderAdminSections,
  searchPublicContent,
  syncAdminMarkdown,
  updateAdminDiscipline,
  updateAdminSection,
} from "../controllers/cheatsheetController.js";
import { requireAdministrator } from "../middleware/administratorAuth.js";

const router = express.Router();
const publicReadLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
const searchLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Search request limit reached. Try again later." },
});
const syncLimit = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Markdown synchronization limit reached. Try again later." },
});

router.get("/search", searchLimit, searchPublicContent);
router.get("/entries", publicReadLimit, listPublicSectionsPage);
router.get("/admin", requireAdministrator, listAdminDisciplines);
router.post("/admin/sync", syncLimit, requireAdministrator, syncAdminMarkdown);
router.post("/admin/disciplines", requireAdministrator, createAdminDiscipline);
router.post("/admin/sections", requireAdministrator, createAdminSection);
router.put("/admin/sections/reorder", requireAdministrator, reorderAdminSections);
router.get("/admin/:slug", requireAdministrator, getAdminDiscipline);
router.put("/admin/disciplines/:id", requireAdministrator, updateAdminDiscipline);
router.delete("/admin/disciplines/:id", requireAdministrator, deleteAdminDiscipline);
router.put("/admin/sections/:id", requireAdministrator, updateAdminSection);
router.delete("/admin/sections/:id", requireAdministrator, deleteAdminSection);
router.get("/", publicReadLimit, (req, res, next) => {
  if (req.query.all === "true") {
    return requireAdministrator(req, res, next);
  }
  return next();
}, (req, res) =>
  req.query.all === "true"
    ? listAdminDisciplines(req, res)
    : listPublicDisciplines(req, res),
);
router.get("/:slug", publicReadLimit, getPublicDiscipline);

export default router;
