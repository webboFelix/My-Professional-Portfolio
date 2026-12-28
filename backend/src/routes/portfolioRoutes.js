import express from "express";
import {
  getPublicPortfolioCategories,
  getPublicPortfolioPage,
  getPublicPortfolioRecord,
  getPublicPortfolioStats,
} from "../controllers/portfolioController.js";

const router = express.Router();
router.get("/stats", getPublicPortfolioStats);
router.get("/:collection/categories", getPublicPortfolioCategories);
router.get("/:collection/:id", getPublicPortfolioRecord);
router.get("/:collection", getPublicPortfolioPage);
export default router;
