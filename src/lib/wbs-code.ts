export interface WbsCodeInput {
  id: string;
  parentId: string | null;
  sortOrder: number;
}

/**
 * 計算整棵 WBS 樹的階層編碼。
 *
 * 編碼規則（Big Table 慣例）：
 * - 第一層固定尾碼 .0：1.0、2.0、3.0…
 * - 第二層接在第一層的「主編號」後：1.1、1.2…（不是 1.0.1）
 * - 第三層以下直接往後接一段：1.1.1、1.1.2…
 *
 * 任何結構異動（新增/刪除/搬移）後，呼叫端用回傳結果整棵批次更新，
 * 確保編碼永遠連續、不會出現空號。
 */
export function computeWbsCodes(items: WbsCodeInput[]): Map<string, string> {
  const byParent = new Map<string | null, WbsCodeInput[]>();
  for (const item of items) {
    const key = item.parentId ?? null;
    const group = byParent.get(key);
    if (group) {
      group.push(item);
    } else {
      byParent.set(key, [item]);
    }
  }

  const codes = new Map<string, string>();

  // prefix 為空字串代表第一層；第一層編碼是 "N.0" 但傳給子層的前綴是 "N"
  const walk = (parentId: string | null, prefix: string) => {
    const children = (byParent.get(parentId) ?? []).sort(
      (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)
    );
    children.forEach((child, index) => {
      const num = index + 1;
      if (prefix === "") {
        codes.set(child.id, `${num}.0`);
        walk(child.id, `${num}`);
      } else {
        const code = `${prefix}.${num}`;
        codes.set(child.id, code);
        walk(child.id, code);
      }
    });
  };

  walk(null, "");
  return codes;
}
