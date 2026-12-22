import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import passport from "passport";
import {
  getThemeSettings,
  updateThemeSettings,
  uploadThemeMusic,
} from "../../controller/themeController/theme";

const router = express.Router();
const requireAdmin = passport.authenticate("jwt", { session: false });

const uploadDir = path.join(__dirname, "../../../uploads/theme");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9.-]/g, "_");
    cb(null, `${Date.now()}_${safe}`);
  },
});

const audioFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowed = [
    "audio/mpeg",
    "audio/mp3",
    "audio/wav",
    "audio/x-wav",
    "audio/ogg",
    "audio/aac",
    "audio/mp4",
    "audio/x-m4a",
    "audio/webm",
  ];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Invalid file type. Only audio files (MP3, WAV, OGG, M4A) are supported."));
  }
};

const uploadAudio = multer({
  storage,
  fileFilter: audioFilter,
  limits: { fileSize: 20 * 1024 * 1024 },
}).any();

// Public routes
router.get("/", getThemeSettings as any);
router.get("/status", getThemeSettings as any);

// Admin routes
router.put("/", requireAdmin, updateThemeSettings as any);
router.post("/", requireAdmin, updateThemeSettings as any);
router.patch("/status", requireAdmin, updateThemeSettings as any);
router.post("/status", requireAdmin, updateThemeSettings as any);
router.post("/upload-music", requireAdmin, uploadAudio, uploadThemeMusic as any);

export default router;
