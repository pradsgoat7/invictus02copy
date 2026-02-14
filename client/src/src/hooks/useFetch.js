import { useCallback, useEffect, useState } from "react";

const useFetch = (fetcher, immediate = true) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState("");

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError("");
      try {
        const response = await fetcher(...args);
        setData(response);
        return response;
      } catch (err) {
        const message = err?.response?.data?.message || err.message || "Something went wrong";
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fetcher]
  );

  useEffect(() => {
    if (!immediate) {
      return;
    }
    execute().catch(() => {});
  }, [execute, immediate]);

  return { data, loading, error, execute, setData, setError };
};

export default useFetch;
