import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/sonner";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Signup from "@/pages/Signup";
import Dashboard from "@/pages/Dashboard";

function Protected({ children }) {
    const { user } = useAuth();
    if (user === null)
        return (
            <div className="min-h-screen flex items-center justify-center text-zinc-500 font-mono text-xs">
                <span className="animate-pulse">— loading session —</span>
            </div>
        );
    if (!user) return <Navigate to="/login" replace />;
    return children;
}

function AnonOnly({ children }) {
    const { user } = useAuth();
    if (user === null) return null;
    if (user) return <Navigate to="/dashboard" replace />;
    return children;
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route
                        path="/login"
                        element={
                            <AnonOnly>
                                <Login />
                            </AnonOnly>
                        }
                    />
                    <Route
                        path="/signup"
                        element={
                            <AnonOnly>
                                <Signup />
                            </AnonOnly>
                        }
                    />
                    <Route
                        path="/dashboard"
                        element={
                            <Protected>
                                <Dashboard />
                            </Protected>
                        }
                    />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
            <Toaster position="top-right" theme="dark" richColors />
        </AuthProvider>
    );
}
