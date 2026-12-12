import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { X } from "lucide-react";
import api from "../../axios";
import { STATIC_BLOGS } from "../../constants/staticBlogs";

const initialState = {
  title: "",
  blog_id: "",
};

export default function MediaForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  // Use relative file paths served by backend (proxied during dev)

  const [form, setForm] = useState(initialState);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const selectedFilesRef = useRef(selectedFiles);
  selectedFilesRef.current = selectedFiles;
  const [existingImageUrl, setExistingImageUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => () => {
    selectedFilesRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/media/${id}`)
      .then((res) => {
        setForm({
          title: res.data.title || "",
          blog_id: res.data.blog_id || "",
        });
        if (res.data.file_path) {
          setExistingImageUrl(res.data.file_path);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    setErrors((prev) => {
      const next = { ...prev };
      delete next.image;
      delete next.images;
      return next;
    });

    if (isEdit) {
      const file = incoming[0];
      setSelectedFiles((prev) => {
        prev.forEach((item) => URL.revokeObjectURL(item.preview));
        return [{ id: `${file.name}-${Date.now()}`, file, preview: URL.createObjectURL(file) }];
      });
      return;
    }

    const additions = incoming.map((file, idx) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${idx}`,
      file,
      preview: URL.createObjectURL(file),
    }));
    setSelectedFiles((prev) => [...prev, ...additions]);
  };

  const handleFileChange = (e) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    addFiles(e.dataTransfer?.files);
  };

  const removeSelectedFile = (fileId) => {
    setSelectedFiles((prev) => {
      const removed = prev.find((item) => item.id === fileId);
      if (removed) URL.revokeObjectURL(removed.preview);
      return prev.filter((item) => item.id !== fileId);
    });
  };

  const clearSelectedFiles = () => {
    setSelectedFiles((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.preview));
      return [];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});

    const formData = new FormData();
    formData.append("title", form.title);
    formData.append("blog_id", form.blog_id || "");

    if (isEdit) {
      if (selectedFiles[0]) {
        formData.append("image", selectedFiles[0].file);
      }
    } else {
      selectedFiles.forEach((item) => {
        formData.append("images[]", item.file);
      });
    }

    try {
      if (isEdit) {
        formData.append("_method", "PUT");
        await api.post(`/media/${id}`, formData);
      } else {
        await api.post("/media", formData);
      }
      navigate("/admin/media");
    } catch (err) {
      if (err.response?.status === 422) {
        setErrors(err.response.data.errors || {});
      } else {
        console.error(err);
        alert(err.response?.data?.message || "Something went wrong while saving the media item.");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-muted flex items-center gap-2">
        <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-sacramento" />
        <span>Loading media details...</span>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {isEdit ? "Edit Media Item" : "Upload New Media"}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {isEdit ? "Update details or replace the media file." : "Add a photo to the public safari booking gallery."}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 rounded-3xl bg-white dark:bg-[#16231c] border border-border-light dark:border-border-dark/60 p-6 sm:p-8 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-charcoal dark:text-white mb-1">
            Media Title
          </label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Majestic Lion in Yala National Park"
            className="form-input"
          />
          {errors.title && (
            <p className="text-red-500 text-xs mt-1">{errors.title[0]}</p>
          )}
        </div>

        {/* Related Blog */}
        <div>
          <label className="block text-sm font-medium text-charcoal dark:text-white mb-1">
            Related Blog
          </label>
          <select
            name="blog_id"
            value={form.blog_id}
            onChange={handleChange}
            className="form-input"
          >
            <option value="" className="bg-white dark:bg-[#16231c] text-charcoal dark:text-white">No Related Blog</option>
            {STATIC_BLOGS.map((blog) => (
              <option key={blog.blogId} value={blog.blogId} className="bg-white dark:bg-[#16231c] text-charcoal dark:text-white">
                {blog.title}
              </option>
            ))}
          </select>
          {errors.blog_id && (
            <p className="text-red-500 text-xs mt-1">{errors.blog_id[0]}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="block text-sm font-medium text-charcoal dark:text-white">
              {isEdit ? "Image File" : "Image Files"}
            </label>
            {!isEdit && selectedFiles.length > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-muted">
                  {selectedFiles.length} {selectedFiles.length === 1 ? "image" : "images"} selected
                </span>
                <button
                  type="button"
                  onClick={clearSelectedFiles}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {isEdit && (selectedFiles[0]?.preview || existingImageUrl) && (
            <div className="mb-4">
              <span className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                {selectedFiles[0]?.preview ? "New Preview:" : "Current Image:"}
              </span>
              <div className="relative aspect-video max-w-sm rounded-lg overflow-hidden border border-border-light bg-surface-2 dark:border-border-dark">
                <img
                  src={selectedFiles[0]?.preview || existingImageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          {!isEdit && selectedFiles.length > 0 && (
            <div className="mb-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {selectedFiles.map((item, idx) => (
                <div
                  key={item.id}
                  className="relative aspect-video rounded-xl overflow-hidden border border-border-light bg-surface-2 dark:border-border-dark group"
                >
                  <img
                    src={item.preview}
                    alt={item.file.name || `Preview ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeSelectedFile(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="absolute top-1.5 right-1.5 rounded-full bg-black/65 p-1 text-white hover:bg-rose-600 transition-colors"
                  >
                    <X size={14} />
                  </button>
                  <span className="absolute bottom-1.5 left-1.5 right-1.5 truncate rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                    {item.file.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div
            className="flex items-center justify-center w-full"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <label
              className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition ${
                isDragging
                  ? "border-sacramento bg-sacramento/5 dark:bg-sacramento/10"
                  : "border-border-light bg-surface-2 hover:bg-offwhite-100 dark:border-border-dark dark:bg-surface-2 dark:hover:bg-surface"
              }`}
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg className="w-8 h-8 mb-3 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path>
                </svg>
                <p className="mb-2 text-sm text-muted">
                  <span className="font-semibold">Click to upload</span> or drag and drop{!isEdit ? " one or more images" : ""}
                </p>
                <p className="text-xs text-muted/70">Any image type and file size supported</p>
              </div>
              <input
                type="file"
                accept="image/*"
                multiple={!isEdit}
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
          {(errors.image || errors.images) && (
            <p className="text-red-500 text-xs mt-1">
              {(errors.image || errors.images)[0]}
            </p>
          )}
        </div>

        <div className="flex gap-3 pt-3 border-t border-border-light dark:border-border-dark">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : isEdit
                ? "Update Media"
                : selectedFiles.length > 1
                  ? `Upload ${selectedFiles.length} Media Items`
                  : "Upload Media"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/admin/media")}
            className="btn-secondary"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}