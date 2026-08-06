import { describe, expect, it } from "vitest";
import {
  assignedCountByTask,
  cellKey,
  columnTotals,
  indexCells,
  type AssignmentCell,
} from "./assignment-matrix";

const cells: AssignmentCell[] = [
  { taskId: "t1", resourceId: "r1", amount: 8 },
  { taskId: "t2", resourceId: "r1", amount: 4 },
  { taskId: "t1", resourceId: "r2", amount: 2 },
];

describe("indexCells / cellKey", () => {
  it("以 taskId:resourceId 為鍵查回 amount", () => {
    const idx = indexCells(cells);
    expect(idx.get(cellKey("t1", "r1"))).toBe(8);
    expect(idx.get(cellKey("t1", "r2"))).toBe(2);
    expect(idx.get(cellKey("t2", "r2"))).toBeUndefined();
  });
});

describe("columnTotals", () => {
  it("每個資源跨任務合計（同單位相加）", () => {
    const totals = columnTotals(cells);
    expect(totals.get("r1")).toBe(12); // 8 + 4
    expect(totals.get("r2")).toBe(2);
  });

  it("amount<=0 不計入，且完全未分派的資源不出現在 map", () => {
    const totals = columnTotals([
      { taskId: "t1", resourceId: "r1", amount: 0 },
      { taskId: "t2", resourceId: "r1", amount: 5 },
    ]);
    expect(totals.get("r1")).toBe(5);
    expect(totals.has("r3")).toBe(false);
  });
});

describe("assignedCountByTask", () => {
  it("每個任務已分派的資源數（amount>0 才算）", () => {
    const counts = assignedCountByTask(cells);
    expect(counts.get("t1")).toBe(2); // r1、r2
    expect(counts.get("t2")).toBe(1); // r1
  });

  it("amount=0 的格子不算進計數", () => {
    const counts = assignedCountByTask([
      { taskId: "t1", resourceId: "r1", amount: 0 },
      { taskId: "t1", resourceId: "r2", amount: 3 },
    ]);
    expect(counts.get("t1")).toBe(1);
  });
});
