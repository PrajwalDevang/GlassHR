import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, LogIn, LogOut, MapPin, Calendar as CalendarIcon } from 'lucide-react';
import { getTodayAttendance, punchIn, punchOut, getAttendance } from '../services/api';
import { toast } from 'sonner';

const AttendancePage = () => {
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAttendanceData();
  }, []);

  const loadAttendanceData = async () => {
    try {
      const [today, records] = await Promise.all([
        getTodayAttendance(),
        getAttendance()
      ]);
      setTodayAttendance(today);
      setAttendanceRecords(records);
    } catch (error) {
      toast.error('Failed to load attendance data');
    }
  };

  const handlePunchIn = async () => {
    setLoading(true);
    try {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          await punchIn(position.coords.latitude, position.coords.longitude);
          toast.success('Punched in successfully!');
          loadAttendanceData();
          setLoading(false);
        },
        async () => {
          await punchIn(0, 0);
          toast.success('Punched in successfully!');
          loadAttendanceData();
          setLoading(false);
        }
      );
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to punch in');
      setLoading(false);
    }
  };

  const handlePunchOut = async () => {
    setLoading(true);
    try {
      await punchOut();
      toast.success('Punched out successfully!');
      loadAttendanceData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to punch out');
    } finally {
      setLoading(false);
    }
  };

  const isPunchedIn = todayAttendance?.punched_in && !todayAttendance?.punched_out;
  const isPunchedOut = todayAttendance?.punched_out;

  return (
    <div className="space-y-6 pb-20 lg:pb-6" data-testid="attendance-page">
      <div>
        <h1 className="text-4xl font-bold text-[#1F2937] mb-2">Attendance</h1>
        <p className="text-slate-600">Track your time and attendance</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-8"
        >
          <div className="text-center mb-8">
            <div className="w-48 h-48 mx-auto mb-6 rounded-full bg-gradient-to-br from-[#3B5BDB] to-[#7950F2] flex items-center justify-center relative">
              <div className="w-40 h-40 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Clock className="w-20 h-20 text-white" strokeWidth={1.5} />
              </div>
              {isPunchedIn && (
                <motion.div
                  animate={{ scale: [1, 1.1, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute -top-2 -right-2 w-16 h-16 rounded-full bg-[#12B886] flex items-center justify-center text-white font-bold text-sm"
                >
                  ACTIVE
                </motion.div>
              )}
            </div>

            {todayAttendance?.attendance && (
              <div className="mb-6 space-y-2">
                <p className="text-sm text-slate-500 uppercase tracking-wider">Today's Hours</p>
                <p className="text-5xl font-bold text-[#1F2937]">
                  {todayAttendance.attendance.hours_worked.toFixed(1)}
                  <span className="text-2xl text-slate-500 ml-2">hrs</span>
                </p>
              </div>
            )}

            <div className="flex items-center justify-center gap-4">
              {!isPunchedIn && !isPunchedOut && (
                <button
                  onClick={handlePunchIn}
                  disabled={loading}
                  className="px-8 py-4 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all flex items-center gap-3 disabled:opacity-50"
                  data-testid="punch-in-button"
                >
                  <LogIn className="w-6 h-6" />
                  Punch In
                </button>
              )}
              {isPunchedIn && (
                <button
                  onClick={handlePunchOut}
                  disabled={loading}
                  className="px-8 py-4 rounded-full bg-gradient-to-r from-[#EF4444] to-[#DC2626] text-white font-semibold shadow-lg shadow-red-500/30 hover:shadow-red-500/40 transition-all flex items-center gap-3 disabled:opacity-50"
                  data-testid="punch-out-button"
                >
                  <LogOut className="w-6 h-6" />
                  Punch Out
                </button>
              )}
              {isPunchedOut && (
                <div className="px-8 py-4 rounded-full bg-[#12B886] text-white font-semibold flex items-center gap-3">
                  <Clock className="w-6 h-6" />
                  Day Complete
                </div>
              )}
            </div>
          </div>

          {todayAttendance?.attendance && (
            <div className="grid grid-cols-2 gap-4 pt-6 border-t border-white/40">
              <div className="p-4 rounded-xl bg-white/50 border border-white/40">
                <div className="flex items-center gap-3 mb-2">
                  <LogIn className="w-5 h-5 text-[#12B886]" />
                  <span className="text-sm text-slate-500 uppercase tracking-wider">Punch In</span>
                </div>
                <p className="text-2xl font-bold text-[#1F2937]">
                  {todayAttendance.attendance.punch_in
                    ? new Date(todayAttendance.attendance.punch_in).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    : '--:--'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-white/50 border border-white/40">
                <div className="flex items-center gap-3 mb-2">
                  <LogOut className="w-5 h-5 text-[#EF4444]" />
                  <span className="text-sm text-slate-500 uppercase tracking-wider">Punch Out</span>
                </div>
                <p className="text-2xl font-bold text-[#1F2937]">
                  {todayAttendance.attendance.punch_out
                    ? new Date(todayAttendance.attendance.punch_out).toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    : '--:--'}
                </p>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6"
          data-testid="attendance-history"
        >
          <h2 className="text-xl font-bold text-[#1F2937] mb-4">Recent Attendance</h2>
          <div className="space-y-3 max-h-[500px] overflow-y-auto hide-scrollbar">
            {attendanceRecords.slice(0, 10).map((record, index) => (
              <div
                key={record.id}
                className="p-3 rounded-xl bg-white/50 border border-white/40 hover:bg-white/70 transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-slate-500" />
                    <span className="font-semibold text-[#1F2937] text-sm">{record.date}</span>
                  </div>
                  <span className="text-xs px-2 py-1 rounded-full bg-[#12B886] text-white">
                    {record.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-600">
                  <span>{record.hours_worked.toFixed(1)} hrs</span>
                  {record.latitude && record.longitude && (
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>GPS</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default AttendancePage;