import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { AdminDemoModal } from '../admin/AdminDemoModal';
import { Sparkles, ArrowLeft, RefreshCw, ShieldCheck, UserCheck } from 'lucide-react';
import { User } from '../../types';

export const DemoImpersonationBanner: React.FC = () => {
  const { user, login } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);

  const storedImpersonator = localStorage.getItem('cbt_admin_impersonator');
  if (!storedImpersonator || !user) {
    return null;
  }

  let adminUser: User | null = null;
  try {
    adminUser = JSON.parse(storedImpersonator);
  } catch {
    // ignore
  }

  const handleReturnToAdmin = () => {
    localStorage.removeItem('cbt_admin_impersonator');
    if (adminUser) {
      login(adminUser);
    } else {
      const defaultAdmin: User = {
        id: 'u-admin-1',
        nis_nip: '197001011995011001',
        nama: 'Drs. H. Mulyadi, M.Pd.',
        role: 'admin',
        email: 'mulyadi.admin@sekolah.sch.id',
        created_at: new Date().toISOString(),
      };
      login(defaultAdmin);
    }
  };

  return (
    <>
      <div className="sticky top-0 z-50 bg-linear-to-r from-amber-600 via-amber-700 to-indigo-900 text-white px-4 py-2 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs font-sans">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 border border-white/30 font-black text-[10px] uppercase tracking-wider shrink-0 text-amber-200">
            <Sparkles className="w-3 h-3 text-amber-300" />
            <span>Mode Demo Admin</span>
          </div>

          <div className="truncate text-white text-xs">
            Simulasi Akun: <strong className="font-extrabold text-amber-100">{user.nama}</strong> ({user.role.toUpperCase()}
            {user.role === 'guru' && user.mata_pelajaran ? ` • ${user.mata_pelajaran}` : ''}
            {user.role === 'siswa' && user.kelas ? ` • ${user.kelas}` : ''}
            ) — <span className="opacity-80">Admin Asli: {adminUser?.nama || 'Drs. H. Mulyadi, M.Pd.'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Ganti Akun Demo</span>
          </button>

          <button
            type="button"
            onClick={handleReturnToAdmin}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-amber-900 hover:bg-amber-50 font-black text-xs shadow-xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Admin Panel</span>
          </button>
        </div>
      </div>

      <AdminDemoModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};
