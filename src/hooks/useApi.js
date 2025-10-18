import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';

export const useApi = (apiCall) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await apiCall(...args);
      setData(result.data);
      return { success: true, data: result.data };
    } catch (err) {
      setError(err.response?.data?.error || 'API call failed');
      return { success: false, error: err.response?.data?.error };
    } finally {
      setLoading(false);
    }
  }, [apiCall]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
  }, []);

  return { data, loading, error, execute, reset };
};