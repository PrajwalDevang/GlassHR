import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { UserPlus, Search, Mail, Phone, Calendar } from 'lucide-react';
import { getEmployees, createEmployee, getDepartments, getDesignations, createDepartment, createDesignation } from '../services/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';

const EmployeesPage = () => {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [designations, setDesignations] = useState([]);
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newEmployee, setNewEmployee] = useState({
    name: '',
    email: '',
    department_id: '',
    designation_id: '',
    phone: '',
    date_of_joining: '',
    role: 'employee'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [emps, depts, desigs] = await Promise.all([
        getEmployees(),
        getDepartments(),
        getDesignations()
      ]);
      setEmployees(emps);
      setDepartments(depts);
      setDesignations(desigs);
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const handleAddEmployee = async (e) => {
    e.preventDefault();
    try {
      await createEmployee(newEmployee);
      toast.success('Employee added successfully!');
      setShowAddEmployee(false);
      setNewEmployee({
        name: '',
        email: '',
        department_id: '',
        designation_id: '',
        phone: '',
        date_of_joining: '',
        role: 'employee'
      });
      loadData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add employee');
    }
  };

  const filteredEmployees = employees.filter(emp =>
    emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 pb-20 lg:pb-6" data-testid="employees-page">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-[#1F2937] mb-2">Employees</h1>
          <p className="text-slate-600">Manage your team members</p>
        </div>
        <button
          onClick={() => setShowAddEmployee(true)}
          className="px-6 py-3 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all flex items-center gap-2"
          data-testid="add-employee-button"
        >
          <UserPlus className="w-5 h-5" />
          Add Employee
        </button>
      </div>

      <div className="rounded-2xl bg-white/60 backdrop-blur-xl border border-white/40 shadow-sm p-6">
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search employees..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20 focus:bg-white/80 transition-all"
              data-testid="employee-search-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEmployees.map((employee, index) => (
            <motion.div
              key={employee.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 rounded-xl bg-white/50 border border-white/40 hover:bg-white/70 hover:shadow-md transition-all"
              data-testid={`employee-card-${index}`}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#3B5BDB] to-[#7950F2] flex items-center justify-center text-white font-bold text-lg">
                  {employee.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-[#1F2937]">{employee.name}</h3>
                  <p className="text-xs text-slate-500 capitalize">{employee.status}</p>
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 text-slate-600">
                  <Mail className="w-4 h-4" />
                  <span className="text-xs truncate">{employee.email}</span>
                </div>
                {employee.phone && (
                  <div className="flex items-center gap-2 text-slate-600">
                    <Phone className="w-4 h-4" />
                    <span className="text-xs">{employee.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-slate-600">
                  <Calendar className="w-4 h-4" />
                  <span className="text-xs">Joined: {employee.date_of_joining}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {filteredEmployees.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <UserPlus className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p>No employees found</p>
          </div>
        )}
      </div>

      <Dialog open={showAddEmployee} onOpenChange={setShowAddEmployee}>
        <DialogContent className="bg-white/90 backdrop-blur-xl border-white/50">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-[#1F2937]">Add New Employee</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAddEmployee} className="space-y-4" data-testid="add-employee-form">
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-2">Full Name</label>
              <input
                type="text"
                value={newEmployee.name}
                onChange={(e) => setNewEmployee({ ...newEmployee, name: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                required
                data-testid="employee-name-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-2">Email</label>
              <input
                type="email"
                value={newEmployee.email}
                onChange={(e) => setNewEmployee({ ...newEmployee, email: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                required
                data-testid="employee-email-input"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Department</label>
                <select
                  value={newEmployee.department_id}
                  onChange={(e) => setNewEmployee({ ...newEmployee, department_id: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="employee-department-select"
                >
                  <option value="">Select</option>
                  {departments.map(dept => (
                    <option key={dept.id} value={dept.id}>{dept.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Designation</label>
                <select
                  value={newEmployee.designation_id}
                  onChange={(e) => setNewEmployee({ ...newEmployee, designation_id: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="employee-designation-select"
                >
                  <option value="">Select</option>
                  {designations.map(desig => (
                    <option key={desig.id} value={desig.id}>{desig.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Phone</label>
                <input
                  type="tel"
                  value={newEmployee.phone}
                  onChange={(e) => setNewEmployee({ ...newEmployee, phone: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  data-testid="employee-phone-input"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">Joining Date</label>
                <input
                  type="date"
                  value={newEmployee.date_of_joining}
                  onChange={(e) => setNewEmployee({ ...newEmployee, date_of_joining: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                  required
                  data-testid="employee-joining-date-input"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1F2937] mb-2">Role</label>
              <select
                value={newEmployee.role}
                onChange={(e) => setNewEmployee({ ...newEmployee, role: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-white/50 border border-white/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#3B5BDB]/20"
                data-testid="employee-role-select"
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="hr">HR</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-full bg-gradient-to-r from-[#3B5BDB] to-[#7950F2] text-white font-semibold shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/40 transition-all"
              data-testid="submit-employee-button"
            >
              Add Employee
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EmployeesPage;