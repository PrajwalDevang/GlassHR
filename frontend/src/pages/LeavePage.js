import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Plus, Check, X } from 'lucide-react';
import { getLeaveTypes, getLeaveRequests, getLeaveBalances, createLeaveRequest, approveLeaveRequest, rejectLeaveRequest } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';

const LeavePage = () => {
  const { user } = useAuth();
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [leaveBalances, setLeaveBalances] = useState([]);
  const [showApplyLeave, setShowApplyLeave] = useState(false);
  const [newLeaveRequest, setNewLeaveRequest] = useState({
    leave_type_id: '',
    start_date: '',
    end_date: '',
    reason: ''
  });

  useEffect(() => {
    loadLeaveData();
  }, []);

  const loadLeaveData = async () => {
    try {
      const [types, requests, balances] = await Promise.all([
        getLeaveTypes(),
        getLeaveRequests(),
        getLeaveBalances()
      ]);
      setLeaveTypes(types);
      setLeaveRequests(requests);
      setLeaveBalances(balances);
    } catch (error) {
      toast.error('Failed to load leave data');
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    try {
      await createLeaveRequest(newLeaveRequest);
      toast.success('Leave request submitted!');
      setShowApplyLeave(false);
      setNewLeaveRequest({ leave_type_id: '', start_date: '', end_date: '', reason: '' });
      loadLeaveData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit leave request');
    }
  };

  const handleApprove = async (requestId) => {
    try {
      await approveLeaveRequest(requestId);
      toast.success('Leave request approved');
      loadLeaveData();
    } catch (error) {
      toast.error('Failed to approve leave');
    }
  };

  const handleReject = async (requestId) => {
    try {
      await rejectLeaveRequest(requestId);
      toast.success('Leave request rejected');
      loadLeaveData();
    } catch (error) {
      toast.error('Failed to reject leave');
    }
  };

  const getLeaveTypeName = (typeId) => {
    const type = leaveTypes.find(t => t.id === typeId);
    return type?.name || 'Unknown';
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-6" data-testid="leave-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-[#1F2937] mb-2">Leave Management</h1>
          <p className="text-slate-600">Manage your leave requests and balances</p>
        </div>
        {user?.role === 'employee' && (
          <button
            onClick={() => setShowApplyLeave(true)}
            className="px-6 py-3 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all flex items-center gap-2"
            data-testid="apply-leave-button"
          >
            <Plus className="w-5 h-5" />
            Apply Leave
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {leaveBalances.map((balance, index) => {
          const leaveType = leaveTypes.find(t => t.id === balance.leave_type_id);
          return (
            <motion.div
              key={balance.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6"
              data-testid={`leave-balance-${index}`}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#3B5BDB] to-[#7950F2] flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-[#1F2937]">{leaveType?.name}</h3>
                  <p className="text-xs text-slate-500">{leaveType?.days_allowed} days/year</p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Used</span>
                  <span className="font-semibold text-[#1F2937]">{balance.used_days} days</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-600">Remaining</span>
                  <span className="font-semibold text-[#12B886]">{balance.remaining_days} days</span>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden mt-3">
                  <div
                    className="h-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] transition-all"
                    style={{ width: `${(balance.used_days / balance.total_days) * 100}%` }}
                  ></div>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6"
        data-testid="leave-requests-section"
      >
        <h2 className="text-2xl font-bold text-[#1F2937] mb-6">Leave Requests</h2>
        <div className="space-y-3">
          {leaveRequests.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No leave requests found</p>
            </div>
          ) : (
            leaveRequests.map((request, index) => (
              <div
                key={request.id}
                className="p-4 rounded-xl bg-white/50 border border-white/40 hover:bg-white/70 transition-all"
                data-testid={`leave-request-${index}`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-[#1F2937]">{getLeaveTypeName(request.leave_type_id)}</h3>
                      <span
                        className={`text-xs px-3 py-1 rounded-full font-medium ${
                          request.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-700'
                            : request.status === 'approved'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {request.status}
                      </span>
                    </div>
                    <div className="text-sm text-slate-600 mb-2">
                      <span className="font-medium">{request.start_date}</span> to{' '}
                      <span className="font-medium">{request.end_date}</span>
                      <span className="text-slate-500 ml-2">({request.days} days)</span>
                    </div>
                    <p className="text-sm text-slate-500">{request.reason}</p>
                  </div>
                  {(user?.role === 'admin' || user?.role === 'hr') && request.status === 'pending' && (
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => handleApprove(request.id)}
                        className="p-2 rounded-lg bg-[#12B886] text-white hover:bg-[#0CA678] transition-all"
                        data-testid={`approve-leave-${index}`}
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleReject(request.id)}
                        className="p-2 rounded-lg bg-[#EF4444] text-white hover:bg-[#DC2626] transition-all"
                        data-testid={`reject-leave-${index}`}
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>

      <Dialog open={showApplyLeave} onOpenChange={setShowApplyLeave}>
        <DialogContent className="bg-white/90 backdrop-blur-xl border-white/50">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-[#1F2937]">Apply for Leave</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleApplyLeave} className="space-y-4" data-testid="apply-leave-form">
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-2">Leave Type</label>
              <select
                value={newLeaveRequest.leave_type_id}
                onChange={(e) => setNewLeaveRequest({ ...newLeaveRequest, leave_type_id: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                required
                data-testid="leave-type-select"
              >
                <option value="">Select Leave Type</option>
                {leaveTypes.map(type => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Start Date</label>
                <input
                  type="date"
                  value={newLeaveRequest.start_date}
                  onChange={(e) => setNewLeaveRequest({ ...newLeaveRequest, start_date: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="leave-start-date-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">End Date</label>
                <input
                  type="date"
                  value={newLeaveRequest.end_date}
                  onChange={(e) => setNewLeaveRequest({ ...newLeaveRequest, end_date: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="leave-end-date-input"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-2">Reason</label>
              <textarea
                value={newLeaveRequest.reason}
                onChange={(e) => setNewLeaveRequest({ ...newLeaveRequest, reason: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20 resize-none"
                rows={3}
                required
                data-testid="leave-reason-input"
                placeholder="Please provide a reason for your leave..."
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all"
              data-testid="submit-leave-button"
            >
              Submit Leave Request
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LeavePage;