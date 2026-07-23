"use client";

import type { TaskNode, WbsTreeNode } from "@/lib/wbs-tree";
import { WbsItemForm } from "./WbsItemForm";
import { TaskForm, type TaskFormValues, type TaskOption } from "./TaskForm";
import { TaskRow } from "./TaskRow";
import type { FormState } from "./WbsTree";

interface Props {
  node: WbsTreeNode;
  depth: number;
  collapsed: Set<string>;
  form: FormState;
  busy: boolean;
  allTaskOptions: TaskOption[];
  onToggle: (id: string) => void;
  onStartAddChild: (parentId: string) => void;
  onStartEdit: (id: string) => void;
  onStartAddTask: (wbsItemId: string) => void;
  onStartEditTask: (id: string) => void;
  onCancelForm: () => void;
  onCreate: (parentId: string | null, name: string, deliverable: string) => void;
  onUpdate: (id: string, name: string, deliverable: string) => void;
  onDelete: (node: WbsTreeNode) => void;
  onCreateTask: (wbsItemId: string, values: TaskFormValues) => void;
  onUpdateTask: (id: string, values: TaskFormValues) => void;
  onDeleteTask: (task: TaskNode) => void;
}

const taskToFormInitial = (task: TaskNode): Partial<TaskFormValues> => ({
  name: task.name,
  status: task.status as TaskFormValues["status"],
  startDate: task.startDate ?? "",
  endDate: task.endDate ?? "",
  notes: task.notes ?? "",
  predecessorId: task.predecessors[0]?.id ?? "",
});

/** 單一工作包列（含底下任務列、遞迴子樹與 inline 表單插入） */
export function WbsTreeRow(props: Props) {
  const { node, depth, collapsed, form, busy, allTaskOptions } = props;
  const isCollapsed = collapsed.has(node.id);
  const isEditing = form?.mode === "edit" && form.id === node.id;
  const showChildForm = form?.mode === "create" && form.parentId === node.id;
  const showTaskForm =
    form?.mode === "create-task" && form.wbsItemId === node.id;
  const hasContent = node.children.length > 0 || node.tasks.length > 0;

  return (
    <>
      {isEditing ? (
        <WbsItemForm
          depth={depth}
          initialName={node.name}
          initialDeliverable={node.deliverable ?? ""}
          submitLabel="儲存"
          busy={busy}
          onSubmit={(name, deliverable) => props.onUpdate(node.id, name, deliverable)}
          onCancel={props.onCancelForm}
        />
      ) : (
        <div
          className="group flex items-center gap-2 border-b border-zinc-100 py-2 pr-2 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
          style={{ paddingLeft: depth * 24 + 8 }}
        >
          {hasContent ? (
            <button
              onClick={() => props.onToggle(node.id)}
              className="w-5 shrink-0 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
              aria-label={isCollapsed ? "展開" : "收合"}
            >
              {isCollapsed ? "▸" : "▾"}
            </button>
          ) : (
            <span className="w-5 shrink-0" />
          )}

          <span className="min-w-14 shrink-0 font-mono text-xs text-zinc-500">
            {node.code}
          </span>
          <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {node.name}
          </span>
          {node.deliverable && (
            <span className="truncate text-xs text-zinc-400">
              {node.deliverable}
            </span>
          )}
          {isCollapsed && hasContent && (
            <span className="shrink-0 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-500 dark:bg-zinc-800">
              {[
                node.children.length > 0 ? `${node.children.length} 個子項` : null,
                node.tasks.length > 0 ? `${node.tasks.length} 個任務` : null,
              ]
                .filter(Boolean)
                .join("・")}
            </span>
          )}

          {/* hover 才浮現的操作按鈕，平時淡出減少視覺雜訊 */}
          <span className="ml-auto flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              onClick={() => props.onStartAddTask(node.id)}
              className="rounded px-2 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              ＋任務
            </button>
            <button
              onClick={() => props.onStartAddChild(node.id)}
              className="rounded px-2 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              ＋子項
            </button>
            <button
              onClick={() => props.onStartEdit(node.id)}
              className="rounded px-2 py-0.5 text-xs text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              編輯
            </button>
            <button
              onClick={() => props.onDelete(node)}
              className="rounded px-2 py-0.5 text-xs text-red-500 hover:bg-red-50 dark:hover:bg-red-950"
            >
              刪除
            </button>
          </span>
        </div>
      )}

      {/* 任務列：掛在工作包正下方、比子工作包先出現 */}
      {!isCollapsed &&
        node.tasks.map((task) =>
          form?.mode === "edit-task" && form.id === task.id ? (
            <TaskForm
              key={task.id}
              depth={depth + 1}
              initial={taskToFormInitial(task)}
              predecessorOptions={allTaskOptions.filter((o) => o.id !== task.id)}
              submitLabel="儲存"
              busy={busy}
              onSubmit={(values) => props.onUpdateTask(task.id, values)}
              onCancel={props.onCancelForm}
            />
          ) : (
            <TaskRow
              key={task.id}
              task={task}
              depth={depth + 1}
              onEdit={props.onStartEditTask}
              onDelete={props.onDeleteTask}
            />
          )
        )}

      {showTaskForm && (
        <TaskForm
          depth={depth + 1}
          predecessorOptions={allTaskOptions}
          submitLabel="新增"
          busy={busy}
          onSubmit={(values) => props.onCreateTask(node.id, values)}
          onCancel={props.onCancelForm}
        />
      )}

      {!isCollapsed &&
        node.children.map((child) => (
          <WbsTreeRow key={child.id} {...props} node={child} depth={depth + 1} />
        ))}

      {showChildForm && (
        <WbsItemForm
          depth={depth + 1}
          submitLabel="新增"
          busy={busy}
          onSubmit={(name, deliverable) => props.onCreate(node.id, name, deliverable)}
          onCancel={props.onCancelForm}
        />
      )}
    </>
  );
}
