import { useState } from "react";
import Dialog from "../common/Dialog.jsx";
import Button from "../common/Button.jsx";
import { getErrorMessage } from "../../utils/getErrorMessage.js";

export default function DeletePaperDialog({ paper, onClose, onConfirm }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirm() {
    setDeleting(true);
    setError("");
    try {
      await onConfirm(paper);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={Boolean(paper)} onClose={onClose} title="Delete this paper?">
      <p className="text-slate-600">
        <strong className="text-slate-900">{paper?.title}</strong> will be
        removed from the shared repository for every member. This cannot be
        undone.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="secondary" onClick={onClose} disabled={deleting}>
          Cancel
        </Button>
        <Button variant="danger" onClick={handleConfirm} loading={deleting}>
          {deleting ? "Deleting..." : "Delete"}
        </Button>
      </div>
    </Dialog>
  );
}
