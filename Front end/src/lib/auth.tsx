import React, { createContext, useContext, useEffect, useState } from "react";

export type UserRole = "patient" | "physician" | "guest";

export interface User {
  id: string;
  name: string;
  email?: string;
  role: UserRole;
  isGuest: boolean;
  specialty?: string;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isGuest: boolean;
  login: (email: string, role?: UserRole, name?: string) => void;
  loginAsGuest: () => void;
  logout: () => void;
}

const STORAGE_KEY = "vitalis_auth_user";

const DEFAULT_GUEST_USER: User = {
  id: "guest-user-01",
  name: "Guest Explorer",
  role: "guest",
  isGuest: true,
};

export const DEMO_ACCOUNTS = [
  {
    name: "Dr. Sarah Chen, MD",
    email: "sarah.chen@vitalis-clinic.com",
    role: "physician" as UserRole,
    specialty: "Pulmonology & Critical Care",
    badge: "Physician",
  },
  {
    name: "Alex Taylor",
    email: "alex.taylor@example.com",
    role: "patient" as UserRole,
    specialty: "General Patient",
    badge: "Patient",
  },
];

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          return DEFAULT_GUEST_USER;
        }
      }
    }
    // Default to Guest mode if no active session
    return DEFAULT_GUEST_USER;
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [user]);

  const login = (email: string, role: UserRole = "patient", name?: string) => {
    const formattedName =
      name ||
      email
        .split("@")[0]
        .replace(/[._]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    const newUser: User = {
      id: `usr-${Math.random().toString(36).substring(2, 9)}`,
      name: formattedName,
      email,
      role,
      isGuest: false,
      specialty: role === "physician" ? "Clinical Specialist" : undefined,
    };
    setUser(newUser);
  };

  const loginAsGuest = () => {
    setUser(DEFAULT_GUEST_USER);
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user && !user.isGuest,
        isGuest: !user || user.isGuest,
        login,
        loginAsGuest,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
