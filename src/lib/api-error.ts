import { NextResponse } from "next/server";

/** API route 內丟出帶狀態碼的錯誤，統一在 catch 轉成 JSON 回應 */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export function toErrorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  throw error;
}
