import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { FileText, Upload, X } from "lucide-react";
import Button from "../../components/common/Button.jsx";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import { uploadPaper } from "../../services/paperService.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const MAX_FILE_SIZE_LABEL = "20 MB";

function validateFile(file) {
  if (!file.name.toLowerCase().endsWith(".pdf")) {
    return "Choose a PDF file.";
  }
  if (file.type && file.type !== "application/pdf") {
    return "The selected file is not a PDF.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return `The PDF must be ${MAX_FILE_SIZE_LABEL} or smaller.`;
  }
  return "";
}

function formatFileSize(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function UploadPaperPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploaded, setUploaded] = useState(false);

  function chooseFile(nextFile) {
    setError("");
    setUploaded(false);
    if (!nextFile) return;

    const validationError = validateFile(nextFile);
    if (validationError) {
      setFile(null);
      setError(validationError);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFile(nextFile);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    setUploaded(false);

    if (!file) {
      setError("Select a PDF before uploading.");
      return;
    }

    const formData = new FormData(form);
    formData.set("file", file);
    const tags = String(formData.get("tags") ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    formData.set("tags", JSON.stringify(tags));
    const publicationYear = String(formData.get("publicationYear") ?? "").trim();
    if (!publicationYear) formData.delete("publicationYear");

    setUploading(true);
    setProgress(0);
    try {
      await uploadPaper(formData, ({ loaded, total }) => {
        if (total) setProgress(Math.round((loaded / total) * 100));
      });
      setProgress(100);
      setUploaded(true);
      form.reset();
      setFile(null);
    } catch (uploadError) {
      setError(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        to="/library"
        className="text-sm font-medium text-brand-700 hover:underline"
      >
        Back to repository
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold text-slate-900">
        Contribute a past paper
      </h1>
      <p className="mt-2 text-slate-600">
        Upload a PDF for every member to access and study.
      </p>

      <Card className="mt-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setDragging(false);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              chooseFile(event.dataTransfer.files[0]);
            }}
            className={`rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
              dragging
                ? "border-brand-500 bg-brand-50"
                : "border-slate-300 bg-slate-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Choose a PDF file"
              className="sr-only"
              onChange={(event) => chooseFile(event.target.files[0])}
            />
            {file ? (
              <div className="flex flex-col items-center gap-3">
                <FileText size={30} className="text-brand-600" aria-hidden="true" />
                <div>
                  <p className="font-medium text-slate-900">{file.name}</p>
                  <p className="mt-1 text-sm text-slate-500">
                    {formatFileSize(file.size)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={uploading}
                  onClick={() => {
                    setFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  <X size={15} aria-hidden="true" /> Remove file
                </Button>
              </div>
            ) : (
              <>
                <Upload
                  size={30}
                  className="mx-auto text-brand-600"
                  aria-hidden="true"
                />
                <p className="mt-3 font-medium text-slate-900">
                  Drop your PDF here, or choose a file
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  PDF only · up to {MAX_FILE_SIZE_LABEL}
                </p>
                <Button
                  className="mt-4"
                  variant="secondary"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Browse files
                </Button>
              </>
            )}
          </div>

          <Input
            name="title"
            label="Paper title"
            placeholder="Enter the title"
            required
            maxLength={300}
            disabled={uploading}
          />
          <Input
            name="author"
            label="Author"
            placeholder="Author name"
            maxLength={200}
            disabled={uploading}
          />
          <div>
            <label
              htmlFor="abstract"
              className="mb-1.5 block text-sm font-medium text-slate-700"
            >
              Abstract
            </label>
            <textarea
              id="abstract"
              name="abstract"
              rows={4}
              maxLength={10000}
              disabled={uploading}
              placeholder="Optional summary of the paper"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200 disabled:bg-slate-50"
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              name="publicationYear"
              label="Publication year"
              type="number"
              min="1000"
              max={new Date().getFullYear() + 1}
              placeholder="e.g. 2024"
              disabled={uploading}
            />
            <Input
              name="tags"
              label="Tags"
              placeholder="Comma-separated tags"
              hint="Optional. Separate tags with commas."
              maxLength={500}
              disabled={uploading}
            />
          </div>

          {uploading && (
            <div aria-live="polite">
              <div className="mb-1 flex justify-between text-sm text-slate-600">
                <span>Uploading paper</span>
                <span>{progress}%</span>
              </div>
              <progress
                className="h-2 w-full accent-indigo-600"
                max="100"
                value={progress}
                aria-label="Upload progress"
              />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}
          {uploaded && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"
            >
              <span>Paper uploaded successfully.</span>
              <Link
                to="/library"
                className="font-semibold underline underline-offset-2"
              >
                View shared repository
              </Link>
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
            <Button
              variant="secondary"
              disabled={uploading}
              onClick={() => navigate("/library")}
            >
              Cancel
            </Button>
            <Button type="submit" loading={uploading} disabled={uploading || uploaded}>
              {uploading ? "Uploading..." : "Contribute paper"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
