import mongoose from "mongoose";

const SiteThemeSchema = new mongoose.Schema(
  {
    christmasThemeEnabled: {
      type: Boolean,
      default: true,
      index: true,
    },
    snowfallEnabled: {
      type: Boolean,
      default: true,
    },
    holidayBannerEnabled: {
      type: Boolean,
      default: true,
    },
    musicEnabled: {
      type: Boolean,
      default: true,
    },
    musicUrl: {
      type: String,
      default: "",
      trim: true,
    },
    bannerText: {
      type: String,
      default: "🎄 Merry Christmas & Happy Holidays! Wishing you joy, warmth & innovation. ✨",
      trim: true,
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true }
);

export const SiteTheme = mongoose.model("SiteTheme", SiteThemeSchema);
