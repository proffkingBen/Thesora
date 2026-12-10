import { useEffect, useState } from "react";
import { isCancel } from "axios";
import { getPaper } from "../services/paperService.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";

const IN_PROGRESS = ["PENDING", "PROCESSING"];

// Loads one paper. While the backend is still processing it, the hook
// quietly checks again every 5 seconds so the status badge updates by itself.
export function usePaper(id) {
  const [result, setResult] = useState({ key: null, paper: null, error: "" });
  const [reloadKey, setReloadKey] = useState(0);
  const [pollTick, setPollTick] = useState(0);

  const requestKey = `${id}|${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();

    getPaper(id, controller.signal)
      .then((paper) => setResult({ key: requestKey, paper, error: "" }))
      .catch((error) => {
        if (isCancel(error)) return;
        setResult({ key: requestKey, paper: null, error: getErrorMessage(error) });
      });

    return () => controller.abort();
  }, [id, requestKey, pollTick]);

  const status = String(result.paper?.status ?? "").toUpperCase();
  const shouldPoll = IN_PROGRESS.includes(status);

  useEffect(() => {
    if (!shouldPoll) return;
    const timer = setTimeout(() => setPollTick((tick) => tick + 1), 5000);
    return () => clearTimeout(timer);
  }, [shouldPoll, pollTick]);

  // Loading means "the data we hold belongs to an older request"
  const loading = result.key !== requestKey;

  return {
    paper: loading ? null : result.paper,
    loading,
    error: loading ? "" : result.error,
    refetch: () => setReloadKey((key) => key + 1),
  };
}
