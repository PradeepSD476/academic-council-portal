import { useCallback, useEffect, useState } from "react";
import { errorMessage, listOf } from "./researchVault";

// Loads a Research Vault list whenever `deps` change, after a short pause so typing in a
// search box doesn't fire a request per key. `response` keeps the raw reply for totals.
export function useVaultList(load, deps) {
  const [state, setState] = useState({ items: [], response: null, loading: true, error: "" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    const timer = setTimeout(() => {
      load()
        .then((response) => { if (alive) setState({ items: listOf(response), response, loading: false, error: "" }); })
        .catch((error) => { if (alive) setState((s) => ({ ...s, loading: false, error: errorMessage(error) })); });
    }, 300);
    return () => { alive = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- callers list what the request depends on
  }, [...deps, attempt]);

  const setItems = useCallback((change) => setState((s) => ({ ...s, items: change(s.items) })), []);
  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  return { ...state, setItems, reload };
}
