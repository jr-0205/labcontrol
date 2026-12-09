import { useCallback, useEffect, useRef, useState } from 'react';
import { isApiError, type ApiError } from '../api/http-client';

interface AsyncState<T> {
  data: T | null;
  error: ApiError | null;
  loading: boolean;
}

export interface AsyncResult<T> extends AsyncState<T> {
  reload: () => void;
  setData: (updater: T | ((current: T | null) => T | null)) => void;
}

export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[]): AsyncResult<T> {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: null }));

    fetcherRef
      .current()
      .then((data) => {
        if (active) setState({ data, error: null, loading: false });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState((current) => ({
          data: current.data,
          loading: false,
          error: isApiError(error) ? error : null,
        }));
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  const setData = useCallback((updater: T | ((current: T | null) => T | null)) => {
    setState((current) => ({
      ...current,
      data:
        typeof updater === 'function'
          ? (updater as (value: T | null) => T | null)(current.data)
          : updater,
    }));
  }, []);

  return { ...state, reload, setData };
}
