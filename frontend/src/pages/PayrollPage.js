import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, Download, Play, FileText } from 'lucide-react';
import { getPayrollRecords, getSalaryStructures, createSalaryStructure, runPayroll, downloadPayslip, getEmployees } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';

const PayrollPage = () => {
  const { user } = useAuth();
  const [payrollRecords, setPayrollRecords] = useState([]);
  const [salaryStructures, setSalaryStructures] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showAddStructure, setShowAddStructure] = useState(false);
  const [showRunPayroll, setShowRunPayroll] = useState(false);
  const [payrollMonth, setPayrollMonth] = useState({
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear()
  });
  const [newStructure, setNewStructure] = useState({
    employee_id: '',
    basic_salary: '',
    hra: '',
    allowances: '',
    deductions: ''
  });

  useEffect(() => {
    loadPayrollData();
  }, []);

  const loadPayrollData = async () => {
    try {
      const [records, structures] = await Promise.all([
        getPayrollRecords(),
        getSalaryStructures()
      ]);
      setPayrollRecords(records);
      setSalaryStructures(structures);

      if (user?.role === 'admin' || user?.role === 'hr') {
        const emps = await getEmployees();
        setEmployees(emps);
      }
    } catch (error) {
      toast.error('Failed to load payroll data');
    }
  };

  const handleAddStructure = async (e) => {
    e.preventDefault();
    try {
      await createSalaryStructure({
        employee_id: newStructure.employee_id,
        basic_salary: parseFloat(newStructure.basic_salary),
        hra: parseFloat(newStructure.hra),
        allowances: parseFloat(newStructure.allowances),
        deductions: parseFloat(newStructure.deductions)
      });
      toast.success('Salary structure added successfully!');
      setShowAddStructure(false);
      setNewStructure({ employee_id: '', basic_salary: '', hra: '', allowances: '', deductions: '' });
      loadPayrollData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add salary structure');
    }
  };

  const handleRunPayroll = async (e) => {
    e.preventDefault();
    try {
      const result = await runPayroll(payrollMonth.month, payrollMonth.year);
      toast.success(`Payroll processed for ${result.records} employees`);
      setShowRunPayroll(false);
      loadPayrollData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to run payroll');
    }
  };

  const handleDownloadPayslip = async (recordId) => {
    try {
      const blob = await downloadPayslip(recordId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payslip_${recordId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Payslip downloaded!');
    } catch (error) {
      toast.error('Failed to download payslip');
    }
  };

  const getEmployeeName = (empId) => {
    const emp = employees.find(e => e.id === empId);
    return emp?.name || 'Unknown';
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-6" data-testid="payroll-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-[#1F2937] mb-2">Payroll Management</h1>
          <p className="text-slate-600">Manage salaries and payroll processing</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'hr') && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowRunPayroll(true)}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-[#12B886] to-[#0CA678] text-white font-semibold shadow-lg shadow-green-500/30 hover:shadow-green-500/40 transition-all flex items-center gap-2"
              data-testid="run-payroll-button"
            >
              <Play className="w-5 h-5" />
              Run Payroll
            </button>
            <button
              onClick={() => setShowAddStructure(true)}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all flex items-center gap-2"
              data-testid="add-salary-structure-button"
            >
              <DollarSign className="w-5 h-5" />
              Add Structure
            </button>
          </div>
        )}
      </div>

      {(user?.role === 'admin' || user?.role === 'hr') && salaryStructures.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6"
          data-testid="salary-structures-section"
        >
          <h2 className="text-2xl font-bold text-[#1F2937] mb-6">Salary Structures</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {salaryStructures.map((structure, index) => (
              <div
                key={structure.id}
                className="p-4 rounded-xl bg-white/50 border border-white/40"
                data-testid={`salary-structure-${index}`}
              >
                <h3 className="font-bold text-[#1F2937] mb-3">{getEmployeeName(structure.employee_id)}</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Basic Salary</span>
                    <span className="font-semibold text-[#1F2937]">₹{structure.basic_salary.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">HRA</span>
                    <span className="font-semibold text-[#1F2937]">₹{structure.hra.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Allowances</span>
                    <span className="font-semibold text-[#1F2937]">₹{structure.allowances.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Deductions</span>
                    <span className="font-semibold text-red-600">-₹{structure.deductions.toLocaleString()}</span>
                  </div>
                  <div className="pt-2 border-t border-white/40 flex justify-between">
                    <span className="font-bold text-[#1F2937]">Net Salary</span>
                    <span className="font-bold text-[#12B886]">₹{structure.net_salary.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6"
        data-testid="payroll-records-section"
      >
        <h2 className="text-2xl font-bold text-[#1F2937] mb-6">Payroll Records</h2>
        <div className="space-y-3">
          {payrollRecords.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>No payroll records found</p>
            </div>
          ) : (
            payrollRecords.map((record, index) => (
              <div
                key={record.id}
                className="p-4 rounded-xl bg-white/50 border border-white/40 hover:bg-white/70 transition-all"
                data-testid={`payroll-record-${index}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-bold text-[#1F2937]">{getEmployeeName(record.employee_id)}</h3>
                      <span className="text-xs px-3 py-1 rounded-full bg-[#3B5BDB] text-white font-medium">
                        {record.month}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <p className="text-slate-500 text-xs">Gross Salary</p>
                        <p className="font-semibold text-[#1F2937]">₹{record.gross_salary.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-xs">Net Salary</p>
                        <p className="font-semibold text-[#12B886]">₹{record.net_salary.toLocaleString()}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-xs">Days Present</p>
                        <p className="font-semibold text-[#1F2937]">{record.days_present}</p>
                      </div>
                      <div>
                        <p className="text-slate-500 text-xs">Days Absent</p>
                        <p className="font-semibold text-[#EF4444]">{record.days_absent}</p>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownloadPayslip(record.id)}
                    className="ml-4 p-3 rounded-xl bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white hover:opacity-90 transition-all"
                    data-testid={`download-payslip-${index}`}
                  >
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>

      <Dialog open={showAddStructure} onOpenChange={setShowAddStructure}>
        <DialogContent className="bg-white/90 backdrop-blur-xl border-white/50">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-[#1F2937]">Add Salary Structure</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddStructure} className="space-y-4" data-testid="add-salary-structure-form">
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-2">Employee</label>
              <select
                value={newStructure.employee_id}
                onChange={(e) => setNewStructure({ ...newStructure, employee_id: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                required
                data-testid="employee-select"
              >
                <option value="">Select Employee</option>
                {employees.map(emp => (
                  <option key={emp.id} value={emp.id}>{emp.name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Basic Salary (₹)</label>
                <input
                  type="number"
                  value={newStructure.basic_salary}
                  onChange={(e) => setNewStructure({ ...newStructure, basic_salary: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="basic-salary-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">HRA (₹)</label>
                <input
                  type="number"
                  value={newStructure.hra}
                  onChange={(e) => setNewStructure({ ...newStructure, hra: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="hra-input"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Allowances (₹)</label>
                <input
                  type="number"
                  value={newStructure.allowances}
                  onChange={(e) => setNewStructure({ ...newStructure, allowances: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="allowances-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Deductions (₹)</label>
                <input
                  type="number"
                  value={newStructure.deductions}
                  onChange={(e) => setNewStructure({ ...newStructure, deductions: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="deductions-input"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all"
              data-testid="submit-salary-structure-button"
            >
              Add Salary Structure
            </button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showRunPayroll} onOpenChange={setShowRunPayroll}>
        <DialogContent className="bg-white/90 backdrop-blur-xl border-white/50">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-[#1F2937]">Run Payroll</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleRunPayroll} className="space-y-4" data-testid="run-payroll-form">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Month</label>
                <select
                  value={payrollMonth.month}
                  onChange={(e) => setPayrollMonth({ ...payrollMonth, month: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  data-testid="payroll-month-select"
                >
                  {Array.from({ length: 12 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Year</label>
                <select
                  value={payrollMonth.year}
                  onChange={(e) => setPayrollMonth({ ...payrollMonth, year: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  data-testid="payroll-year-select"
                >
                  {Array.from({ length: 5 }, (_, i) => {
                    const year = new Date().getFullYear() - i;
                    return <option key={year} value={year}>{year}</option>;
                  })}
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#12B886] to-[#0CA678] text-white font-semibold shadow-lg shadow-green-500/30 hover:shadow-green-500/40 transition-all"
              data-testid="submit-run-payroll-button"
            >
              Process Payroll
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PayrollPage;