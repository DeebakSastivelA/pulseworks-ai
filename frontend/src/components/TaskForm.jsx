import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import api from "../api";

const taskSchema = z.object({
  title: z.string().trim().min(1, "Enter a task title."),
  description: z.string(),
  status: z.enum(["todo", "in-progress", "done"]),
  owner: z.string(),
  workspaceId: z.string(),
});

const TaskForm = ({ task, onSubmit, onCancel }) => {
  const [workspaces, setWorkspaces] = useState([]);
  useEffect(() => {
    api.get("/workspaces")
      .then(({ data }) => setWorkspaces(data))
      .catch(() => setWorkspaces([]));
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "todo",
      owner: task?.owner ?? "",
      workspaceId: task?.workspaceId ?? "",
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mb-8 rounded-xl border border-[#eadfc7] bg-white p-5 shadow-sm"
    >
      <h2 className="mb-4 text-lg font-semibold text-zinc-900">
        {task ? "Edit task" : "Add a task"}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-zinc-700">
          Title
          <input
            {...register("title")}
            aria-invalid={Boolean(errors.title)}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
          {errors.title && (
            <span role="alert" className="mt-1 block text-sm text-blue-700">
              {errors.title.message}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Owner
          <input
            {...register("owner")}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Workspace
          <select
            {...register("workspaceId")}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] bg-white px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          >
            <option value="">Personal task</option>
            {workspaces.map((workspace) => (
              <option key={workspace._id} value={workspace._id}>
                {workspace.workspaceName}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Status
          <select
            {...register("status")}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] bg-white px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          >
            <option value="todo">To do</option>
            <option value="in-progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </label>

        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2">
          Description
          <textarea
            {...register("description")}
            rows={3}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
        </label>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-medium text-white hover:bg-[#1e40af] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : task ? "Save changes" : "Add task"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#dfd2ba] px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-[#fff8e9]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default TaskForm