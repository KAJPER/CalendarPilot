import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

// Simple function to check if JWT token is expired
const isTokenExpired = (token: string): boolean => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Date.now() / 1000;
    return payload.exp < currentTime;
  } catch (error) {
    return true; // If we can't decode it, consider it expired
  }
};

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  createdAt: string;
  preferences?: Record<string, any>;
  timezone?: string;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (userData: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (userData: Partial<User>) => Promise<void>;
  refreshToken: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const API_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';

  // Check for existing session on mount
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const token = localStorage.getItem('calendarpilot-token');
      if (!token) {
        console.log('No token found, user not authenticated');
        setLoading(false);
        return;
      }

      // Check if token is expired before making API call
      if (isTokenExpired(token)) {
        console.log('Token is expired, removing from storage');
        localStorage.removeItem('calendarpilot-token');
        localStorage.removeItem('calendarpilot-refresh-token');
        setLoading(false);
        return;
      }

      console.log('Checking auth status with token:', token.substring(0, 20) + '...');

      const response = await fetch(`${API_URL}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      console.log('Auth check response status:', response.status);

      if (response.ok) {
        const result = await response.json();
        console.log('Auth check result:', result);
        
        if (result.success && result.data) {
          // Extract user from nested data structure
          const userData = result.data.id ? result.data : result.data.user;
          setUser(userData);
          console.log('User authenticated successfully:', userData.email);
        } else {
          console.log('Invalid response structure:', result);
          localStorage.removeItem('calendarpilot-token');
          localStorage.removeItem('calendarpilot-refresh-token');
        }
      } else if (response.status === 401) {
        console.log('Token expired, trying to refresh...');
        await tryRefreshToken();
      } else {
        console.log('Auth check failed with status:', response.status);
        localStorage.removeItem('calendarpilot-token');
        localStorage.removeItem('calendarpilot-refresh-token');
      }
    } catch (error) {
      console.error('Auth check error:', error);
      
      // If it's a network error, don't clear tokens - just set loading to false
      if (error instanceof TypeError && error.message.includes('fetch')) {
        console.log('Network error during auth check, keeping tokens');
        setLoading(false);
        return;
      }
      
      // For other errors, clear tokens
      localStorage.removeItem('calendarpilot-token');
      localStorage.removeItem('calendarpilot-refresh-token');
    } finally {
      setLoading(false);
    }
  };

  const tryRefreshToken = async () => {
    try {
      const refreshToken = localStorage.getItem('calendarpilot-refresh-token');
      if (!refreshToken) {
        return;
      }

      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          localStorage.setItem('calendarpilot-token', result.data.token);
          localStorage.setItem('calendarpilot-refresh-token', result.data.refreshToken);
          setUser(result.data.user);
        }
      } else {
        localStorage.removeItem('calendarpilot-token');
        localStorage.removeItem('calendarpilot-refresh-token');
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      localStorage.removeItem('calendarpilot-token');
      localStorage.removeItem('calendarpilot-refresh-token');
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Błąd logowania');
      }

      if (result.success) {
        console.log('Login successful, storing token and user data');
        localStorage.setItem('calendarpilot-token', result.data.token);
        
        // Only store refresh token if it exists
        if (result.data.refreshToken) {
          localStorage.setItem('calendarpilot-refresh-token', result.data.refreshToken);
        }
        
        setUser(result.data.user);
        console.log('User logged in:', result.data.user.email);
      } else {
        throw new Error(result.message || 'Błąd logowania');
      }
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (userData: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Błąd rejestracji');
      }

      if (result.success) {
        console.log('Registration successful, storing token and user data');
        localStorage.setItem('calendarpilot-token', result.data.token);
        
        // Only store refresh token if it exists
        if (result.data.refreshToken) {
          localStorage.setItem('calendarpilot-refresh-token', result.data.refreshToken);
        }
        
        setUser(result.data.user);
        console.log('User registered:', result.data.user.email);
      } else {
        throw new Error(result.message || 'Błąd rejestracji');
      }
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      const token = localStorage.getItem('calendarpilot-token');
      if (token) {
        await fetch(`${API_URL}/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('calendarpilot-token');
      localStorage.removeItem('calendarpilot-refresh-token');
      localStorage.removeItem('calendarpilot-events');
      localStorage.removeItem('calendarpilot-conversation-id');
      setUser(null);
    }
  };

  const updateUser = async (userData: Partial<User>) => {
    try {
      const token = localStorage.getItem('calendarpilot-token');
      if (!token) {
        throw new Error('Nie jesteś zalogowany');
      }

      const response = await fetch(`${API_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Błąd aktualizacji profilu');
      }

      if (result.success) {
        setUser(result.data.user);
      } else {
        throw new Error(result.message || 'Błąd aktualizacji profilu');
      }
    } catch (error) {
      console.error('Update user error:', error);
      throw error;
    }
  };

  const refreshToken = async () => {
    await tryRefreshToken();
  };

  const value: AuthContextType = {
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    refreshToken,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;