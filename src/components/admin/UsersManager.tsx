"use client";

import { useState } from "react";

type UserRow = {
  id: string;
  email: string;
  name: string;
  roleSlug: string;
  roleName: string;
  isActive: boolean;
  lastLoginAt: string | null;
};

export function UsersManager({
  initialUsers,
  currentUserId,
}: {
  initialUsers: UserRow[];
  currentUserId: string;
}) {
  const [list, setList] = useState(initialUsers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [roleSlug, setRoleSlug] = useState<"super_admin" | "editor" | "reviewer" | "sales">("editor");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const inviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, roleSlug }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Unable to create user.");
      return;
    }
    setList((prev) => [
      {
        id: data.user.id,
        email: data.user.email,
        name: data.user.name,
        roleSlug: data.user.roleSlug,
        roleName: roleSlug.replace("_", " "),
        isActive: true,
        lastLoginAt: null,
      },
      ...prev,
    ]);
    setName("");
    setEmail("");
    setPassword("");
    setMsg(`Invited ${data.user.email} with role ${data.user.roleSlug}.`);
  };

  const toggleActive = async (u: UserRow) => {
    setErr("");
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Update failed.");
      return;
    }
    setList((prev) =>
      prev.map((row) => (row.id === u.id ? { ...row, isActive: !u.isActive } : row)),
    );
    setMsg(`Updated account status for ${u.email}.`);
  };

  return (
    <div className="space-y-6">
      {msg && (
        <div role="status" className="p-3.5 text-sm bg-surface border border-success rounded-[var(--radius-admin)]">
          {msg}
        </div>
      )}
      {err && (
        <div role="alert" className="p-3.5 text-sm bg-[#fef2f2] border border-error rounded-[var(--radius-admin)]">
          <strong className="text-error">Error: </strong>
          {err}
        </div>
      )}

      <form
        onSubmit={inviteUser}
        className="bg-surface border border-border p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end rounded-[var(--radius-admin)]"
      >
        <div className="md:col-span-3">
          <label htmlFor="u-name" className="block text-xs font-semibold uppercase text-muted mb-1">
            Full Name
          </label>
          <input
            id="u-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-3">
          <label htmlFor="u-email" className="block text-xs font-semibold uppercase text-muted mb-1">
            Work Email
          </label>
          <input
            id="u-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="u-pass" className="block text-xs font-semibold uppercase text-muted mb-1">
            Initial Password
          </label>
          <input
            id="u-pass"
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="u-role" className="block text-xs font-semibold uppercase text-muted mb-1">
            RBAC Role
          </label>
          <select
            id="u-role"
            value={roleSlug}
            onChange={(e) =>
              setRoleSlug(e.target.value as "super_admin" | "editor" | "reviewer" | "sales")
            }
            className="w-full min-h-[42px] px-3 bg-canvas border border-border text-sm rounded-[var(--radius-admin)]"
          >
            <option value="editor">Editor</option>
            <option value="reviewer">Reviewer</option>
            <option value="sales">Sales</option>
            <option value="super_admin">Super Admin</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full min-h-[42px] bg-brand text-white text-sm font-semibold hover:bg-brand-hover rounded-[var(--radius-admin)]"
          >
            Invite User
          </button>
        </div>
      </form>

      <div className="bg-surface border border-border rounded-[var(--radius-admin)] overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-canvas border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Last Login</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {list.map((u) => (
              <tr key={u.id}>
                <td className="py-3.5 px-4">
                  <p className="font-semibold text-ink">{u.name}</p>
                  <p className="text-xs text-muted">{u.email}</p>
                </td>
                <td className="py-3.5 px-4 font-medium">{u.roleName}</td>
                <td className="py-3.5 px-4">
                  <span
                    className={`text-xs font-semibold px-2 py-0.5 rounded-[4px] ${
                      u.isActive ? "bg-[#ecfdf5] text-[#065f46]" : "bg-[#fef2f2] text-[#991b1b]"
                    }`}
                  >
                    {u.isActive ? "Active" : "Deactivated"}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-xs text-muted">
                  {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("en-GB") : "Never"}
                </td>
                <td className="py-3.5 px-4 text-right">
                  {u.id !== currentUserId && (
                    <button
                      type="button"
                      onClick={() => toggleActive(u)}
                      className="text-xs font-semibold border border-border px-3 py-1.5 rounded-[6px] hover:border-ink"
                    >
                      {u.isActive ? "Deactivate" : "Reactivate"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
