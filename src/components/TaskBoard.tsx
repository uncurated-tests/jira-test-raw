"use client";

import { useState } from "react";

const COLUMNS = [
  { key: "BACKLOG", label: "Backlog", color: "bg-gray-100 border-gray-300" },
  { key: "IN_PROGRESS", label: "In Progress", color: "bg-blue-50 border-blue-300" },
  { key: "REVIEW", label: "Review", color: "bg-yellow-50 border-yellow-300" },
  { key: "DONE", label: "Done", color: "bg-green-50 border-green-300" },
] as const;

interface Tag {
  tag: { id: string; name: string; color: string };
}

interface Task {
  id: string;
  title: string;
  status: "BACKLOG" | "IN_PROGRESS" | "REVIEW" | "DONE";
  assignee: { id: string; name: string } | null;
  dueDate: string | null;
  tags: Tag[];
  _count: { comments: number };
}

export function TaskBoard({
  tasks,
  onStatusChange,
  onTaskClick,
}: {
  tasks: Task[];
  onStatusChange?: (taskId: string, status: string) => void;
  onTaskClick: (taskId: string) => void;
}) {
  const [draggedTask, setDraggedTask] = useState<string | null>(null);

  function handleDragStart(taskId: string) {
    setDraggedTask(taskId);
  }

  function handleDrop(status: string) {
    if (draggedTask && onStatusChange) {
      onStatusChange(draggedTask, status);
    }
    setDraggedTask(null);
  }

  return (
    <div className="flex gap-4 min-h-[calc(100vh-200px)]">
      {COLUMNS.map((col) => {
        const columnTasks = tasks.filter((t) => t.status === col.key);
        return (
          <div
            key={col.key}
            className={`flex-1 min-w-[280px] rounded-lg border-2 ${col.color} p-3`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(col.key)}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm text-gray-700">{col.label}</h3>
              <span className="text-xs text-gray-400 bg-white px-2 py-0.5 rounded-full">
                {columnTasks.length}
              </span>
            </div>
            <div className="space-y-2">
              {columnTasks.map((task) => (
                <div
                  key={task.id}
                  draggable={!!onStatusChange}
                  onDragStart={() => handleDragStart(task.id)}
                  onClick={() => onTaskClick(task.id)}
                  className="bg-white p-3 rounded-lg shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition select-none"
                >
                  <p className="text-sm font-medium text-gray-800">{task.title}</p>
                  {task.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {task.tags.map((tt) => (
                        <span
                          key={tt.tag.id}
                          className="text-xs px-1.5 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: tt.tag.color }}
                        >
                          {tt.tag.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                    {task.assignee && <span>{task.assignee.name}</span>}
                    {task.dueDate && (
                      <span className={new Date(task.dueDate) < new Date() && task.status !== "DONE" ? "text-red-500" : ""}>
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                    {task._count.comments > 0 && <span>{task._count.comments} comments</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
