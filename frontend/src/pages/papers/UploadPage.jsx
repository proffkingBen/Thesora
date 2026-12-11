import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { isCancel } from "axios";
import { UploadCloud, FileText, X, AlertCircle } from "lucide-react";
import Card from "../../components/common/Card.jsx";
import Input from "../../components/common/Input.jsx";
import Textarea from "../../components/common/Textarea.jsx";
import Button from "../../components/common/Button.jsx";
import { uploadPaper } from "../../services/paperService.js";
import { uploadSchema } from "../../utils/paperSchemas.js";
import { formatFileSize } from "../../utils/formatters.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";
import { ACCEPT_ATTR, FORMAT_LABEL, isAllowedFile } from "../../utils/uploadFileTypes.js";

// Change this to match your backend's upload limit.
const MAX_SIZE_MB = 20;
const MAX_SIZE = MAX_SIZE_MB * 1024 * 1024;

function validateFile(file) {
  if (!isAllowedFile(file)) return `Choose a ${FORMAT_LABEL} file.`;
  if (file.size === 0) return "This file is empty.";
  if (file.size > MAX_SIZE) return `This file is ${formatFileSize(file.size)}. The limit is ${MAX_SIZE_MB} MB.`;
  return "";
}

export default function UploadPage() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(uploadSchema),
    defaultValues: { unit: "", title: "", author: "", abstract: "", publicationYear: "", tags: "" },
  });

  function chooseFile(selected) {
    if (!selected) return;
    const problem = validateFile(selected);
    if (problem) {
      setFile(null);
      setFileError(problem);
      return;
    }
    setFileError("");
    setFile(selected);
    // Save some typing: use the file name as the title if it is still empty
    if (!getValues("title")) {
      setValue(
        "title",
        selected.name.replace(/\.(pdf|docx|pptx?|txt|md)$/i, ""),
        { shouldValidate: true },
      );
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files?.[0]);
  }

  async function onSubmit(values) {
    if (!file) {
      setFileError(`Choose a ${FORMAT_LABEL} file to upload.`);
      return;
    }

    setServerError("");
    setProgress(0);

    // FormData is how browsers send a file together with text fields
    const formData = new FormData();
    formData.append("file", file);
    formData.append("unit", values.unit);
    formData.append("title", values.title);
    if (values.author) formData.append("author", values.author);
    if (values.abstract) formData.append("abstract", values.abstract);
    if (values.publicationYear) formData.append("publicationYear", values.publicationYear);
    if (values.tags) formData.append("tags", values.tags);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const paper = await uploadPaper(formData, { onProgress: setProgress, signal: controller.signal });
      navigate(paper.id ? `/papers/${paper.id}` : "/library", {
        replace: true,
        state: { justUploaded: true },
      });
    } catch (error) {
      setProgress(0);
      setServerError(isCancel(error) ? "Upload cancelled." : getErrorMessage(error));
    } finally {
      abortRef.current = null;
    }
  }

  function handleCancel() {
    if (abortRef.current) {
      abortRef.current.abort(); // stop the upload in progress
    } else {
      navigate("/library");
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="font-display text-3xl font-bold text-slate-900">Upload a paper</h1>
      <p className="mt-1 text-slate-600">
            Add a document to your library. Once it is processed, you can read or download it and ask the AI about it.
      </p>
      <p role="note" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        Uploaded papers are visible to all registered members. Only you can edit or delete papers you upload.
      </p>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 space-y-6">
        {serverError && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {serverError}
          </div>
        )}

        {/* Step 1: the file */}
        {file ? (
          <Card className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <FileText size={24} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-slate-900">{file.name}</p>
              <p className="text-sm text-slate-500">{formatFileSize(file.size)} - {FORMAT_LABEL}</p>
            </div>
            <button
              type="button"
              onClick={() => setFile(null)}
              disabled={isSubmitting}
              aria-label="Remove selected file"
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </Card>
        ) : (
          <div>
            <div
              role="button"
              tabIndex={0}
              aria-label={`Choose a ${FORMAT_LABEL} file, or drag and drop it here`}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  inputRef.current?.click();
                }
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${
                dragging
                  ? "border-brand-500 bg-brand-50"
                  : "border-slate-300 bg-white hover:border-brand-400 hover:bg-brand-50/50"
              }`}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <UploadCloud size={28} aria-hidden="true" />
              </span>
              <p className="mt-4 font-medium text-slate-900">
                Drag a document here, or <span className="text-brand-600 underline">browse your files</span>
              </p>
              <p className="mt-1 text-sm text-slate-500">{FORMAT_LABEL}, up to {MAX_SIZE_MB} MB</p>
            </div>
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT_ATTR}
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                chooseFile(event.target.files?.[0]);
                event.target.value = ""; // lets you pick the same file again
              }}
            />
          </div>
        )}
        {fileError && (
          <p role="alert" className="flex items-center gap-1 text-sm text-red-600">
            <AlertCircle size={14} aria-hidden="true" /> {fileError}
          </p>
        )}

        {/* Step 2: the details */}
        <Card className="space-y-5">
          <Input
            label="Unit code or name"
            placeholder="e.g. BIO 204 or Cell Biology"
            hint="Required so members can find papers for their course."
            required
            maxLength={120}
            error={errors.unit?.message}
            {...register("unit")}
          />
          <Input label="Title" placeholder="Paper title" error={errors.title?.message} {...register("title")} />
          <Input label="Author" placeholder="Author or authors" error={errors.author?.message} {...register("author")} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Publication year"
              inputMode="numeric"
              placeholder="2024"
              error={errors.publicationYear?.message}
              {...register("publicationYear")}
            />
            <Input
              label="Tags"
              placeholder="machine learning, health"
              hint="Separate tags with commas."
              error={errors.tags?.message}
              {...register("tags")}
            />
          </div>
          <Textarea
            label="Abstract"
            rows={5}
            placeholder="Paste the abstract here (optional)"
            error={errors.abstract?.message}
            {...register("abstract")}
          />
        </Card>

        {/* Progress */}
        {isSubmitting && (
          <div>
            <div className="mb-1.5 flex justify-between text-sm text-slate-600">
              <span>{progress < 100 ? "Uploading..." : "Saving your paper..."}</span>
              <span>{progress}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="h-2.5 overflow-hidden rounded-full bg-slate-200"
            >
              <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" size="lg" onClick={handleCancel}>
            Cancel
          </Button>
          <Button type="submit" size="lg" loading={isSubmitting}>
            {isSubmitting ? "Uploading..." : "Upload paper"}
          </Button>
        </div>
      </form>
    </div>
  );
}
