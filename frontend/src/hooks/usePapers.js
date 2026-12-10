import { useEffect, useState } from "react";
import { isCancel } from "axios";
import { getPapers } from "../services/paperService.js";
import { getErrorMessage } from "../utils/getErrorMessage.js";

export function usePapers(params) {
  const [state, setState] = useState({
    papers: [],
    total: 0,
    totalPages: 1,
    loading: true,
    error: "",
  });
  const [reloadKey, setReloadKey] = useState(0);

  // Objects are "new" on every render, so we compare them as text instead.
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    const controller = new AbortController();
    setState((previous) => ({ ...previous, loading: true, error: "" }));

    getPapers(JSON.parse(paramsKey), controller.signal)
      .then((data) => setState({ ...data, loading: false, error: "" }))
      .catch((error) => {
        if (isCancel(error)) return; // we cancelled it on purpose, so ignore
        setState((previous) => ({
          ...previous,
          loading: false,
          error: getErrorMessage(error),
        }));
      });

    // If params change before the request finishes, cancel the old request
    return () => controller.abort();
  }, [paramsKey, reloadKey]);

  return { ...state, refetch: () => setReloadKey((key) => key + 1) };
}
