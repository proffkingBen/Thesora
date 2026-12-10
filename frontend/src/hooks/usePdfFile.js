import { useEffect, useState } from "react";
import { isCancel } from "axios";
import { downloadPaperFile } from "../services/paperService.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";

// Fetches the PDF through the backend's authorized download endpoint.
export function usePdfFile(id) {
  const [result, setResult] = useState({ id: null, file: null, error: "" });

  useEffect(() => {
    const controller = new AbortController();

    downloadPaperFile(id, controller.signal)
      .then((file) => setResult({ id, file, error: "" }))
      .catch((error) => {
        if (isCancel(error)) return;
        setResult({ id, file: null, error: getErrorMessage(error) });
      });

    return () => controller.abort();
  }, [id]);

  const loading = result.id !== id;

  return {
    file: loading ? null : result.file,
    loading,
    error: loading ? "" : result.error,
  };
}
