"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { TaskBoard } from "@/components/TaskBoard";
import { TaskModal } from "@/components/TaskModal";
import { MembersPanel } from "@/components/MembersPanel";

interface Tag {
  id: string;
  name: string;
  color: string;
}

interface TaskTag {
  tag: Tag;
}

interface User {
  id: string;
  name: string;
  email: string;
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: "BACKLOG" | "IN_PROGRESS" | "REVIEW" | "DONE";
  assignee: User | null;
  createdBy: User;
  dueDate: string | null;
  tags: TaskTag[];
  _count: { comments: number };
  createdAt: string;
}

interface Member {
  id: string;
  user: User;
  role: string;
}

interface Project {
  id: string;
  name: string;
  description: string | null;
  owner: User;
  members: Member[];
  tasks: Task[];
  tags: Tag[];
}

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const [project, setProject] = useState<Project | null>(null);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [showMembers, setShowMembers] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskStatus, setNewTaskStatus] = useState<Task["status"]>("BACKLOG");

  const loadProject = useCallback(() => {
    fetch(`/api/projects/${id}`).then((r) => r.json()).then(setProject);
  }, [id]);

  useEffect(() => { loadProject(); }, [loadProject]);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/projects/${id}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newTaskTitle, status: newTaskStatus }),
    });
    if (res.ok) {
      loadProject();
      setShowCreateTask(false);
      setNewTaskTitle("");
    }
  }

  async function updateTaskStatus(taskId: string, status: string) {
    await fetch(`/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadProject();
  }

  if (!project) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;

  const currentMember = project.members.find((m) => m.user.id === session?.user?.id);
  const canEdit = currentMember && currentMember.role !== "VIEWER";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="text-xl font-bold text-indigo-600">MiniJira</Link>
          <span className="text-gray-300">/</span>
          <span className="text-gray-700 font-medium">{project.name}</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowMembers(!showMembers)}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            Members ({project.members.length})
          </button>
          <span className="text-sm text-gray-600">{session?.user?.name}</span>
          <button onClick={() => signOut({ callbackUrl: "/" })} className="text-sm text-gray-500 hover:text-gray-700">
            Sign Out
          </button>
        </div>
      </nav>

      {showMembers && (
        <MembersPanel
          projectId={project.id}
          members={project.members}
          currentUserId={session?.user?.id || ""}
          isAdmin={currentMember?.role === "ADMIN"}
          onClose={() => setShowMembers(false)}
          onUpdate={loadProject}
        />
      )}

      <div className="p-4 shrink-0 flex items-center gap-3">
        {project.description && <p className="text-sm text-gray-500 flex-1">{project.description}</p>}
        {canEdit && (
          <button
            onClick={() => setShowCreateTask(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition shrink-0"
          >
            New Task
          </button>
        )}
      </div>

      {showCreateTask && (
        <form onSubmit={createTask} className="mx-4 mb-4 bg-white p-4 rounded-lg shadow space-y-3">
          <input
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="Task title"
            required
            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500"
            autoFocus
          />
          <div className="flex items-center gap-3">
            <select
              value={newTaskStatus}
              onChange={(e) => setNewTaskStatus(e.target.value as Task["status"])}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            >
              <option value="BACKLOG">Backlog</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="REVIEW">Review</option>
              <option value="DONE">Done</option>
            </select>
            <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">
              Create
            </button>
            <button type="button" onClick={() => setShowCreateTask(false)} className="text-sm text-gray-500">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex-1 overflow-x-auto px-4 pb-4">
        <TaskBoard
          tasks={project.tasks}
          onStatusChange={canEdit ? updateTaskStatus : undefined}
          onTaskClick={setSelectedTask}
        />
      </div>

      {selectedTask && (
        <TaskModal
          taskId={selectedTask}
          projectMembers={project.members}
          projectTags={project.tags}
          projectId={project.id}
          canEdit={!!canEdit}
          onClose={() => setSelectedTask(null)}
          onUpdate={loadProject}
        />
      )}
    </div>
  );
}
