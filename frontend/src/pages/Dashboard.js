import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Clock, Calendar, DollarSign, TrendingUp, AlertCircle } from 'lucide-react';
import { getDashboardStats, getLeaveRequests, getAttendance } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const StatCard = ({ icon: Icon, title, value, subtitle, gradient, testId }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -4 }}
    className="rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6 transition-all hover:shadow-md"
    data-testid={testId}
  >
    <div className="flex items-start justify-between mb-4">
      <div className={`w-12 h-12 rounded-xl ${gradient} flex items-center justify-center`}>
        <Icon className="w-6 h-6 text-white" strokeWidth={1.5} />
      </div>
      <TrendingUp className="w-5 h-5 text-[#12B886]" strokeWidth={1.5} />
    </div>
    <h3 className="text-2xl font-bold text-[#1F2937] mb-1">{value}</h3>
    <p className="text-sm font-medium text-slate-600">{title}</p>
    {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
  </motion.div>
);

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentLeaves, setRecentLeaves] = useState([]);
  const [attendanceData, setAttendanceData] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const statsData = await getDashboardStats();
      setStats(statsData);

      if (user?.role === 'admin' || user?.role === 'hr') {
        const leaves = await getLeaveRequests();
        setRecentLeaves(leaves.slice(0, 5));
      }

      const attendance = await getAttendance();
      const chartData = attendance.slice(0, 7).reverse().map(att => ({
        date: new Date(att.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        hours: att.hours_worked || 0
      }));
      setAttendanceData(chartData);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-4xl md:text-5xl font-bold text-[#1F2937] mb-2">
          Welcome back, {user?.name}! 👋
        </h1>
        <p className="text-lg text-slate-600">Here's what's happening with your team today</p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={Users}
          title="Total Employees"
          value={stats?.total_employees || 0}
          subtitle="Active employees"
          gradient="bg-gradient-to-br from-[#3B5BDB] to-[#7950F2]"
          testId="stat-total-employees"
        />
        <StatCard
          icon={Clock}
          title="Present Today"
          value={stats?.present_today || 0}
          subtitle="Checked in"
          gradient="bg-gradient-to-br from-[#12B886] to-[#0CA678]"
          testId="stat-present-today"
        />
        <StatCard
          icon={Calendar}
          title="Pending Leaves"
          value={stats?.pending_leaves || 0}
          subtitle="Awaiting approval"
          gradient="bg-gradient-to-br from-[#F59E0B] to-[#D97706]"
          testId="stat-pending-leaves"
        />
        <StatCard
          icon={DollarSign}
          title="Monthly Payroll"
          value={`₹${(stats?.total_payroll || 0).toLocaleString()}`}
          subtitle="This month"
          gradient="bg-gradient-to-br from-[#8B5CF6] to-[#7C3AED]"
          testId="stat-monthly-payroll"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="lg:col-span-8 rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6"
          data-testid="attendance-chart"
        >
          <h2 className="text-xl font-bold text-[#1F2937] mb-6">Attendance Overview</h2>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={attendanceData}>
              <defs>
                <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B5BDB" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B5BDB" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="date" stroke="#6B7280" style={{ fontSize: '12px' }} />
              <YAxis stroke="#6B7280" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.9)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  borderRadius: '12px',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)'
                }}
              />
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#3B5BDB"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorHours)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-4 rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6"
          data-testid="recent-leaves"
        >
          <h2 className="text-xl font-bold text-[#1F2937] mb-6">Recent Leave Requests</h2>
          <div className="space-y-3">
            {recentLeaves.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No recent leave requests</p>
              </div>
            ) : (
              recentLeaves.map((leave) => (
                <div
                  key={leave.id}
                  className="p-3 rounded-xl bg-white/50 border border-white/40 hover:bg-white/70 transition-all"
                >
                  <div className="flex items-start justify-between mb-1">
                    <p className="font-semibold text-[#1F2937] text-sm">Employee #{leave.employee_id.slice(0, 8)}</p>
                    <span
                      className={`text-xs px-2 py-1 rounded-full ${
                        leave.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-700'
                          : leave.status === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {leave.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {leave.start_date} to {leave.end_date} ({leave.days} days)
                  </p>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      {(user?.role === 'admin' || user?.role === 'hr') && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-2xl bg-gradient-to-br from-[#3B5BDB] to-[#7950F2] p-6 text-white"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold mb-1">Quick Actions</h3>
              <p className="text-white/80 text-sm mb-4">
                Manage your team efficiently with these quick actions
              </p>
              <div className="flex flex-wrap gap-3">
                <button className="px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 transition-all text-sm font-medium">
                  Add Employee
                </button>
                <button className="px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 transition-all text-sm font-medium">
                  Run Payroll
                </button>
                <button className="px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 transition-all text-sm font-medium">
                  View Reports
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default Dashboard;