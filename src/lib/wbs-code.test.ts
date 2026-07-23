import { describe, expect, it } from "vitest";
import { computeWbsCodes, type WbsCodeInput } from "./wbs-code";

const item = (
  id: string,
  parentId: string | null,
  sortOrder: number
): WbsCodeInput => ({ id, parentId, sortOrder });

describe("computeWbsCodes", () => {
  it("第一層編碼為 N.0", () => {
    const codes = computeWbsCodes([
      item("a", null, 0),
      item("b", null, 1),
      item("c", null, 2),
    ]);
    expect(codes.get("a")).toBe("1.0");
    expect(codes.get("b")).toBe("2.0");
    expect(codes.get("c")).toBe("3.0");
  });

  it("第二層接主編號（1.1 而非 1.0.1），第三層再往後接一段", () => {
    const codes = computeWbsCodes([
      item("a", null, 0),
      item("a1", "a", 0),
      item("a2", "a", 1),
      item("a1x", "a1", 0),
      item("a1y", "a1", 1),
    ]);
    expect(codes.get("a1")).toBe("1.1");
    expect(codes.get("a2")).toBe("1.2");
    expect(codes.get("a1x")).toBe("1.1.1");
    expect(codes.get("a1y")).toBe("1.1.2");
  });

  it("刪除中間節點後重算，編號自動遞補不留空號", () => {
    // 原本 a1=1.1、a2=1.2（a2 底下有子樹）；刪除 a1 後 a2 應變 1.1，子樹跟著變
    const codes = computeWbsCodes([
      item("a", null, 0),
      item("a2", "a", 1), // a1 已刪除，sortOrder 留下空隙也沒關係
      item("a2x", "a2", 0),
    ]);
    expect(codes.get("a2")).toBe("1.1");
    expect(codes.get("a2x")).toBe("1.1.1");
  });

  it("同層依 sortOrder 排序，數值有空隙不影響編號連續性", () => {
    const codes = computeWbsCodes([
      item("b", null, 10),
      item("a", null, 3),
      item("c", null, 25),
    ]);
    expect(codes.get("a")).toBe("1.0");
    expect(codes.get("b")).toBe("2.0");
    expect(codes.get("c")).toBe("3.0");
  });

  it("空清單回傳空結果", () => {
    expect(computeWbsCodes([]).size).toBe(0);
  });
});
