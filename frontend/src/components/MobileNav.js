import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { LayoutDashboard, Users, Clock, Calendar, DollarSign } from 'lucide-react';

const MobileNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard', testId: 'mobile-nav-dashboard' },
    { icon: Users, label: 'Employees', path: '/employees', testId: 'mobile-nav-employees', roles: ['admin', 'hr'] },
    { icon: Clock, label: 'Attendance', path: '/attendance', testId: 'mobile-nav-attendance' },
    { icon: Calendar, label: 'Leave', path: '/leave', testId: 'mobile-nav-leave' },
    { icon: DollarSign, label: 'Payroll', path: '/payroll', testId: 'mobile-nav-payroll', roles: ['admin', 'hr'] }
  ];

  const filteredMenu = menuItems.filter(item => 
    !item.roles || item.roles.includes(user?.role)
  );

  return (
    <div className="lg:hidden fixed bottom-4 left-4 right-4 z-50">
      <div className="rounded-3xl bg-white/70 backdrop-blur-2xl border border-white/50 shadow-xl p-2">
        <div className="flex items-center justify-around">
          {filteredMenu.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                data-testid={item.testId}
                onClick={() => navigate(item.path)}
                className={`flex flex-col items-center gap-1 px-4 py-2 rounded-xl transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white'
                    : 'text-slate-600'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={1.5} />
                <span className="text-xs font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MobileNav;