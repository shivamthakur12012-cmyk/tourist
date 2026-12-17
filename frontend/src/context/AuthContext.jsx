import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [roleProfile, setRoleProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);

  const connectSocket = useCallback(async (token) => {
    if (!token) return;
    const sockUrl = (import.meta.env.VITE_SOCKET_URL || '').trim();
    // Skip Socket.IO in serverless deployments unless an explicit Socket server URL is configured
    if (!sockUrl && !import.meta.env.DEV) {
      return null;
    }
    const { io } = await import('socket.io-client');
    const s = io(sockUrl || undefined, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });
    setSocket(s);
    return s;
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('ic_token');
    if (!token) {
      setUser(null);
      setRoleProfile(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
      setRoleProfile(data.roleProfile);
      connectSocket(token);
    } catch {
      localStorage.removeItem('ic_token');
      setUser(null);
      setRoleProfile(null);
    } finally {
      setLoading(false);
    }
  }, [connectSocket]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  useEffect(() => {
    return () => {
      if (socket) socket.disconnect();
    };
  }, [socket]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('ic_token', data.token);
    setUser(data.user);
    setRoleProfile(data.roleProfile);
    if (socket) socket.disconnect();
    connectSocket(data.token);
    return data;
  };

  const requestOtp = async (callingCode, phone) => {
    const { data } = await api.post('/auth/otp/request', { callingCode, phone });
    return data;
  };

  const verifyOtp = async (callingCode, phone, otp) => {
    const { data } = await api.post('/auth/otp/verify', { callingCode, phone, otp });
    localStorage.setItem('ic_token', data.token);
    setUser(data.user);
    setRoleProfile(data.roleProfile);
    if (socket) socket.disconnect();
    connectSocket(data.token);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('ic_token', data.token);
    setUser(data.user);
    setRoleProfile(data.tourist);
    if (socket) socket.disconnect();
    connectSocket(data.token);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    }
    localStorage.removeItem('ic_token');
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
    setUser(null);
    setRoleProfile(null);
  };

  const getDashboardRoute = (role = user?.role) => {
    switch (role) {
      case 'admin':
      case 'super_admin':
      case 'operations':
        return '/admin';
      case 'guide':
        return '/guide';
      case 'driver':
        return '/driver';
      case 'customer_support':
        return '/support';
      case 'emergency_support':
        return '/emergency';
      case 'hotel_partner':
        return '/admin';
      default:
        return '/dashboard';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        roleProfile,
        loading,
        socket,
        login,
        requestOtp,
        verifyOtp,
        register,
        logout,
        refreshMe,
        getDashboardRoute,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
