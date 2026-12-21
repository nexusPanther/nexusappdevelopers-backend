import express from "express";
import passport from "passport";
import {
  getThemeSettings,
  updateThemeSettings,
} from "../../controller/themeController/theme";

const router = express.Router();
const requireAdmin = passport.authenticate("jwt", { session: false });

// Public routes
router.get("/", getThemeSettings as any);
router.get("/status", getThemeSettings as any);

// Admin routes
router.put("/", requireAdmin, updateThemeSettings as any);
router.post("/", requireAdmin, updateThemeSettings as any);
router.patch("/status", requireAdmin, updateThemeSettings as any);
router.post("/status", requireAdmin, updateThemeSettings as any);

export default router;
