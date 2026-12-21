import { Request, Response } from "express";
import { SiteTheme } from "../../models/SiteTheme/siteThemeModal";
import { sendErrorResponse } from "../../utils/responseFun";
import { getOrSetCache, invalidateCache } from "../../Database/redis";

const DEFAULT_THEME = {
  christmasThemeEnabled: true,
  snowfallEnabled: true,
  holidayBannerEnabled: true,
  bannerText: "🎄 Merry Christmas & Happy Holidays! Wishing you joy, warmth & innovation. ✨",
};

/**
 * Get Live Site Theme Settings (Public & Admin)
 */
export const getThemeSettings = async (req: Request, res: Response): Promise<Response> => {
  try {
    const { data: themeData, isCached } = await getOrSetCache(
      "cache:theme:settings",
      async () => {
        let doc = await SiteTheme.findOne();
        if (!doc) {
          doc = await SiteTheme.create(DEFAULT_THEME);
        }
        return {
          christmasThemeEnabled: doc.christmasThemeEnabled,
          snowfallEnabled: doc.snowfallEnabled,
          holidayBannerEnabled: doc.holidayBannerEnabled,
          bannerText: doc.bannerText,
        };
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
    if (typeof bannerText === "string") {
      updatePayload.bannerText = bannerText.trim() || DEFAULT_THEME.bannerText;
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

    await invalidateCache("cache:theme:*");

    return res.status(200).json({
      success: true,
      message: `Christmas theme ${updated.christmasThemeEnabled ? "enabled" : "disabled"} successfully`,
      data: {
        christmasThemeEnabled: updated.christmasThemeEnabled,
        snowfallEnabled: updated.snowfallEnabled,
        holidayBannerEnabled: updated.holidayBannerEnabled,
        bannerText: updated.bannerText,
      },
    });
  } catch (error: any) {
    console.error("updateThemeSettings error:", error?.message || error);
    return sendErrorResponse(res, 500, "Internal server error");
  }
};
