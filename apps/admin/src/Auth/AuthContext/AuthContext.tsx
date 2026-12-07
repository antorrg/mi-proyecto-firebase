import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { authService } from '../authService';
import {
  UserRole,
  RoleHierarchy,
  type UserSession,
  type LoginCredentials,
  type AuthContextType,
} from '../types';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const checkAuth = useCallback(async (): Promise<UserSession | null> => {
    setIsLoading(true);
    try {
      const sessionUser = await authService.getCurrentSession();
      if (sessionUser && sessionUser.id) {
        setUser(sessionUser);
        setIsAuthenticated(true);
        return sessionUser;
      }

      setUser(null);
      setIsAuthenticated(false);
      return null;
    } catch {
      setUser(null);
      setIsAuthenticated(false);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = authService.subscribeAuthState((sessionUser) => {
      if (sessionUser && sessionUser.id) {
        setUser(sessionUser);
        setIsAuthenticated(true);
      } else {
        setUser(null);
        setIsAuthenticated(false);
      }
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (data: LoginCredentials | UserSession): Promise<UserSession> => {
    if ('password' in data && typeof data.password === 'string') {
      const response = await authService.signIn({
        email: data.email,
        password: data.password,
      });
      setUser(response);
      setIsAuthenticated(true);
      return response;
    } else {
      const session = data as UserSession;
      authService.saveSession(session);
      setUser(session);
      setIsAuthenticated(true);
      return session;
    }
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await authService.signOut();
    } catch (err) {
      console.warn('Error al cerrar sesión:', err);
    } finally {
      setUser(null);
      setIsAuthenticated(false);
    }
  }, []);

  const hasRole = useCallback(
    (role: UserRole): boolean => {
      return user?.role === role;
    },
    [user]
  );

  const hasMinRole = useCallback(
    (minRole: UserRole): boolean => {
      if (!user?.role) return false;
      const userLevel = RoleHierarchy[user.role] ?? 0;
      const requiredLevel = RoleHierarchy[minRole] ?? 0;
      return userLevel >= requiredLevel;
    },
    [user]
  );

  const canAccess = useCallback(
    (allowedRoles: UserRole[]): boolean => {
      if (!user?.role) return false;
      return allowedRoles.includes(user.role);
    },
    [user]
  );

  const value: AuthContextType = {
    user,
    isAuthenticated,
    authenticated: isAuthenticated,
    isLoading,
    login,
    logout,
    checkAuth,
    hasRole,
    hasMinRole,
    canAccess,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  }
  return context;
};

export default AuthContext;
