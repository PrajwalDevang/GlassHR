import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Clock,
  Calendar,
  DollarSign,
  LogOut,
  Building2
} from 'lucide-react';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', testId: 'sidebar-dashboard' },
    { icon: Users, label: 'Employees', path: '/employees', testId: 'sidebar-employees', roles: ['admin', 'hr'] },
    { icon: Clock, label: 'Attendance', path: '/attendance', testId: 'sidebar-attendance' },
    { icon: Calendar, label: 'Leave', path: '/leave', testId: 'sidebar-leave' },
    { icon: DollarSign, label: 'Payroll', path: '/payroll', testId: 'sidebar-payroll', roles: ['admin', 'hr'] }
  ];

  const filteredMenu = menuItems.filter(item => 
    !item.roles || item.roles.includes(user?.role)
  );

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="fixed left-4 top-4 bottom-4 w-64 rounded-3xl bg-white/70 backdrop-blur-2xl border border-white/50 shadow-xl z-50 hidden lg:flex flex-col justify-between p-6">
      <div>
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#3B5BDB] to-[#7950F2] flex items-center justify-center">
            <Building2 className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#1F2937]">GlassHR</h2>
            <p className="text-xs text-slate-500">{user?.role}</p>
          </div>
        </div>

        <nav className="space-y-2">
          {filteredMenu.map((item, index) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <motion.button
                key={item.path}
                data-testid={item.testId}
                onClick={() => navigate(item.path)}
                whileHover={{ x: 4 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white shadow-lg shadow-indigo-500/20'
                    : 'text-slate-600 hover:bg-slate-100/50'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} />
                <span className="font-medium">{item.label}</span>
              </motion.button>
            );
          })}
        </nav>
      </div>

      <div>
        <div className="mb-4 p-4 rounded-xl bg-white/50 border border-white/40">
          <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Account</p>
          <p className="font-semibold text-[#1F2937] truncate">{user?.name}</p>
          <p className="text-xs text-slate-500 truncate">{user?.email}</p>
        </div>
        <button
          data-testid="logout-button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-slate-600 hover:bg-red-50 hover:text-red-600 transition-all"
        >
          <LogOut className="w-5 h-5" strokeWidth={1.5} />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default Sidebar;