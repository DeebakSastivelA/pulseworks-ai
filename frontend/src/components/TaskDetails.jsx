import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import api from "../api";
import Attachments from "./attachments/Attachments.jsx";

const statusClass = {
  todo: "bg-[#9a6d19]",
  "in-progress": "bg-[#2563eb]",
  done: "bg-[#2f865c]",
};

const statusLabel = {
  todo: "To do",
  "in-progress": "In progress",
  done: "Done",
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const [request, setRequest] = useState({
    taskId: null,
    task: null,
    error: "",
  });
  const [aiOpen, setAiOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [aiOutput, setAiOutput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    let isCurrentRequest = true;

    api
      .get(`/tasks/${taskId}`)
      .then(({ data }) => {
        if (isCurrentRequest) {
          setRequest({ taskId, task: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequest({
            taskId,
            task: null,
            error:
              requestError.response?.data?.message ??
              "Unable to load task details.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [taskId]);

  const isCurrentTask = request.taskId === taskId;
  const task = isCurrentTask ? request.task : null;
  const error = isCurrentTask ? request.error : "";
  const loading = !isCurrentTask;

  const submitPrompt = async (event) => {
    event.preventDefault();
    setAiLoading(true);
    setAiError("");

    try {
      const { data } = await api.post(`/ai/analyse/${taskId}`, {
        prompt: prompt.trim(),
      });
      setAiOutput(data.result);
    } catch (requestError) {
      setAiError(
        requestError.response?.data?.message ??
          "Unable to summarize this task."
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-8 py-8 max-sm:px-4">
      <Link
        to="/tasks"
        className="mb-6 inline-flex rounded-md text-sm font-medium text-[#2563eb] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
      >
        Back to tasks
      </Link>

      {loading ? (
        <p className="mt-5 text-sm text-zinc-600">Loading task...</p>
      ) : error ? (
        <p className="mt-5 rounded-lg bg-blue-50 p-4 text-sm text-blue-700" role="alert">
          {error}
        </p>
      ) : task ? (
        <div>
          <article className="mt-5 rounded-[10px] border-2 border-[#e5d4ad] bg-white p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <h1 className="text-2xl font-semibold text-[#1e3a8a]">
                {task.title}
              </h1>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAiOpen(true)}
                  className="rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#1e40af]"
                >
                  AI summarize
                </button>
                <span
                  className={`rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                    statusClass[task.status] ?? "bg-[#5d6970]"
                  }`}
                >
                  {statusLabel[task.status] ?? task.status}
                </span>
              </div>
            </div>

            <dl className="grid gap-6 border-t border-[#eadfc7] pt-5">
              <div>
                <dt className="mb-2 text-sm font-semibold text-[#1e3a8a]">
                  Description
                </dt>
                <dd className="whitespace-pre-wrap text-sm leading-6 text-[#51463a]">
                  {task.description || "No description provided."}
                </dd>
              </div>
              <div>
                <dt className="mb-2 text-sm font-semibold text-[#1e3a8a]">
                  Owner
                </dt>
                <dd className="text-sm text-[#51463a]">
                  {task.owner || "Unassigned"}
                </dd>
              </div>
            </dl>
          </article>
          {aiOpen && (
            <section className="mt-6 rounded-[10px] border-2 border-[#e5d4ad] bg-white p-6">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="text-xl font-bold text-[#1e3a8a]">
                  AI summarize
                </h2>
                <button
                  type="button"
                  onClick={() => setAiOpen(false)}
                  className="text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Close
                </button>
              </div>
              <form onSubmit={submitPrompt}>
                <label
                  htmlFor="ai-prompt"
                  className="mb-2 block text-sm font-semibold text-[#51463a]"
                >
                  What should Gemini do with this task?
                </label>
                <textarea
                  id="ai-prompt"
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder="Leave empty to generate a summary"
                  rows={3}
                  className="w-full resize-y rounded-lg border border-[#d8ccb2] px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563eb]"
                />
                <button
                  type="submit"
                  disabled={aiLoading}
                  className="mt-3 rounded-lg bg-[#2563eb] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1e40af] disabled:cursor-wait disabled:opacity-60"
                >
                  {aiLoading ? "Generating..." : "Submit"}
                </button>
              </form>
              {aiError && (
                <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                  {aiError}
                </p>
              )}
              {aiOutput && (
                <div className="mt-5 rounded-lg border border-[#eadfc7] bg-[#fffaf0] p-4">
                  <h3 className="mb-2 text-sm font-semibold text-[#1e3a8a]">
                    Result
                  </h3>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-[#51463a]">
                    {aiOutput}
                  </p>
                </div>
              )}
            </section>
          )}
          <Attachments taskId={taskId} />
        </div>
      ) : (
        <p className="mt-5 text-sm text-zinc-600">Task not found.</p>
      )}
    </main>
  );
};

export default TaskDetails;