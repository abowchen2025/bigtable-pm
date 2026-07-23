import { ApiError } from "@/lib/api-error";
import {
  HOURLY_UNIT_LABEL,
  isRateType,
  isResourceType,
  type RateType,
  type ResourceType,
} from "@/lib/resource-meta";

export interface ResourceInput {
  name: string;
  type: ResourceType;
  rateType: RateType;
  unit: string;
  unitPrice: number;
  notes: string | null;
}

/**
 * 驗證並整理 Resource 欄位（POST 與 PATCH 共用；PATCH 先把既有值 merge 進 body 再呼叫）。
 * 驗證失敗丟 ApiError(400)。
 */
export function parseResourceInput(body: {
  name?: unknown;
  type?: unknown;
  rateType?: unknown;
  unit?: unknown;
  unitPrice?: unknown;
  notes?: unknown;
}): ResourceInput {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name) throw new ApiError(400, "資源名稱不可為空");

  if (!isResourceType(body.type)) throw new ApiError(400, "無效的資源類型");
  if (!isRateType(body.rateType)) throw new ApiError(400, "無效的計價方式");

  // 工時制的單位固定為「小時」，避免資料出現「工時制×個」這種矛盾組合
  const unit =
    body.rateType === "hourly"
      ? HOURLY_UNIT_LABEL
      : typeof body.unit === "string"
        ? body.unit.trim()
        : "";
  if (!unit) throw new ApiError(400, "計價單位不可為空");

  const unitPrice = body.unitPrice;
  if (typeof unitPrice !== "number" || !Number.isFinite(unitPrice) || unitPrice < 0)
    throw new ApiError(400, "單價必須是大於等於 0 的數字");

  const notes =
    typeof body.notes === "string" && body.notes.trim()
      ? body.notes.trim()
      : null;

  return { name, type: body.type, rateType: body.rateType, unit, unitPrice, notes };
}
