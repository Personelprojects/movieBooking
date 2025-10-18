import axios from 'axios';

// Base API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

// Create API instances WITHOUT interceptors initially
export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const authAPI = axios.create({
  baseURL: `${API_BASE_URL}/auth`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const usersAPI = axios.create({
  baseURL: `${API_BASE_URL}/users`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API endpoint methods
authAPI.login = (credentials) => authAPI.post('/login', credentials);
authAPI.register = (userData) => authAPI.post('/register', userData);
authAPI.logout = () => authAPI.post('/logout');
authAPI.refreshToken = (tokens) => authAPI.post('/refresh', tokens);

usersAPI.getMe = () => usersAPI.get('/me');

// Export interceptors setup function separately
export const setupApiInterceptors = () => {
  // Request interceptor - add token to requests
  const requestInterceptor = (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  };

  const responseInterceptor = async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      localStorage.getItem('refreshToken')
    ) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        const { data } = await authAPI.post('/refresh', { refreshToken });
        
        if (data.accessToken) {
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken || refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          return api.request(originalRequest);
        }
      } catch (refreshError) {
        // Clear auth data and redirect
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }

    return Promise.reject(error);
  };

  // Apply to all API instances
  [api, authAPI, usersAPI].forEach(instance => {
    instance.interceptors.request.use(requestInterceptor);
    instance.interceptors.response.use(
      (response) => response,
      responseInterceptor
    );
  });
};

export default api;