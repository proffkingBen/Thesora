import { useEffect, useState } from "react";
import { isCancel } from "axios";
import { downloadPaperPreview } from "../services/paperService.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";

// Fetches the PDF through the backend's authorized download endpoint.
export function usePdfFile(id, enabled = true) {
  const [result, setResult] = useState({ id: null, file: null, error: "" });

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    downloadPaperPreview(id, controller.signal)
      .then((file) => setResult({ id, file, error: "" }))
      .catch((error) => {
        if (isCancel(error)) return;
        setResult({ id, file: null, error: getErrorMessage(error) });
      });

    return () => controller.abort();
  }, [id, enabled]);

  const loading = enabled && result.id !== id;

  return {
    file: !enabled || loading ? null : result.file,
    loading,
    error: !enabled || loading ? "" : result.error,
  };
}
