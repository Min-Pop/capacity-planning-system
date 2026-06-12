import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { Layout } from './components/layout/Layout';
import Dashboard from './pages/Dashboard/Dashboard';
import { Login } from './pages/Login';
import { PersonalHome } from './pages/PersonalHome';
import { Projects } from './pages/Projects';
import { Import } from './pages/Import';
import { MachineTypes } from './pages/MachineTypes';
import { WeeklyReport } from './pages/WeeklyReport';
import { DeliveryPlan } from './pages/DeliveryPlan';
import { Manpower } from './pages/Manpower';
import { useAuthStore } from './stores/auth';

function ProtectedRoute({ children }) {
    const { isAuthenticated, hasHydrated, setHasHydrated } = useAuthStore();

    useEffect(() => {
        setHasHydrated(true);
    }, [setHasHydrated]);

    if (!hasHydrated) {
        return (
            <div className="min-h-screen grid-bg flex items-center justify-center">
                <div className="w-10 h-10 rounded-full border-2 border-[rgba(0,212,255,0.2)] border-t-[#00d4ff] animate-spin" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<PersonalHome />} />
                <Route path="/login" element={<Login />} />

                <Route
                    path="/dashboard"
                    element={
                        <ProtectedRoute>
                            <Layout />
                        </ProtectedRoute>
                    }
                >
                    <Route index element={<Dashboard />} />
                    <Route path="projects" element={<Projects />} />
                    <Route path="import" element={<Import />} />
                    <Route path="machine-types" element={<MachineTypes />} />
                    <Route path="weekly-report" element={<WeeklyReport />} />
                    <Route path="delivery-plan" element={<DeliveryPlan />} />
                    <Route path="manpower" element={<Manpower />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
