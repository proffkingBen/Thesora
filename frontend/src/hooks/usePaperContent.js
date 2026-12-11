import { useEffect, useState } from "react";
import { isCancel } from "axios";
import { getPaperContent } from "../services/paperService.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";

export function usePaperContent(id, enabled = true) {
  const [result, setResult] = useState({ id: null, content: "", error: "" });

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    getPaperContent(id, controller.signal)
      .then((content) => setResult({ id, content, error: "" }))
      .catch((error) => {
        if (isCancel(error)) return;
        setResult({ id, content: "", error: getErrorMessage(error) });
      });

    return () => controller.abort();
  }, [id, enabled]);

  const loading = enabled && result.id !== id;

  return {
    content: !enabled || loading ? "" : result.content,
    loading,
    error: !enabled || loading ? "" : result.error,
  };
}
