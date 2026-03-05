"use client";

import { useState } from "react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface Member {
  id: string;
  user: User;
  role: string;
}

export function MembersPanel({
  projectId,
  members,
  currentUserId,
  isAdmin,
  onClose,
  onUpdate,
}: {
  projectId: string;
  members: Member[];
  currentUserId: string;
  isAdmin: boolean;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");
  const [error, setError] = useState("");

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch(`/api/projects/${projectId}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    });
    if (res.ok) {
      setEmail("");
      onUpdate();
    } else {
      const data = await res.json();
      setError(data.error || "Failed to add member");
    }
  }

  async function removeMember(userId: string) {
    await fetch(`/api/projects/${projectId}/members`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    onUpdate();
  }

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-700">Project Members</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">&times;</button>
        </div>

        {isAdmin && (
          <form onSubmit={addMember} className="flex gap-2 mb-3">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="User email"
              type="email"
              required
              className="flex-1 px-3 py-1.5 border border-gray-300 rounded text-sm outline-none focus:ring-1 focus:ring-indigo-400"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="px-2 py-1.5 border border-gray-300 rounded text-sm"
            >
              <option value="ADMIN">Admin</option>
              <option value="MEMBER">Member</option>
              <option value="VIEWER">Viewer</option>
            </select>
            <button type="submit" className="px-3 py-1.5 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700">
              Add
            </button>
          </form>
        )}
        {error && <p className="text-red-500 text-xs mb-2">{error}</p>}

        <div className="space-y-2">
          {members.map((m) => (
            <div key={m.id} className="flex items-center justify-between text-sm">
              <div>
                <span className="font-medium text-gray-700">{m.user.name}</span>
                <span className="text-gray-400 ml-2">{m.user.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{m.role}</span>
                {isAdmin && m.user.id !== currentUserId && (
                  <button onClick={() => removeMember(m.user.id)} className="text-red-400 hover:text-red-600 text-xs">
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
