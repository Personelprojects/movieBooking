export const isAuthenticated = () => {
  const token = localStorage.getItem('accessToken');
  return !!token;
};

export const getToken = () => {
  return localStorage.getItem('accessToken');
};

export const logout = () => {
  localStorage.clear();
  if (window.location.pathname !== '/login') {
    localStorage.clear();
    window.location.href = '/login';
  }
};

export const setAuthTokens = (accessToken, refreshToken) => {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
};