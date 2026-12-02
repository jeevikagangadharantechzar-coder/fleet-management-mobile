import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { onSocket } from './realtime';

/**
 * Loads data with `loader()`, reloads when the screen regains focus and when the
 * backend announces a change to one of `entities` (e.g. ['trips', 'expenses']).
 * `dep`: when it changes (e.g. the selected day), the data is loaded again from scratch.
 */
export function useLoader(loader, entities = [], dep = undefined) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;
  const reqId = useRef(0);

  const load = useCallback(async (mode = 'silent') => {
    const id = ++reqId.current;
    if (mode === 'refresh') setRefreshing(true);
    if (mode === 'reset') setLoading(true);
    try {
      const result = await loaderRef.current();
      if (id !== reqId.current) return; // a newer load already answered
      setData(result);
      setError(null);
    } catch (err) {
      if (id === reqId.current) setError(err.message);
    } finally {
      if (id === reqId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Reload from scratch when `dep` changes (skips the first render — focus already loads).
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    load('reset');
  }, [dep, load]);

  const key = entities.join(',');
  useEffect(() => {
    if (!key) return undefined;
    const wanted = key.split(',');
    return onSocket('data:changed', ({ entity } = {}) => {
      if (wanted.includes(entity)) load();
    });
  }, [key, load]);

  return { data, error, loading, refreshing, reload: load, refresh: () => load('refresh'), setData };
}
