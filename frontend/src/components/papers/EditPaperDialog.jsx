import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";
import Dialog from "../common/Dialog.jsx";
import Input from "../common/Input.jsx";
import Textarea from "../common/Textarea.jsx";
import Button from "../common/Button.jsx";
import { updatePaper } from "../../services/paperService.js";
import { paperMetadataSchema } from "../../utils/paperSchemas.js";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

// Render this only while editing, so the form starts fresh each time it opens.
export default function EditPaperDialog({ paper, onClose, onSaved }) {
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(paperMetadataSchema),
    defaultValues: {
      unit: paper.unit ?? "",
      title: paper.title ?? "",
      author: paper.author ?? "",
      abstract: paper.abstract ?? "",
      publicationYear: paper.year ? String(paper.year) : "",
    },
  });

  async function onSubmit(values) {
    setServerError("");
    try {
      await updatePaper(paper.id, {
        unit: values.unit,
        title: values.title,
        author: values.author,
        abstract: values.abstract,
        publicationYear: values.publicationYear ? Number(values.publicationYear) : null,
      });
      onSaved();
    } catch (error) {
      setServerError(getErrorMessage(error));
    }
  }

  return (
    <Dialog open onClose={onClose} title="Edit paper details">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            {serverError}
          </div>
        )}
        <Input
          label="Unit code or name"
          placeholder="e.g. BIO 204 or Cell Biology"
          required
          maxLength={120}
          error={errors.unit?.message}
          {...register("unit")}
        />
        <Input label="Title" error={errors.title?.message} {...register("title")} />
        <Input label="Author" error={errors.author?.message} {...register("author")} />
        <Input
          label="Publication year"
          inputMode="numeric"
          placeholder="2024"
          error={errors.publicationYear?.message}
          {...register("publicationYear")}
        />
        <Textarea label="Abstract" rows={5} error={errors.abstract?.message} {...register("abstract")} />
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" loading={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
