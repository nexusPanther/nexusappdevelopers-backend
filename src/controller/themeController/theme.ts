import { Request, Response } from "express";
import mongoose from "mongoose";
import { SiteTheme } from "../../models/SiteTheme/siteThemeModal";
import { sendErrorResponse } from "../../utils/responseFun";
import { getOrSetCache, invalidateCache } from "../../Database/redis";

const DEFAULT_THEME = {
  christmasThemeEnabled: true,
  snowfallEnabled: true,
  holidayBannerEnabled: true,
  musicEnabled: true,
  musicUrl: "",
  bannerText: "🎄 Merry Christmas & Happy Holidays! Wishing you joy, warmth & innovation. ✨",
};

// Fallback in-memory state if MongoDB is temporarily disconnected
let memoryThemeState = { ...DEFAULT_THEME };

const isMongoConnected = () => mongoose.connection.readyState === 1;

const buildBaseUrl = (req: Request): string => {
  const envBase = process.env.BASE_URL?.trim().replace(/\/?$/, "");
  if (envBase) return envBase;
  return `${req.protocol}://${req.get("host")}`;
};

/**
 * Get Live Site Theme Settings (Public & Admin)
 */
export const getThemeSettings = async (req: Request, res: Response): Promise<Response> => {
  try {
    if (!isMongoConnected()) {
      return res.status(200).json({
        success: true,
        data: memoryThemeState,
        source: "memory-fallback",
      });
    }

    const { data: themeData, isCached } = await getOrSetCache(
      "cache:theme:settings",
      async () => {
        let doc = await SiteTheme.findOne();
        if (!doc) {
          doc = await SiteTheme.create(DEFAULT_THEME);
        }
        const result = {
          christmasThemeEnabled: doc.christmasThemeEnabled,
          snowfallEnabled: doc.snowfallEnabled,
          holidayBannerEnabled: doc.holidayBannerEnabled,
          musicEnabled: typeof doc.musicEnabled === "boolean" ? doc.musicEnabled : true,
          musicUrl: doc.musicUrl || "",
          bannerText: doc.bannerText,
        };
        memoryThemeState = result;
        return result;
      },
      86400
    );

    if (isCached) res.setHeader("X-Cache", "HIT-REDIS");
    else res.setHeader("X-Cache", "MISS-DATABASE");

    return res.status(200).json({
      success: true,
      data: themeData,
    });
  } catch (error: any) {
    console.error("getThemeSettings error:", error?.message || error);
    return sendErrorResponse(res, 500, "Internal server error");
  }
};

/**
 * Update Site Theme Settings (Admin)
 */
export const updateThemeSettings = async (req: Request, res: Response): Promise<Response> => {
  try {
    const {
      christmasThemeEnabled,
      snowfallEnabled,
      holidayBannerEnabled,
      musicEnabled,
      musicUrl,
      bannerText,
    } = req.body;

    const updatePayload: Record<string, any> = {};
    if (typeof christmasThemeEnabled === "boolean") {
      updatePayload.christmasThemeEnabled = christmasThemeEnabled;
    }
    if (typeof snowfallEnabled === "boolean") {
      updatePayload.snowfallEnabled = snowfallEnabled;
    }
    if (typeof holidayBannerEnabled === "boolean") {
      updatePayload.holidayBannerEnabled = holidayBannerEnabled;
    }
    if (typeof musicEnabled === "boolean") {
      updatePayload.musicEnabled = musicEnabled;
    }
    if (typeof musicUrl === "string") {
      updatePayload.musicUrl = musicUrl.trim();
    }
    if (typeof bannerText === "string") {
      updatePayload.bannerText = bannerText.trim() || DEFAULT_THEME.bannerText;
    }

    memoryThemeState = { ...memoryThemeState, ...updatePayload };

    if (!isMongoConnected()) {
      return res.status(200).json({
        success: true,
        message: `Christmas theme ${memoryThemeState.christmasThemeEnabled ? "enabled" : "disabled"} (memory fallback)`,
        data: memoryThemeState,
      });
    }

    const adminId = (req as any).user?._id || (req as any).user?.id;
    if (adminId) {
      updatePayload.updatedBy = adminId;
    }

    const updated = await SiteTheme.findOneAndUpdate(
      {},
      { $set: updatePayload },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const responseData = {
      christmasThemeEnabled: updated.christmasThemeEnabled,
      snowfallEnabled: updated.snowfallEnabled,
      holidayBannerEnabled: updated.holidayBannerEnabled,
      musicEnabled: typeof updated.musicEnabled === "boolean" ? updated.musicEnabled : true,
      musicUrl: updated.musicUrl || "",
      bannerText: updated.bannerText,
    };
    memoryThemeState = responseData;

    await invalidateCache("cache:theme:*");

    return res.status(200).json({
      success: true,
      message: `Christmas theme ${updated.christmasThemeEnabled ? "enabled" : "disabled"} successfully`,
      data: responseData,
    });
  } catch (error: any) {
    console.error("updateThemeSettings error:", error?.message || error);
    return sendErrorResponse(res, 500, "Internal server error");
  }
};

/**
 * Upload Custom Christmas Music Audio File (Admin)
 */
export const uploadThemeMusic = async (req: Request, res: Response): Promise<Response> => {
  try {
    const files = (req as any).files as Express.Multer.File[] | undefined;
    const singleFile = (req as any).file as Express.Multer.File | undefined;
    const uploadedFile = singleFile || (files && files[0]);

    if (!uploadedFile) {
      return sendErrorResponse(res, 400, "No audio file uploaded");
    }

    const baseUrl = buildBaseUrl(req).replace(/\/api$/, "");
    const musicUrl = `${baseUrl}/uploads/theme/${uploadedFile.filename}`;

    memoryThemeState = { ...memoryThemeState, musicUrl };

    if (!isMongoConnected()) {
      return res.status(200).json({
        success: true,
        message: "Christmas music uploaded successfully (memory fallback)",
        data: memoryThemeState,
      });
    }

    const updated = await SiteTheme.findOneAndUpdate(
      {},
      { $set: { musicUrl } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const responseData = {
      christmasThemeEnabled: updated.christmasThemeEnabled,
      snowfallEnabled: updated.snowfallEnabled,
      holidayBannerEnabled: updated.holidayBannerEnabled,
      musicEnabled: typeof updated.musicEnabled === "boolean" ? updated.musicEnabled : true,
      musicUrl: updated.musicUrl || "",
      bannerText: updated.bannerText,
    };
    memoryThemeState = responseData;

    await invalidateCache("cache:theme:*");

    return res.status(200).json({
      success: true,
      message: "Christmas music uploaded and updated successfully",
      data: responseData,
    });
  } catch (error: any) {
    console.error("uploadThemeMusic error:", error?.message || error);
    return sendErrorResponse(res, 500, "Internal server error");
  }
};
