export const RESOURCE_TYPES = ["human", "machine", "material"] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];

export const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  human: "人力",
  machine: "機具",
  material: "材料",
};

export function isResourceType(value: unknown): value is ResourceType {
  return (
    typeof value === "string" && RESOURCE_TYPES.includes(value as ResourceType)
  );
}

export const RATE_TYPES = ["hourly", "per_unit"] as const;

export type RateType = (typeof RATE_TYPES)[number];

export const RATE_TYPE_LABELS: Record<RateType, string> = {
  hourly: "工時制",
  per_unit: "數量制",
};

export function isRateType(value: unknown): value is RateType {
  return typeof value === "string" && RATE_TYPES.includes(value as RateType);
}

/** 工時制的計價單位標籤固定為「小時」，數量制由使用者自填 */
export const HOURLY_UNIT_LABEL = "小時";

/** Big Table 慣例：人/機 以工時計價，料以數量計價（表單預設值，可覆寫） */
export const DEFAULT_RATE_TYPE_BY_RESOURCE_TYPE: Record<
  ResourceType,
  RateType
> = {
  human: "hourly",
  machine: "hourly",
  material: "per_unit",
};
