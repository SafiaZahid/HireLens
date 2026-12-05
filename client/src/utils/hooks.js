import { useCallback, useEffect, useRef, useState } from "react";

export function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Runs an async loader and tracks { loading, error, data }; ignores stale runs. `reload()` re-runs it. */
export function useLoad(loader, deps = []) {
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [tick, setTick] = useState(0);
  const ref = useRef(loader);
  ref.current = loader;
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: "" }));
    ref.current()
      .then((data) => alive && setState({ loading: false, error: "", data }))
      .catch((err) => alive && setState({ loading: false, error: err.message || "Something went wrong.", data: null }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload, setData: (data) => setState((s) => ({ ...s, data })) };
}

export function useDocumentTitle(title) {
  useEffect(() => {
    const prev = document.title;
    if (title) document.title = `${title} · HireLens`;
    return () => { document.title = prev; };
  }, [title]);
}
