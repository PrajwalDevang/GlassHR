import requests
import sys
import json
from datetime import datetime, timedelta

class GlassHRAPITester:
    def __init__(self, base_url="https://prism-talent.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.employee_token = None
        self.hr_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.company_data = {}
        self.employee_data = {}
        self.department_data = {}
        self.designation_data = {}

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, timeout=30)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        success, response = self.run_test(
            "Root API Endpoint",
            "GET",
            "",
            200
        )
        return success

    def test_register_company(self):
        """Test company registration"""
        success, response = self.run_test(
            "Company Registration",
            "POST",
            "auth/register",
            200,
            data={
                "company_name": "TechCorp",
                "admin_name": "John Admin",
                "email": "john@techcorp.com",
                "password": "Admin@123"
            }
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            self.company_data = response['user']
            print(f"   Admin token obtained for company: {self.company_data.get('company_id')}")
            return True
        return False

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={
                "email": "john@techcorp.com",
                "password": "Admin@123"
            }
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            return True
        return False

    def test_create_departments(self):
        """Test creating departments"""
        departments = [
            {"name": "Engineering", "description": "Tech team"},
            {"name": "HR", "description": "Human Resources"}
        ]
        
        for dept_data in departments:
            success, response = self.run_test(
                f"Create Department: {dept_data['name']}",
                "POST",
                "departments",
                200,
                data=dept_data,
                token=self.admin_token
            )
            if success:
                self.department_data[dept_data['name']] = response
        
        return len(self.department_data) == 2

    def test_get_departments(self):
        """Test getting departments"""
        success, response = self.run_test(
            "Get Departments",
            "GET",
            "departments",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Found {len(response)} departments")
        return success

    def test_create_designations(self):
        """Test creating designations"""
        designations = [
            {"name": "Software Engineer", "description": "Developer"},
            {"name": "HR Manager", "description": "HR Lead"}
        ]
        
        for desig_data in designations:
            success, response = self.run_test(
                f"Create Designation: {desig_data['name']}",
                "POST",
                "designations",
                200,
                data=desig_data,
                token=self.admin_token
            )
            if success:
                self.designation_data[desig_data['name']] = response
        
        return len(self.designation_data) == 2

    def test_get_designations(self):
        """Test getting designations"""
        success, response = self.run_test(
            "Get Designations",
            "GET",
            "designations",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Found {len(response)} designations")
        return success

    def test_create_employees(self):
        """Test creating employees"""
        if not self.department_data or not self.designation_data:
            print("❌ Cannot create employees - missing departments or designations")
            return False

        employees = [
            {
                "name": "Alice Smith",
                "email": "alice@techcorp.com",
                "department_id": self.department_data["Engineering"]["id"],
                "designation_id": self.designation_data["Software Engineer"]["id"],
                "phone": "1234567890",
                "date_of_joining": "2025-01-01",
                "role": "employee"
            },
            {
                "name": "Bob Johnson",
                "email": "bob@techcorp.com",
                "department_id": self.department_data["HR"]["id"],
                "designation_id": self.designation_data["HR Manager"]["id"],
                "phone": "9876543210",
                "date_of_joining": "2025-01-05",
                "role": "hr"
            }
        ]
        
        for emp_data in employees:
            success, response = self.run_test(
                f"Create Employee: {emp_data['name']}",
                "POST",
                "employees",
                200,
                data=emp_data,
                token=self.admin_token
            )
            if success:
                self.employee_data[emp_data['name']] = response
        
        return len(self.employee_data) == 2

    def test_get_employees(self):
        """Test getting employees"""
        success, response = self.run_test(
            "Get Employees",
            "GET",
            "employees",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Found {len(response)} employees")
        return success

    def test_employee_login(self):
        """Test employee login"""
        success, response = self.run_test(
            "Employee Login (Alice)",
            "POST",
            "auth/login",
            200,
            data={
                "email": "alice@techcorp.com",
                "password": "Welcome@123"
            }
        )
        if success and 'access_token' in response:
            self.employee_token = response['access_token']
            return True
        return False

    def test_hr_login(self):
        """Test HR login"""
        success, response = self.run_test(
            "HR Login (Bob)",
            "POST",
            "auth/login",
            200,
            data={
                "email": "bob@techcorp.com",
                "password": "Welcome@123"
            }
        )
        if success and 'access_token' in response:
            self.hr_token = response['access_token']
            return True
        return False

    def test_attendance_punch_in(self):
        """Test attendance punch in"""
        success, response = self.run_test(
            "Attendance Punch In",
            "POST",
            "attendance/punch-in",
            200,
            data={
                "latitude": 12.9716,
                "longitude": 77.5946
            },
            token=self.employee_token
        )
        return success

    def test_attendance_punch_out(self):
        """Test attendance punch out"""
        # Wait a moment before punch out
        import time
        time.sleep(2)
        
        success, response = self.run_test(
            "Attendance Punch Out",
            "POST",
            "attendance/punch-out",
            200,
            token=self.employee_token
        )
        if success:
            hours_worked = response.get('hours_worked', 0)
            print(f"   Hours worked: {hours_worked}")
        return success

    def test_get_attendance(self):
        """Test getting attendance records"""
        success, response = self.run_test(
            "Get Attendance Records",
            "GET",
            "attendance",
            200,
            token=self.employee_token
        )
        if success:
            print(f"   Found {len(response)} attendance records")
        return success

    def test_get_today_attendance(self):
        """Test getting today's attendance"""
        success, response = self.run_test(
            "Get Today's Attendance",
            "GET",
            "attendance/today",
            200,
            token=self.employee_token
        )
        if success:
            print(f"   Punched in: {response.get('punched_in')}, Punched out: {response.get('punched_out')}")
        return success

    def test_get_leave_types(self):
        """Test getting leave types"""
        success, response = self.run_test(
            "Get Leave Types",
            "GET",
            "leave-types",
            200,
            token=self.employee_token
        )
        if success:
            print(f"   Found {len(response)} leave types")
            self.leave_types = response
        return success

    def test_get_leave_balances(self):
        """Test getting leave balances"""
        success, response = self.run_test(
            "Get Leave Balances",
            "GET",
            "leave-balances",
            200,
            token=self.employee_token
        )
        if success:
            print(f"   Found {len(response)} leave balances")
        return success

    def test_create_leave_request(self):
        """Test creating leave request"""
        if not hasattr(self, 'leave_types') or not self.leave_types:
            print("❌ Cannot create leave request - no leave types found")
            return False

        casual_leave = next((lt for lt in self.leave_types if lt['name'] == 'Casual Leave'), None)
        if not casual_leave:
            print("❌ Cannot create leave request - Casual Leave type not found")
            return False

        success, response = self.run_test(
            "Create Leave Request",
            "POST",
            "leave-requests",
            200,
            data={
                "leave_type_id": casual_leave['id'],
                "start_date": "2025-02-01",
                "end_date": "2025-02-02",
                "reason": "Personal work"
            },
            token=self.employee_token
        )
        if success:
            self.leave_request_id = response.get('id')
        return success

    def test_get_leave_requests_employee(self):
        """Test getting leave requests as employee"""
        success, response = self.run_test(
            "Get Leave Requests (Employee)",
            "GET",
            "leave-requests",
            200,
            token=self.employee_token
        )
        if success:
            print(f"   Found {len(response)} leave requests")
        return success

    def test_get_leave_requests_admin(self):
        """Test getting leave requests as admin"""
        success, response = self.run_test(
            "Get Leave Requests (Admin)",
            "GET",
            "leave-requests",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Found {len(response)} leave requests")
        return success

    def test_approve_leave_request(self):
        """Test approving leave request"""
        if not hasattr(self, 'leave_request_id'):
            print("❌ Cannot approve leave request - no leave request ID")
            return False

        success, response = self.run_test(
            "Approve Leave Request",
            "PATCH",
            f"leave-requests/{self.leave_request_id}/approve",
            200,
            token=self.admin_token
        )
        return success

    def test_create_salary_structures(self):
        """Test creating salary structures"""
        if not self.employee_data:
            print("❌ Cannot create salary structures - no employees")
            return False

        structures = [
            {
                "employee_id": self.employee_data["Alice Smith"]["id"],
                "basic_salary": 50000,
                "hra": 15000,
                "allowances": 10000,
                "deductions": 5000
            },
            {
                "employee_id": self.employee_data["Bob Johnson"]["id"],
                "basic_salary": 60000,
                "hra": 18000,
                "allowances": 12000,
                "deductions": 6000
            }
        ]

        success_count = 0
        for i, struct_data in enumerate(structures):
            emp_name = ["Alice Smith", "Bob Johnson"][i]
            success, response = self.run_test(
                f"Create Salary Structure: {emp_name}",
                "POST",
                "salary-structures",
                200,
                data=struct_data,
                token=self.admin_token
            )
            if success:
                success_count += 1

        return success_count == 2

    def test_get_salary_structures(self):
        """Test getting salary structures"""
        success, response = self.run_test(
            "Get Salary Structures",
            "GET",
            "salary-structures",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Found {len(response)} salary structures")
        return success

    def test_run_payroll(self):
        """Test running payroll"""
        current_date = datetime.now()
        success, response = self.run_test(
            "Run Payroll",
            "POST",
            f"payroll/run?month={current_date.month}&year={current_date.year}",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Processed payroll for {response.get('records', 0)} employees")
        return success

    def test_get_payroll_records(self):
        """Test getting payroll records"""
        success, response = self.run_test(
            "Get Payroll Records",
            "GET",
            "payroll/records",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Found {len(response)} payroll records")
            if response:
                self.payroll_record_id = response[0].get('id')
        return success

    def test_generate_payslip(self):
        """Test generating payslip"""
        if not hasattr(self, 'payroll_record_id'):
            print("❌ Cannot generate payslip - no payroll record ID")
            return False

        success, response = self.run_test(
            "Generate Payslip",
            "GET",
            f"payroll/payslip/{self.payroll_record_id}",
            200,
            token=self.admin_token
        )
        return success

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.run_test(
            "Dashboard Statistics",
            "GET",
            "dashboard/stats",
            200,
            token=self.admin_token
        )
        if success:
            stats = response
            print(f"   Total employees: {stats.get('total_employees')}")
            print(f"   Present today: {stats.get('present_today')}")
            print(f"   Pending leaves: {stats.get('pending_leaves')}")
            print(f"   Total payroll: {stats.get('total_payroll')}")
        return success

    def test_ai_chat(self):
        """Test AI chatbot"""
        messages = [
            "What is my leave balance?",
            "How many days was I present this month?"
        ]

        success_count = 0
        for message in messages:
            success, response = self.run_test(
                f"AI Chat: '{message}'",
                "POST",
                "chat",
                200,
                data={"message": message},
                token=self.admin_token
            )
            if success:
                print(f"   AI Response: {response.get('response', '')[:100]}...")
                success_count += 1

        return success_count == len(messages)

    def test_chat_history(self):
        """Test getting chat history"""
        success, response = self.run_test(
            "Get Chat History",
            "GET",
            "chat/history",
            200,
            token=self.admin_token
        )
        if success:
            print(f"   Found {len(response)} chat messages")
        return success

def main():
    print("🚀 Starting GlassHR API Testing...")
    print("=" * 60)
    
    tester = GlassHRAPITester()
    
    # Test sequence
    test_sequence = [
        ("Root Endpoint", tester.test_root_endpoint),
        ("Company Registration", tester.test_register_company),
        ("Admin Login", tester.test_admin_login),
        ("Create Departments", tester.test_create_departments),
        ("Get Departments", tester.test_get_departments),
        ("Create Designations", tester.test_create_designations),
        ("Get Designations", tester.test_get_designations),
        ("Create Employees", tester.test_create_employees),
        ("Get Employees", tester.test_get_employees),
        ("Employee Login", tester.test_employee_login),
        ("HR Login", tester.test_hr_login),
        ("Attendance Punch In", tester.test_attendance_punch_in),
        ("Attendance Punch Out", tester.test_attendance_punch_out),
        ("Get Attendance", tester.test_get_attendance),
        ("Get Today's Attendance", tester.test_get_today_attendance),
        ("Get Leave Types", tester.test_get_leave_types),
        ("Get Leave Balances", tester.test_get_leave_balances),
        ("Create Leave Request", tester.test_create_leave_request),
        ("Get Leave Requests (Employee)", tester.test_get_leave_requests_employee),
        ("Get Leave Requests (Admin)", tester.test_get_leave_requests_admin),
        ("Approve Leave Request", tester.test_approve_leave_request),
        ("Create Salary Structures", tester.test_create_salary_structures),
        ("Get Salary Structures", tester.test_get_salary_structures),
        ("Run Payroll", tester.test_run_payroll),
        ("Get Payroll Records", tester.test_get_payroll_records),
        ("Generate Payslip", tester.test_generate_payslip),
        ("Dashboard Statistics", tester.test_dashboard_stats),
        ("AI Chat", tester.test_ai_chat),
        ("Chat History", tester.test_chat_history),
    ]
    
    failed_tests = []
    
    for test_name, test_func in test_sequence:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print final results
    print("\n" + "=" * 60)
    print("📊 FINAL TEST RESULTS")
    print("=" * 60)
    print(f"Total Tests: {tester.tests_run}")
    print(f"Passed: {tester.tests_passed}")
    print(f"Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed Tests ({len(failed_tests)}):")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print("\n🎉 All tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())