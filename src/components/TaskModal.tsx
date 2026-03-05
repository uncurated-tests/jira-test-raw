"use client";

import { useEffect, useState } from "react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface Comment {
  id: string;
  content: string;
  user: User;
  createdAt: string;
}

interface StatusEntry {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  changedBy: { id: string; name: string };
  changedAt: string;
}

interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  status: string;
  assignee: User | null;
  createdBy: User;
  dueDate: string | null;
  tags: { tag: Tag }[];
  comments: Comment[];
  statusHistory: StatusEntry[];
  createdAt: string;
}

interface Member {
  id: string;
  user: User;
  role: string;
}

const STATUS_LABELS: Record<string, string> = {
  BACKLOG: "Backlog",
  IN_PROGRESS: "In Progress",
  REVIEW: "Review",
  DONE: "Done",
};

export function TaskModal({
  taskId,
  projectMembers,
  projectTags,
  projectId,
  canEdit,
  onClose,
  onUpdate,
}: {
  taskId: string;
  projectMembers: Member[];
  projectTags: Tag[];
  projectId: string;
  canEdit: boolean;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [comment, setComment] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState("#6366f1");
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    fetch(`/api/tasks/${taskId}`).then((r) => r.json()).then(setTask);
  }, [taskId]);

  async function updateField(data: Record<string, unknown>) {
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const updated = await fetch(`/api/tasks/${taskId}`).then((r) => r.json());
    setTask(updated);
    onUpdate();
  }

  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    if (!comment.trim()) return;
    await fetch(`/api/tasks/${taskId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: comment }),
    });
    setComment("");
    const updated = await fetch(`/api/tasks/${taskId}`).then((r) => r.json());
    setTask(updated);
  }

  async function createTag(e: React.FormEvent) {
    e.preventDefault();
    if (!newTagName.trim()) return;
    const res = await fetch(`/api/projects/${projectId}/tags`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newTagName, color: newTagColor }),
    });
    if (res.ok) {
      const tag = await res.json();
      const currentTagIds = task?.tags.map((t) => t.tag.id) || [];
      await updateField({ tagIds: [...currentTagIds, tag.id] });
      setNewTagName("");
      onUpdate();
    }
  }

  async function deleteTask() {
    if (!confirm("Delete this task?")) return;
    await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
    onClose();
    onUpdate();
  }

  if (!task) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-start justify-center pt-16 z-50 overflow-y-auto" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl mb-8" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-start justify-between">
            {canEdit ? (
              <input
                defaultValue={task.title}
                onBlur={(e) => { if (e.target.value !== task.title) updateField({ title: e.target.value }); }}
                className="text-xl font-bold text-gray-900 w-full outline-none border-b border-transparent focus:border-indigo-400"
              />
            ) : (
              <h2 className="text-xl font-bold text-gray-900">{task.title}</h2>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 ml-4 text-xl shrink-0">&times;</button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Status</label>
              {canEdit ? (
                <select
                  value={task.status}
                  onChange={(e) => updateField({ status: e.target.value })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                >
                  <option value="BACKLOG">Backlog</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="REVIEW">Review</option>
                  <option value="DONE">Done</option>
                </select>
              ) : (
                <p className="text-sm">{STATUS_LABELS[task.status]}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Assignee</label>
              {canEdit ? (
                <select
                  value={task.assignee?.id || ""}
                  onChange={(e) => updateField({ assigneeId: e.target.value || null })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                >
                  <option value="">Unassigned</option>
                  {projectMembers.map((m) => (
                    <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
                  ))}
                </select>
              ) : (
                <p className="text-sm">{task.assignee?.name || "Unassigned"}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Due Date</label>
              {canEdit ? (
                <input
                  type="date"
                  value={task.dueDate ? task.dueDate.split("T")[0] : ""}
                  onChange={(e) => updateField({ dueDate: e.target.value || null })}
                  className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                />
              ) : (
                <p className="text-sm">{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "None"}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Created by</label>
              <p className="text-sm">{task.createdBy.name}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Description</label>
            {canEdit ? (
              <textarea
                defaultValue={task.description || ""}
                onBlur={(e) => updateField({ description: e.target.value })}
                placeholder="Add description..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-1 focus:ring-indigo-400"
                rows={3}
              />
            ) : (
              <p className="text-sm text-gray-600">{task.description || "No description"}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Tags</label>
            <div className="flex flex-wrap gap-1 mb-2">
              {task.tags.map((tt) => (
                <span
                  key={tt.tag.id}
                  className="text-xs px-2 py-0.5 rounded-full text-white inline-flex items-center gap-1"
                  style={{ backgroundColor: tt.tag.color }}
                >
                  {tt.tag.name}
                  {canEdit && (
                    <button
                      onClick={() => updateField({ tagIds: task.tags.filter((t) => t.tag.id !== tt.tag.id).map((t) => t.tag.id) })}
                      className="hover:text-red-200"
                    >
                      &times;
                    </button>
                  )}
                </span>
              ))}
            </div>
            {canEdit && (
              <div className="flex gap-2">
                {projectTags
                  .filter((t) => !task.tags.some((tt) => tt.tag.id === t.id))
                  .map((tag) => (
                    <button
                      key={tag.id}
                      onClick={() => updateField({ tagIds: [...task.tags.map((t) => t.tag.id), tag.id] })}
                      className="text-xs px-2 py-0.5 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100"
                    >
                      + {tag.name}
                    </button>
                  ))}
                <form onSubmit={createTag} className="flex gap-1 items-center">
                  <input
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    placeholder="New tag"
                    className="px-2 py-0.5 border border-gray-300 rounded text-xs w-20"
                  />
                  <input
                    type="color"
                    value={newTagColor}
                    onChange={(e) => setNewTagColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer border-0"
                  />
                  <button type="submit" className="text-xs text-indigo-600 hover:text-indigo-700">Add</button>
                </form>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <h3 className="text-xs font-medium text-gray-500">Status History</h3>
              <button onClick={() => setShowHistory(!showHistory)} className="text-xs text-indigo-600">
                {showHistory ? "Hide" : "Show"}
              </button>
            </div>
            {showHistory && (
              <div className="space-y-1 bg-gray-50 rounded-lg p-3 max-h-40 overflow-y-auto">
                {task.statusHistory.map((entry) => (
                  <div key={entry.id} className="text-xs text-gray-500">
                    <span className="font-medium text-gray-700">{entry.changedBy.name}</span>{" "}
                    changed status{" "}
                    {entry.fromStatus && (
                      <>from <span className="font-medium">{STATUS_LABELS[entry.fromStatus]}</span> </>
                    )}
                    to <span className="font-medium">{STATUS_LABELS[entry.toStatus]}</span>{" "}
                    <span className="text-gray-400">
                      {new Date(entry.changedAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="text-xs font-medium text-gray-500 mb-2">Comments ({task.comments.length})</h3>
            <form onSubmit={addComment} className="flex gap-2 mb-3">
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-1 focus:ring-indigo-400"
              />
              <button type="submit" className="px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">
                Send
              </button>
            </form>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {task.comments.map((c) => (
                <div key={c.id} className="bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-gray-700">{c.user.name}</span>
                    <span className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-gray-600">{c.content}</p>
                </div>
              ))}
            </div>
          </div>

          {canEdit && (
            <div className="pt-3 border-t border-gray-100">
              <button onClick={deleteTask} className="text-sm text-red-500 hover:text-red-700">
                Delete Task
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
