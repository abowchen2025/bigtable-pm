/** 矩陣單格：某任務 × 某資源的投入量（工時或數量） */
export interface AssignmentCell {
  taskId: string;
  resourceId: string;
  amount: number;
}

/** 組合格子查詢鍵；矩陣渲染與更新都用這個鍵定位 */
export const cellKey = (taskId: string, resourceId: string) =>
  `${taskId}:${resourceId}`;

/** 把扁平格子清單索引成 key → amount，供矩陣快速查值 */
export function indexCells(cells: AssignmentCell[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const c of cells) map.set(cellKey(c.taskId, c.resourceId), c.amount);
  return map;
}

/**
 * 欄小計：每個資源跨所有任務的投入量合計。
 * 同一資源同單位相加有意義（工時對工時、數量對數量），這是唯一提供的小計。
 * 回傳 resourceId → 合計；沒有任何格子的資源不會出現在 map 裡。
 */
export function columnTotals(cells: AssignmentCell[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const c of cells) {
    if (c.amount <= 0) continue;
    totals.set(c.resourceId, (totals.get(c.resourceId) ?? 0) + c.amount);
  }
  return totals;
}

/**
 * 列尾計數：每個任務已分派幾個資源（amount>0 才算）。
 * 不做列小計——一列橫跨人／機／料，工時和數量混在一起相加沒有意義。
 */
export function assignedCountByTask(cells: AssignmentCell[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const c of cells) {
    if (c.amount <= 0) continue;
    counts.set(c.taskId, (counts.get(c.taskId) ?? 0) + 1);
  }
  return counts;
}
