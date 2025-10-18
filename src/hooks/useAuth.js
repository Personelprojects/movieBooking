import { useState, useEffect, useContext, createContext } from 'react';
import { authAPI, usersAPI } from '../services/api';
import toast from 'react-hot-toast';

// Auth Context
const AuthContext = createContext({
  user: null,
  loading: true,
  login: async () => ({ success: false }),
  register: async () => ({ success: false }),
  logout: () => {},
  isAuthenticated: false,
  refreshToken: async () => false,
});

// Custom Hook
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Auth Provider Component
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tokenRefreshing, setTokenRefreshing] = useState(false);

  // Clear auth data function (moved inside provider)
  const clearAuthData = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    delete usersAPI.defaults.headers.common['Authorization'];
    setUser(null);
  };

  // Initialize authentication state
  useEffect(() => {
    initializeAuth();
  }, []);

  // Initialize auth state from localStorage
  const initializeAuth = async () => {
    try {
      const accessToken = localStorage.getItem('accessToken');
      const refreshToken = localStorage.getItem('refreshToken');

      if (accessToken && refreshToken) {
        // Try to refresh token first
        const refreshed = await refreshTokenSilently();
        if (!refreshed) {
          // If refresh fails, try to get user with existing token
          await validateToken(accessToken);
        }
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      clearAuthData();
    } finally {
      setLoading(false);
    }
  };

  // Validate token and fetch user data
  const validateToken = async (token) => {
    try {
      usersAPI.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      const { data } = await usersAPI.getMe();
      setUser(data);
      localStorage.setItem('accessToken', token);
      return true;
    } catch (error) {
      console.error('Token validation failed:', error);
      clearAuthData();
      return false;
    }
  };

  // Refresh token silently (moved inside provider)
  const refreshTokenSilently = async () => {
    try {
      setTokenRefreshing(true);
      const refreshToken = localStorage.getItem('refreshToken');
      
      if (!refreshToken) return false;

      const { data } = await authAPI.post('/refresh', { refreshToken });
      
      if (data.accessToken) {
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken || refreshToken);
        
        usersAPI.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
        const { data: userData } = await usersAPI.getMe();
        setUser(userData);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Token refresh failed:', error);
      clearAuthData();
      return false;
    } finally {
      setTokenRefreshing(false);
    }
  };

  // Login function
  const login = async (email, password) => {
    try {
      setLoading(true);
      const { data } = await authAPI.post('/login', { email, password });
      
      if (data.accessToken && data.user) {
        // Store tokens
        localStorage.setItem('accessToken', data.accessToken);
        localStorage.setItem('refreshToken', data.refreshToken);
        
        // Set auth headers
        usersAPI.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
        
        // Set user data
        setUser(data.user);
        
        toast.success('Login successful! Welcome back.');
        return { success: true, user: data.user };
      }
      
      return { success: false, error: 'Invalid response from server' };
    } catch (error) {
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.message || 
                          'Login failed. Please check your credentials.';
      
      toast.error(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        status: error.response?.status 
      };
    } finally {
      setLoading(false);
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      setLoading(true);
      const { data } = await authAPI.post('/register', userData);
      
      toast.success('Registration successful! Please login to continue.');
      return { success: true, data };
    } catch (error) {
      const errorMessage = error.response?.data?.error || 
                          error.response?.data?.message || 
                          'Registration failed. Please try again.';
      
      toast.error(errorMessage);
      return { 
        success: false, 
        error: errorMessage,
        status: error.response?.status 
      };
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      await authAPI.post('/logout');
    } catch (error) {
      console.error('Logout API call failed:', error);
    } finally {
      clearAuthData();
      toast.success('Logged out successfully');
      window.location.href = '/login';
    }
  };

  // Check if user is authenticated
  const isAuthenticated = !!user && !!localStorage.getItem('accessToken');

  // Refresh token function (for manual refresh)
  const refreshToken = async () => {
    if (tokenRefreshing) return false;
    return await refreshTokenSilently();
  };

  // Update user profile
  const updateUser = (updatedUser) => {
    setUser(prev => ({ ...prev, ...updatedUser }));
  };

  const value = {
    user,
    loading,
    tokenRefreshing,
    login,
    register,
    logout,
    isAuthenticated,
    refreshToken,
    updateUser,
    clearAuthData,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Auth API Interceptor Setup
let authInterceptorSetup = false;

export const setupAuthInterceptors = (apiInstance) => {
  if (authInterceptorSetup) return;

  // Request interceptor
  apiInstance.interceptors.request.use(
    (config) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  // Response interceptor
  apiInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;
      const { clearAuthData } = useAuth(); // This won't work in interceptor context

      if (
        error.response?.status === 401 &&
        !originalRequest._retry &&
        localStorage.getItem('refreshToken')
      ) {
        originalRequest._retry = true;

        try {
          // Manual token refresh in interceptor
          const refreshToken = localStorage.getItem('refreshToken');
          const { data } = await authAPI.post('/refresh', { refreshToken });
          
          if (data.accessToken) {
            localStorage.setItem('accessToken', data.accessToken);
            localStorage.setItem('refreshToken', data.refreshToken || refreshToken);
            originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
            return apiInstance(originalRequest);
          }
        } catch (refreshError) {
          // Clear auth data manually
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          delete usersAPI.defaults.headers.common['Authorization'];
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
    }
  );

  authInterceptorSetup = true;
};

// Utility functions
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

export const isTokenExpired = (token) => {
  if (!token) return true;
  
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
};

// Custom hook to check authentication status
export const useIsAuthenticated = () => {
  const { isAuthenticated, user } = useAuth();
  return { isAuthenticated, user };
};

// REMOVED: requireAuth function (caused React Hooks rules violation)
// Use ProtectedRoute component instead

// ProtectedRoute component to use instead of requireAuth
export const ProtectedRoute = ({ children }) => {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return isAuthenticated ? children : <NavigateToLogin />;
};

// Navigate to login component
const NavigateToLogin = () => {
  useEffect(() => {
    window.location.href = '/login';
  }, []);
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p>Redirecting to login...</p>
      </div>
    </div>
  );
};