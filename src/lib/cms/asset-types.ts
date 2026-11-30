export const ASSET_CATEGORIES = ["Laptop", "Monitor", "Phone", "Accessory", "Software licence", "Other"] as const;
export const ASSET_STATUSES = ["available", "assigned", "repair", "retired"] as const;

export type AssetCategory = (typeof ASSET_CATEGORIES)[number];
export type AssetStatus = (typeof ASSET_STATUSES)[number];
export type AssetEventKind = "added" | "assigned" | "returned" | "repair" | "repaired" | "retired" | "issue" | "edited";
