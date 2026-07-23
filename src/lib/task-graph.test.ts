import { describe, expect, it } from "vitest";
import { createsCycle } from "./task-graph";

const edges = (pairs: [string, string[]][]) => new Map(pairs);

describe("createsCycle", () => {
  it("自己依賴自己 → 循環", () => {
    expect(createsCycle("a", ["a"], edges([]))).toBe(true);
  });

  it("直接互相依賴（A→B、B→A）→ 循環", () => {
    // b 已依賴 a，現在想讓 a 依賴 b
    expect(createsCycle("a", ["b"], edges([["b", ["a"]]]))).toBe(true);
  });

  it("間接循環（A→B→C→A）→ 循環", () => {
    expect(
      createsCycle("a", ["b"], edges([["b", ["c"]], ["c", ["a"]]]))
    ).toBe(true);
  });

  it("正常鏈（C 依賴 B、B 依賴 A）→ 不是循環", () => {
    expect(createsCycle("c", ["b"], edges([["b", ["a"]]]))).toBe(false);
  });

  it("菱形依賴（D 同時依賴 B、C，兩者都依賴 A）→ 不是循環", () => {
    expect(
      createsCycle("d", ["b", "c"], edges([["b", ["a"]], ["c", ["a"]]]))
    ).toBe(false);
  });

  it("取代原有前置清單後不再構成循環 → 允許", () => {
    // a 原本依賴 b；把 a 的前置改成空之外的 c（c 無依賴）不構成循環
    expect(createsCycle("a", ["c"], edges([["a", ["b"]]]))).toBe(false);
  });
});
