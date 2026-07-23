/**
 * 前置任務循環檢查。
 *
 * edges：每個任務目前的前置任務清單（taskId → predecessorIds）。
 * 把 taskId 的前置清單換成 newPredecessorIds 後，沿著前置關係鏈走，
 * 若能繞回 taskId 自己，代表出現循環依賴（A→B→A），要拒絕這次設定
 * ——否則 Phase 2 的 CPM 要徑計算會無限迴圈。
 */
export function createsCycle(
  taskId: string,
  newPredecessorIds: string[],
  edges: Map<string, string[]>
): boolean {
  if (newPredecessorIds.includes(taskId)) return true; // 自己依賴自己

  const next = new Map(edges);
  next.set(taskId, newPredecessorIds);

  const visited = new Set<string>();
  const stack = [...newPredecessorIds];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === taskId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    stack.push(...(next.get(current) ?? []));
  }
  return false;
}
