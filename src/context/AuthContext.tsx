import React, { createContext, useState, useContext, ReactNode } from "react";
import { verifyReviewer } from "../services/supabaseService";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

interface AuthContextType {
  currentReviewer: string | null;
  isAuthenticated: boolean;
  login: (reviewerInput: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentReviewer, setCurrentReviewer] = useState<string | null>(
    localStorage.getItem("reviewerName")
  );
  const navigate = useNavigate();

  const isAuthenticated = !!currentReviewer;

  const login = async (reviewerInput: string) => {
    try {
      const matchedName = await verifyReviewer(reviewerInput);
      if (matchedName) {
        setCurrentReviewer(matchedName);
        localStorage.setItem("reviewerName", matchedName);
        toast.success(`${matchedName}님, 환영합니다!`);
        navigate("/review");
      } else {
        toast.error("잘못된 심사자 이름 또는 이메일입니다. 다시 확인해 주세요.");
      }
    } catch (error) {
      toast.error("로그인 중 오류가 발생했습니다.");
      console.error("Login error:", error);
    }
  };

  const logout = () => {
    setCurrentReviewer(null);
    localStorage.removeItem("reviewerName");
    navigate("/");
  };

  return (
    <AuthContext.Provider value={{ currentReviewer, isAuthenticated, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
