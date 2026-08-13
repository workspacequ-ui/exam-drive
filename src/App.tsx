import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './components/auth/LoginPage';
import { AdminLayout } from './components/admin/AdminLayout';
import { GuruLayout } from './components/guru/GuruLayout';
import { SiswaDashboard } from './components/siswa/SiswaDashboard';
import { DemoImpersonationBanner } from './components/common/DemoImpersonationBanner';

const MainAppRouter: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
        <div className="text-xs font-semibold text-slate-500">Memuat Portal Ujian CBT...</div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <DemoImpersonationBanner />
      <div className="flex-1 flex flex-col">
        {user.role === 'admin' && <AdminLayout />}
        {user.role === 'guru' && <GuruLayout />}
        {user.role === 'siswa' && <SiswaDashboard />}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <MainAppRouter />
    </AuthProvider>
  );
}
