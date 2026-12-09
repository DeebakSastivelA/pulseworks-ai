import { useEffect, useState } from "react";
import api from "../../api";

const maxFileSize = 10 * 1024 * 1024;

const Attachments = ({ taskId }) => {
  const [attachments, setAttachments] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/tasks/${taskId}/attachments`)
      .then(({ data }) => setAttachments(data))
      .catch((requestError) => {
        setError(
          requestError.response?.data?.message ??
            "Unable to load attachments. Check that the API server is running."
        );
      })
      .finally(() => setLoading(false));
  }, [taskId]);

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }

    if (file.size > maxFileSize) {
      setError("Images must be 10 MB or smaller.");
      return;
    }

    setError("");
    setUploading(true);
    const formData = new FormData();
    formData.append("image", file);

    try {
      const { data } = await api.post(
        `/tasks/${taskId}/attachments`,
        formData
      );
      setAttachments((currentAttachments) => [data, ...currentAttachments]);
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to upload the image."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (attachment) => {
    if (!window.confirm(`Delete "${attachment.originalName}"?`)) return;

    setError("");
    setDeletingId(attachment._id);

    try {
      await api.delete(
        `/tasks/${taskId}/attachments/${attachment._id}`
      );
      setAttachments((currentAttachments) =>
        currentAttachments.filter((item) => item._id !== attachment._id)
      );
      if (selectedImage?._id === attachment._id) {
        setSelectedImage(null);
      }
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ?? "Unable to delete the image."
      );
    } finally {
      setDeletingId("");
    }
  };

  return (
    <section className="mt-6 border-t border-[#eadfc7] pt-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#1e3a8a]">Attachments</h2>
          <p className="mt-1 text-sm text-slate-600">
            Upload and manage your image attachments.
          </p>
        </div>
        <label className="cursor-pointer rounded-lg bg-[#2563eb] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1e40af] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#c99a3b]">
          {uploading ? "Uploading..." : "+ Add image"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
            className="sr-only"
            onChange={handleUpload}
            disabled={uploading}
            aria-label="Add image attachment"
          />
        </label>
      </div>

      <p className="mb-5 text-xs text-slate-500">
        JPEG, PNG, GIF, WebP, or AVIF · Up to 10 MB per image
      </p>

      {error && (
        <p
          role="alert"
          className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700"
        >
          {error}
        </p>
      )}

      {loading ? (
        <p className="rounded-xl border border-[#eadfc7] bg-white p-8 text-center text-sm text-slate-600">
          Loading attachments...
        </p>
      ) : attachments.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {attachments.map((attachment) => (
            <article
              key={attachment._id}
              className="overflow-hidden rounded-xl border border-[#eadfc7] bg-white shadow-sm"
            >
              <button
                type="button"
                onClick={() => setSelectedImage(attachment)}
                className="block aspect-[4/3] w-full cursor-zoom-in bg-[#fff8e9]"
                aria-label={`View ${attachment.originalName}`}
              >
                <img
                  src={attachment.url}
                  alt={attachment.originalName}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </button>
              <div className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {attachment.originalName}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(attachment.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(attachment)}
                  disabled={deletingId === attachment._id}
                  className="shrink-0 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60"
                >
                  {deletingId === attachment._id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[#dfd2ba] bg-white/70 px-6 py-12 text-center">
          <p className="font-semibold text-slate-700">No images yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Add an image to see it in your attachments.
          </p>
        </div>
      )}

      {selectedImage && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"
          role="presentation"
          onClick={() => setSelectedImage(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={selectedImage.originalName}
            className="relative max-h-full max-w-5xl rounded-xl bg-white p-3 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedImage(null)}
              className="absolute right-5 top-5 rounded-full bg-white/90 px-3 py-1 text-sm font-semibold text-slate-800 shadow hover:bg-white"
              aria-label="Close image preview"
            >
              Close
            </button>
            <img
              src={selectedImage.url}
              alt={selectedImage.originalName}
              className="max-h-[80vh] max-w-full rounded-lg object-contain"
            />
            <p className="px-1 pt-3 text-sm font-medium text-slate-700">
              {selectedImage.originalName}
            </p>
          </section>
        </div>
      )}
    </section>
  );
};

export default Attachments;
