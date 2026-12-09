import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "./api";
import { connectSocket } from "../socket.js";

const App = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [workspaceName, setWorkspaceName] = useState("");
  const [error, setError] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteError, setInviteError] = useState("");
  const [inviteSuccess, setInviteSuccess] = useState("");
  const [inviting, setInviting] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadWorkspaces = () => {
    setLoading(true);
    api.get("/workspaces")
      .then(({ data }) => {
        setWorkspaces(data);
        setSelectedId((current) => current || data[0]?._id || "");
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.message ?? "Unable to load workspaces.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadWorkspaces();
    const token = localStorage.getItem("token");
    if (!token) return undefined;
    const socket = connectSocket(token);
    socket.on("workspace:updated", loadWorkspaces);
    socket.on("workspace:invited", loadWorkspaces);
    socket.on("task:created", loadWorkspaces);
    socket.on("task:updated", loadWorkspaces);
    socket.on("task:deleted", loadWorkspaces);
    return () => {
      socket.off("workspace:updated", loadWorkspaces);
      socket.off("workspace:invited", loadWorkspaces);
      socket.off("task:created", loadWorkspaces);
      socket.off("task:updated", loadWorkspaces);
      socket.off("task:deleted", loadWorkspaces);
      socket.disconnect();
    };
  }, []);

  const createWorkspace = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const { data } = await api.post("/workspaces", { workspaceName });
      setWorkspaceName("");
      await loadWorkspaces();
      setSelectedId(data._id);
    } catch (requestError) {
      setError(requestError.response?.data?.message ?? "Unable to create workspace.");
    }
  };

  const addMember = async (event) => {
    event.preventDefault();
    if (!selected) return;

    setInviteError("");
    setInviteSuccess("");
    setInviting(true);
    try {
      const { data } = await api.post(`/workspaces/${selected._id}/members`, {
        email: inviteEmail,
      });
      setInviteEmail("");
      setInviteSuccess(data.message);
      loadWorkspaces();
    } catch (requestError) {
      setInviteError(requestError.response?.data?.message ?? "Unable to add workspace member.");
    } finally {
      setInviting(false);
    }
  };

  const selected = workspaces.find((workspace) => workspace._id === selectedId);

  return (
    <main className="min-h-full px-4 py-7 sm:px-8 lg:px-10">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[#18243a]">Workspaces</h1>
          <p className="mt-2 text-sm text-slate-500">Share tasks with the people in each workspace</p>
        </div>
        <Link
          to="/tasks"
          className="rounded-lg bg-[#173b70] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#102e5a]"
        >
          View workspace tasks
        </Link>
      </div>

      {error && <p role="alert" className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700">{error}</p>}

      <div className="grid items-start gap-5 lg:grid-cols-[370px_minmax(0,1fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-[#18243a]">Your workspaces</h2>
          <div className="space-y-2">
            {workspaces.map((workspace) => (
              <button
                key={workspace._id}
                type="button"
                onClick={() => setSelectedId(workspace._id)}
                className={`w-full rounded-lg border px-5 py-4 text-left transition ${
                  selectedId === workspace._id
                    ? "border-[#2563eb] bg-[#eff6ff]"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <span className="block text-sm font-bold text-[#18243a]">{workspace.workspaceName}</span>
                <span className="mt-1 block text-xs text-slate-500">{workspace.role === "Admin" ? "admin" : "member"}</span>
              </button>
            ))}
            {!loading && workspaces.length === 0 && (
              <p className="rounded-lg border border-dashed border-slate-200 p-4 text-sm text-slate-500">No workspaces yet.</p>
            )}
          </div>

          <form onSubmit={createWorkspace} className="mt-5 border-t border-slate-200 pt-5">
            <label className="mb-3 block text-sm font-semibold text-[#18243a]" htmlFor="workspace-name">
              Create a workspace
            </label>
            <input
              id="workspace-name"
              value={workspaceName}
              onChange={(event) => setWorkspaceName(event.target.value)}
              placeholder="Workspace name"
              className="mb-3 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-blue-100"
            />
            <button type="submit" className="h-12 w-full rounded-lg bg-[#173b70] text-sm font-semibold text-white hover:bg-[#102e5a]">
              Create workspace
            </button>
          </form>
        </section>

        <section className="min-h-[310px] rounded-xl border border-slate-200 bg-white p-7 shadow-sm">
          {selected ? (
            <>
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-[#18243a]">{selected.workspaceName}</h2>
                  <p className="mt-1 text-sm text-slate-500">{selected.members?.length ?? 0} members</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                  <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
                  Live updates on
                </span>
              </div>
              <h3 className="mb-3 text-sm font-bold text-[#18243a]">Members</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {(selected.members ?? []).map((member) => (
                  <div key={member._id} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#e5eafa] text-sm font-bold text-[#173b70]">
                      {(member.name || member.email || "?").charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#18243a]">{member.name || "Member"}</p>
                      <p className="truncate text-xs text-slate-500">{member.email}</p>
                    </div>
                    <span className="text-xs text-slate-500">{member.role}</span>
                  </div>
                ))}
              </div>
              {selected.role === "Admin" && (
                <form onSubmit={addMember} className="mt-7 border-t border-slate-100 pt-6">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <label className="sr-only" htmlFor="member-email">Invite by email address</label>
                    <input
                      id="member-email"
                      type="email"
                      required
                      value={inviteEmail}
                      onChange={(event) => {
                        setInviteEmail(event.target.value);
                        setInviteError("");
                        setInviteSuccess("");
                      }}
                      placeholder="Invite by email address"
                      className="h-12 min-w-0 flex-1 rounded-lg border border-slate-300 px-4 text-sm outline-none placeholder:text-slate-400 focus:border-[#173b70] focus:ring-2 focus:ring-blue-100"
                    />
                    <button
                      type="submit"
                      disabled={inviting}
                      className="h-12 rounded-lg border border-[#173b70] px-5 text-sm font-semibold text-[#173b70] hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {inviting ? "Adding..." : "Add member"}
                    </button>
                  </div>
                  {inviteError && <p role="alert" className="mt-2 text-sm text-red-600">{inviteError}</p>}
                  {inviteSuccess && <p role="status" className="mt-2 text-sm text-emerald-700">{inviteSuccess}</p>}
                </form>
              )}
              <Link
                to="/tasks"
                className="mt-6 inline-flex rounded-lg border border-[#173b70] px-5 py-3 text-sm font-semibold text-[#173b70] hover:bg-blue-50"
              >
                Open shared tasks
              </Link>
            </>
          ) : (
            <p className="text-sm text-slate-500">{loading ? "Loading workspaces..." : "Select a workspace."}</p>
          )}
        </section>
      </div>
    </main>
  );
};

export default App;
