from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
import uuid
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from reportlab.lib.units import inch
from fastapi.responses import StreamingResponse
import io
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ============= Models =============

class UserRole(str):
    ADMIN = "admin"
    HR = "hr"
    MANAGER = "manager"
    EMPLOYEE = "employee"

# Auth Models
class RegisterRequest(BaseModel):
    company_name: str
    email: EmailStr
    password: str
    admin_name: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

# Company Models
class Company(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# User Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    email: EmailStr
    name: str
    role: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Department Models
class DepartmentCreate(BaseModel):
    name: str
    description: Optional[str] = None

class Department(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Designation Models
class DesignationCreate(BaseModel):
    name: str
    description: Optional[str] = None

class Designation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Employee Models
class EmployeeCreate(BaseModel):
    name: str
    email: EmailStr
    department_id: str
    designation_id: str
    phone: Optional[str] = None
    date_of_joining: str
    role: str = UserRole.EMPLOYEE

class Employee(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    user_id: str
    name: str
    email: EmailStr
    department_id: str
    designation_id: str
    phone: Optional[str] = None
    date_of_joining: str
    status: str = "active"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Attendance Models
class AttendancePunch(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class Attendance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    employee_id: str
    date: str
    punch_in: Optional[datetime] = None
    punch_out: Optional[datetime] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    hours_worked: float = 0.0
    status: str = "present"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Leave Models
class LeaveType(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    name: str
    days_allowed: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LeaveTypeCreate(BaseModel):
    name: str
    days_allowed: int

class LeaveRequestCreate(BaseModel):
    leave_type_id: str
    start_date: str
    end_date: str
    reason: str

class LeaveRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    employee_id: str
    leave_type_id: str
    start_date: str
    end_date: str
    reason: str
    days: int
    status: str = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LeaveBalance(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    employee_id: str
    leave_type_id: str
    total_days: int
    used_days: int = 0
    remaining_days: int

# Payroll Models
class SalaryStructureCreate(BaseModel):
    employee_id: str
    basic_salary: float
    hra: float
    allowances: float
    deductions: float

class SalaryStructure(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    employee_id: str
    basic_salary: float
    hra: float
    allowances: float
    deductions: float
    gross_salary: float
    net_salary: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PayrollRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    employee_id: str
    month: str
    year: int
    basic_salary: float
    hra: float
    allowances: float
    deductions: float
    gross_salary: float
    net_salary: float
    days_present: int
    days_absent: int
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# AI Chat Models
class ChatMessage(BaseModel):
    message: str

class ChatResponse(BaseModel):
    response: str
    session_id: str

class ChatHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    company_id: str
    user_id: str
    session_id: str
    role: str
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ============= Helper Functions =============

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid authentication credentials")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

def calculate_days(start_date: str, end_date: str) -> int:
    from datetime import datetime
    start = datetime.strptime(start_date, "%Y-%m-%d")
    end = datetime.strptime(end_date, "%Y-%m-%d")
    return (end - start).days + 1

# ============= Routes =============

@api_router.get("/")
async def root():
    return {"message": "GlassHR API - Multi-tenant HR Platform"}

# ============= Auth Routes =============

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(request: RegisterRequest):
    # Check if company email already exists
    existing_user = await db.users.find_one({"email": request.email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create company
    company = Company(name=request.company_name)
    company_dict = company.model_dump()
    company_dict['created_at'] = company_dict['created_at'].isoformat()
    await db.companies.insert_one(company_dict)
    
    # Create admin user
    hashed_password = hash_password(request.password)
    user = User(
        company_id=company.id,
        email=request.email,
        name=request.admin_name,
        role=UserRole.ADMIN
    )
    user_dict = user.model_dump()
    user_dict['password'] = hashed_password
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    # Create default leave types
    leave_types = [
        {"id": str(uuid.uuid4()), "company_id": company.id, "name": "Casual Leave", "days_allowed": 12, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "company_id": company.id, "name": "Sick Leave", "days_allowed": 10, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": str(uuid.uuid4()), "company_id": company.id, "name": "Privilege Leave", "days_allowed": 15, "created_at": datetime.now(timezone.utc).isoformat()}
    ]
    await db.leave_types.insert_many(leave_types)
    
    # Create access token
    access_token = create_access_token(data={"sub": user.id, "company_id": company.id, "role": user.role})
    
    return TokenResponse(
        access_token=access_token,
        user={"id": user.id, "email": user.email, "name": user.name, "role": user.role, "company_id": company.id}
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(request: LoginRequest):
    user = await db.users.find_one({"email": request.email}, {"_id": 0})
    if not user or not verify_password(request.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token = create_access_token(data={"sub": user['id'], "company_id": user['company_id'], "role": user['role']})
    
    return TokenResponse(
        access_token=access_token,
        user={"id": user['id'], "email": user['email'], "name": user['name'], "role": user['role'], "company_id": user['company_id']}
    )

# ============= Department Routes =============

@api_router.post("/departments", response_model=Department)
async def create_department(request: DepartmentCreate, current_user: dict = Depends(get_current_user)):
    department = Department(company_id=current_user['company_id'], **request.model_dump())
    dept_dict = department.model_dump()
    dept_dict['created_at'] = dept_dict['created_at'].isoformat()
    await db.departments.insert_one(dept_dict)
    return department

@api_router.get("/departments", response_model=List[Department])
async def get_departments(current_user: dict = Depends(get_current_user)):
    departments = await db.departments.find({"company_id": current_user['company_id']}, {"_id": 0}).to_list(1000)
    for dept in departments:
        if isinstance(dept['created_at'], str):
            dept['created_at'] = datetime.fromisoformat(dept['created_at'])
    return departments

# ============= Designation Routes =============

@api_router.post("/designations", response_model=Designation)
async def create_designation(request: DesignationCreate, current_user: dict = Depends(get_current_user)):
    designation = Designation(company_id=current_user['company_id'], **request.model_dump())
    desig_dict = designation.model_dump()
    desig_dict['created_at'] = desig_dict['created_at'].isoformat()
    await db.designations.insert_one(desig_dict)
    return designation

@api_router.get("/designations", response_model=List[Designation])
async def get_designations(current_user: dict = Depends(get_current_user)):
    designations = await db.designations.find({"company_id": current_user['company_id']}, {"_id": 0}).to_list(1000)
    for desig in designations:
        if isinstance(desig['created_at'], str):
            desig['created_at'] = datetime.fromisoformat(desig['created_at'])
    return designations

# ============= Employee Routes =============

@api_router.post("/employees", response_model=Employee)
async def create_employee(request: EmployeeCreate, current_user: dict = Depends(get_current_user)):
    # Check if email exists
    existing = await db.users.find_one({"email": request.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already exists")
    
    # Create user account
    default_password = hash_password("Welcome@123")
    user = User(
        company_id=current_user['company_id'],
        email=request.email,
        name=request.name,
        role=request.role
    )
    user_dict = user.model_dump()
    user_dict['password'] = default_password
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    # Create employee record
    employee = Employee(
        company_id=current_user['company_id'],
        user_id=user.id,
        **request.model_dump()
    )
    emp_dict = employee.model_dump()
    emp_dict['created_at'] = emp_dict['created_at'].isoformat()
    await db.employees.insert_one(emp_dict)
    
    # Create leave balances
    leave_types = await db.leave_types.find({"company_id": current_user['company_id']}, {"_id": 0}).to_list(1000)
    for leave_type in leave_types:
        balance = LeaveBalance(
            company_id=current_user['company_id'],
            employee_id=employee.id,
            leave_type_id=leave_type['id'],
            total_days=leave_type['days_allowed'],
            remaining_days=leave_type['days_allowed']
        )
        await db.leave_balances.insert_one(balance.model_dump())
    
    return employee

@api_router.get("/employees", response_model=List[Employee])
async def get_employees(current_user: dict = Depends(get_current_user)):
    employees = await db.employees.find({"company_id": current_user['company_id']}, {"_id": 0}).to_list(1000)
    for emp in employees:
        if isinstance(emp['created_at'], str):
            emp['created_at'] = datetime.fromisoformat(emp['created_at'])
    return employees

@api_router.get("/employees/{employee_id}", response_model=Employee)
async def get_employee(employee_id: str, current_user: dict = Depends(get_current_user)):
    employee = await db.employees.find_one({"id": employee_id, "company_id": current_user['company_id']}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    if isinstance(employee['created_at'], str):
        employee['created_at'] = datetime.fromisoformat(employee['created_at'])
    return employee

# ============= Attendance Routes =============

@api_router.post("/attendance/punch-in", response_model=Attendance)
async def punch_in(punch: AttendancePunch, current_user: dict = Depends(get_current_user)):
    # Get employee
    employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found")
    
    today = datetime.now(timezone.utc).date().isoformat()
    
    # Check if already punched in
    existing = await db.attendance.find_one({"employee_id": employee['id'], "date": today}, {"_id": 0})
    if existing and existing.get('punch_in'):
        raise HTTPException(status_code=400, detail="Already punched in today")
    
    attendance = Attendance(
        company_id=current_user['company_id'],
        employee_id=employee['id'],
        date=today,
        punch_in=datetime.now(timezone.utc),
        latitude=punch.latitude,
        longitude=punch.longitude
    )
    att_dict = attendance.model_dump()
    att_dict['created_at'] = att_dict['created_at'].isoformat()
    att_dict['punch_in'] = att_dict['punch_in'].isoformat()
    await db.attendance.insert_one(att_dict)
    
    return attendance

@api_router.post("/attendance/punch-out", response_model=Attendance)
async def punch_out(current_user: dict = Depends(get_current_user)):
    # Get employee
    employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found")
    
    today = datetime.now(timezone.utc).date().isoformat()
    
    # Find attendance record
    attendance = await db.attendance.find_one({"employee_id": employee['id'], "date": today}, {"_id": 0})
    if not attendance or not attendance.get('punch_in'):
        raise HTTPException(status_code=400, detail="No punch-in record found for today")
    
    if attendance.get('punch_out'):
        raise HTTPException(status_code=400, detail="Already punched out today")
    
    punch_out_time = datetime.now(timezone.utc)
    punch_in_time = datetime.fromisoformat(attendance['punch_in']) if isinstance(attendance['punch_in'], str) else attendance['punch_in']
    hours_worked = (punch_out_time - punch_in_time).total_seconds() / 3600
    
    await db.attendance.update_one(
        {"id": attendance['id']},
        {"$set": {"punch_out": punch_out_time.isoformat(), "hours_worked": round(hours_worked, 2)}}
    )
    
    attendance['punch_out'] = punch_out_time
    attendance['hours_worked'] = round(hours_worked, 2)
    if isinstance(attendance['created_at'], str):
        attendance['created_at'] = datetime.fromisoformat(attendance['created_at'])
    if isinstance(attendance['punch_in'], str):
        attendance['punch_in'] = datetime.fromisoformat(attendance['punch_in'])
    
    return Attendance(**attendance)

@api_router.get("/attendance", response_model=List[Attendance])
async def get_attendance(current_user: dict = Depends(get_current_user)):
    if current_user['role'] in [UserRole.ADMIN, UserRole.HR]:
        attendance_records = await db.attendance.find({"company_id": current_user['company_id']}, {"_id": 0}).sort("date", -1).to_list(1000)
    else:
        employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
        if not employee:
            return []
        attendance_records = await db.attendance.find({"employee_id": employee['id']}, {"_id": 0}).sort("date", -1).to_list(1000)
    
    for record in attendance_records:
        if isinstance(record['created_at'], str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
        if record.get('punch_in') and isinstance(record['punch_in'], str):
            record['punch_in'] = datetime.fromisoformat(record['punch_in'])
        if record.get('punch_out') and isinstance(record['punch_out'], str):
            record['punch_out'] = datetime.fromisoformat(record['punch_out'])
    
    return attendance_records

@api_router.get("/attendance/today")
async def get_today_attendance(current_user: dict = Depends(get_current_user)):
    employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
    if not employee:
        return {"punched_in": False, "attendance": None}
    
    today = datetime.now(timezone.utc).date().isoformat()
    attendance = await db.attendance.find_one({"employee_id": employee['id'], "date": today}, {"_id": 0})
    
    if not attendance:
        return {"punched_in": False, "attendance": None}
    
    if isinstance(attendance.get('created_at'), str):
        attendance['created_at'] = datetime.fromisoformat(attendance['created_at'])
    if attendance.get('punch_in') and isinstance(attendance['punch_in'], str):
        attendance['punch_in'] = datetime.fromisoformat(attendance['punch_in'])
    if attendance.get('punch_out') and isinstance(attendance['punch_out'], str):
        attendance['punch_out'] = datetime.fromisoformat(attendance['punch_out'])
    
    return {
        "punched_in": bool(attendance.get('punch_in')),
        "punched_out": bool(attendance.get('punch_out')),
        "attendance": attendance
    }

# ============= Leave Routes =============

@api_router.post("/leave-types", response_model=LeaveType)
async def create_leave_type(request: LeaveTypeCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in [UserRole.ADMIN, UserRole.HR]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    leave_type = LeaveType(company_id=current_user['company_id'], **request.model_dump())
    lt_dict = leave_type.model_dump()
    lt_dict['created_at'] = lt_dict['created_at'].isoformat()
    await db.leave_types.insert_one(lt_dict)
    return leave_type

@api_router.get("/leave-types", response_model=List[LeaveType])
async def get_leave_types(current_user: dict = Depends(get_current_user)):
    leave_types = await db.leave_types.find({"company_id": current_user['company_id']}, {"_id": 0}).to_list(1000)
    for lt in leave_types:
        if isinstance(lt['created_at'], str):
            lt['created_at'] = datetime.fromisoformat(lt['created_at'])
    return leave_types

@api_router.post("/leave-requests", response_model=LeaveRequest)
async def create_leave_request(request: LeaveRequestCreate, current_user: dict = Depends(get_current_user)):
    employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee record not found")
    
    days = calculate_days(request.start_date, request.end_date)
    
    # Check leave balance
    balance = await db.leave_balances.find_one({
        "employee_id": employee['id'],
        "leave_type_id": request.leave_type_id
    })
    
    if not balance or balance['remaining_days'] < days:
        raise HTTPException(status_code=400, detail="Insufficient leave balance")
    
    leave_request = LeaveRequest(
        company_id=current_user['company_id'],
        employee_id=employee['id'],
        days=days,
        **request.model_dump()
    )
    lr_dict = leave_request.model_dump()
    lr_dict['created_at'] = lr_dict['created_at'].isoformat()
    await db.leave_requests.insert_one(lr_dict)
    
    return leave_request

@api_router.get("/leave-requests", response_model=List[LeaveRequest])
async def get_leave_requests(current_user: dict = Depends(get_current_user)):
    if current_user['role'] in [UserRole.ADMIN, UserRole.HR]:
        requests = await db.leave_requests.find({"company_id": current_user['company_id']}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    else:
        employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
        if not employee:
            return []
        requests = await db.leave_requests.find({"employee_id": employee['id']}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for req in requests:
        if isinstance(req['created_at'], str):
            req['created_at'] = datetime.fromisoformat(req['created_at'])
    return requests

@api_router.patch("/leave-requests/{request_id}/approve")
async def approve_leave_request(request_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in [UserRole.ADMIN, UserRole.HR]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    leave_request = await db.leave_requests.find_one({"id": request_id}, {"_id": 0})
    if not leave_request:
        raise HTTPException(status_code=404, detail="Leave request not found")
    
    # Update leave balance
    await db.leave_balances.update_one(
        {"employee_id": leave_request['employee_id'], "leave_type_id": leave_request['leave_type_id']},
        {"$inc": {"used_days": leave_request['days'], "remaining_days": -leave_request['days']}}
    )
    
    await db.leave_requests.update_one({"id": request_id}, {"$set": {"status": "approved"}})
    
    return {"message": "Leave request approved"}

@api_router.patch("/leave-requests/{request_id}/reject")
async def reject_leave_request(request_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in [UserRole.ADMIN, UserRole.HR]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.leave_requests.update_one({"id": request_id}, {"$set": {"status": "rejected"}})
    
    return {"message": "Leave request rejected"}

@api_router.get("/leave-balances", response_model=List[LeaveBalance])
async def get_leave_balances(current_user: dict = Depends(get_current_user)):
    employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
    if not employee:
        return []
    
    balances = await db.leave_balances.find({"employee_id": employee['id']}, {"_id": 0}).to_list(1000)
    return balances

# ============= Payroll Routes =============

@api_router.post("/salary-structures", response_model=SalaryStructure)
async def create_salary_structure(request: SalaryStructureCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in [UserRole.ADMIN, UserRole.HR]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    gross = request.basic_salary + request.hra + request.allowances
    net = gross - request.deductions
    
    structure = SalaryStructure(
        company_id=current_user['company_id'],
        gross_salary=gross,
        net_salary=net,
        **request.model_dump()
    )
    ss_dict = structure.model_dump()
    ss_dict['created_at'] = ss_dict['created_at'].isoformat()
    
    # Upsert
    await db.salary_structures.update_one(
        {"employee_id": request.employee_id, "company_id": current_user['company_id']},
        {"$set": ss_dict},
        upsert=True
    )
    
    return structure

@api_router.get("/salary-structures")
async def get_salary_structures(current_user: dict = Depends(get_current_user)):
    structures = await db.salary_structures.find({"company_id": current_user['company_id']}, {"_id": 0}).to_list(1000)
    for struct in structures:
        if isinstance(struct.get('created_at'), str):
            struct['created_at'] = datetime.fromisoformat(struct['created_at'])
    return structures

@api_router.post("/payroll/run")
async def run_payroll(month: int, year: int, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in [UserRole.ADMIN, UserRole.HR]:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get all employees
    employees = await db.employees.find({"company_id": current_user['company_id'], "status": "active"}, {"_id": 0}).to_list(1000)
    
    payroll_records = []
    for emp in employees:
        # Get salary structure
        structure = await db.salary_structures.find_one({"employee_id": emp['id']}, {"_id": 0})
        if not structure:
            continue
        
        # Calculate attendance (simplified)
        from datetime import datetime
        month_start = f"{year}-{month:02d}-01"
        if month == 12:
            month_end = f"{year + 1}-01-01"
        else:
            month_end = f"{year}-{month + 1:02d}-01"
        
        attendance_count = await db.attendance.count_documents({
            "employee_id": emp['id'],
            "date": {"$gte": month_start, "$lt": month_end},
            "status": "present"
        })
        
        days_absent = 22 - attendance_count  # Assuming 22 working days
        
        record = PayrollRecord(
            company_id=current_user['company_id'],
            employee_id=emp['id'],
            month=f"{year}-{month:02d}",
            year=year,
            basic_salary=structure['basic_salary'],
            hra=structure['hra'],
            allowances=structure['allowances'],
            deductions=structure['deductions'],
            gross_salary=structure['gross_salary'],
            net_salary=structure['net_salary'],
            days_present=attendance_count,
            days_absent=days_absent
        )
        
        pr_dict = record.model_dump()
        pr_dict['created_at'] = pr_dict['created_at'].isoformat()
        
        await db.payroll_records.insert_one(pr_dict)
        payroll_records.append(record)
    
    return {"message": f"Payroll processed for {len(payroll_records)} employees", "records": len(payroll_records)}

@api_router.get("/payroll/records")
async def get_payroll_records(current_user: dict = Depends(get_current_user)):
    if current_user['role'] in [UserRole.ADMIN, UserRole.HR]:
        records = await db.payroll_records.find({"company_id": current_user['company_id']}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    else:
        employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
        if not employee:
            return []
        records = await db.payroll_records.find({"employee_id": employee['id']}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for rec in records:
        if isinstance(rec.get('created_at'), str):
            rec['created_at'] = datetime.fromisoformat(rec['created_at'])
    
    return records

@api_router.get("/payroll/payslip/{record_id}")
async def generate_payslip(record_id: str, current_user: dict = Depends(get_current_user)):
    record = await db.payroll_records.find_one({"id": record_id}, {"_id": 0})
    if not record:
        raise HTTPException(status_code=404, detail="Payroll record not found")
    
    # Get employee details
    employee = await db.employees.find_one({"id": record['employee_id']}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Get company details
    company = await db.companies.find_one({"id": current_user['company_id']}, {"_id": 0})
    
    # Generate PDF
    buffer = io.BytesIO()
    p = canvas.Canvas(buffer, pagesize=letter)
    width, height = letter
    
    # Header
    p.setFont("Helvetica-Bold", 20)
    p.drawString(50, height - 50, company['name'] if company else "Company")
    p.setFont("Helvetica", 12)
    p.drawString(50, height - 70, "Payslip")
    
    # Employee details
    y = height - 120
    p.setFont("Helvetica-Bold", 12)
    p.drawString(50, y, "Employee Details:")
    p.setFont("Helvetica", 10)
    y -= 20
    p.drawString(50, y, f"Name: {employee['name']}")
    y -= 15
    p.drawString(50, y, f"Email: {employee['email']}")
    y -= 15
    p.drawString(50, y, f"Period: {record['month']}")
    
    # Salary breakdown
    y -= 40
    p.setFont("Helvetica-Bold", 12)
    p.drawString(50, y, "Earnings:")
    y -= 20
    p.setFont("Helvetica", 10)
    p.drawString(50, y, f"Basic Salary: ₹{record['basic_salary']:.2f}")
    y -= 15
    p.drawString(50, y, f"HRA: ₹{record['hra']:.2f}")
    y -= 15
    p.drawString(50, y, f"Allowances: ₹{record['allowances']:.2f}")
    y -= 15
    p.setFont("Helvetica-Bold", 10)
    p.drawString(50, y, f"Gross Salary: ₹{record['gross_salary']:.2f}")
    
    y -= 30
    p.setFont("Helvetica-Bold", 12)
    p.drawString(50, y, "Deductions:")
    y -= 20
    p.setFont("Helvetica", 10)
    p.drawString(50, y, f"Total Deductions: ₹{record['deductions']:.2f}")
    
    y -= 30
    p.setFont("Helvetica-Bold", 14)
    p.drawString(50, y, f"Net Salary: ₹{record['net_salary']:.2f}")
    
    # Attendance
    y -= 40
    p.setFont("Helvetica", 10)
    p.drawString(50, y, f"Days Present: {record['days_present']} | Days Absent: {record['days_absent']}")
    
    p.showPage()
    p.save()
    
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename=payslip_{record['month']}.pdf"})

# ============= Dashboard Stats =============

@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    total_employees = await db.employees.count_documents({"company_id": current_user['company_id'], "status": "active"})
    
    today = datetime.now(timezone.utc).date().isoformat()
    present_today = await db.attendance.count_documents({"company_id": current_user['company_id'], "date": today})
    
    pending_leaves = await db.leave_requests.count_documents({"company_id": current_user['company_id'], "status": "pending"})
    
    # Total payroll cost (current month)
    current_month = datetime.now(timezone.utc).strftime("%Y-%m")
    payroll_records = await db.payroll_records.find({"company_id": current_user['company_id'], "month": current_month}, {"_id": 0}).to_list(1000)
    total_payroll = sum(rec.get('net_salary', 0) for rec in payroll_records)
    
    return {
        "total_employees": total_employees,
        "present_today": present_today,
        "pending_leaves": pending_leaves,
        "total_payroll": total_payroll
    }

# ============= AI Chatbot Routes =============

@api_router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(message: ChatMessage, current_user: dict = Depends(get_current_user)):
    try:
        # Get or create session
        session_id = f"{current_user['id']}_chat"
        
        # Get employee data for context
        employee = await db.employees.find_one({"user_id": current_user['id']}, {"_id": 0})
        
        # Get leave balances
        leave_balances = []
        if employee:
            balances = await db.leave_balances.find({"employee_id": employee['id']}, {"_id": 0}).to_list(100)
            leave_types_data = await db.leave_types.find({"company_id": current_user['company_id']}, {"_id": 0}).to_list(100)
            leave_type_map = {lt['id']: lt['name'] for lt in leave_types_data}
            
            for balance in balances:
                leave_type_name = leave_type_map.get(balance['leave_type_id'], 'Unknown')
                leave_balances.append(f"{leave_type_name}: {balance['remaining_days']}/{balance['total_days']} days remaining")
        
        # Get recent attendance
        attendance_summary = "No attendance data"
        if employee:
            recent_attendance = await db.attendance.find({"employee_id": employee['id']}, {"_id": 0}).sort("date", -1).limit(5).to_list(5)
            if recent_attendance:
                attendance_summary = f"Last 5 days attendance: {len(recent_attendance)} records"
        
        # Build context
        context = f"""
You are GlassHR AI Assistant, a helpful HR chatbot.
User: {current_user['name']} ({current_user['role']})
Company ID: {current_user['company_id']}

Employee Leave Balances:
{chr(10).join(leave_balances) if leave_balances else 'No leave balance data'}

Attendance Summary: {attendance_summary}

Answer HR-related questions about leaves, attendance, payroll, and company policies. Be concise and helpful.
"""
        
        # Initialize AI chat
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        chat = LlmChat(
            api_key=api_key,
            session_id=session_id,
            system_message=context
        )
        chat.with_model("anthropic", "claude-sonnet-4-5-20250929")
        
        # Send message
        user_message = UserMessage(text=message.message)
        response = await chat.send_message(user_message)
        
        # Store chat history
        user_chat = ChatHistory(
            company_id=current_user['company_id'],
            user_id=current_user['id'],
            session_id=session_id,
            role="user",
            message=message.message
        )
        user_chat_dict = user_chat.model_dump()
        user_chat_dict['created_at'] = user_chat_dict['created_at'].isoformat()
        await db.chat_history.insert_one(user_chat_dict)
        
        ai_chat = ChatHistory(
            company_id=current_user['company_id'],
            user_id=current_user['id'],
            session_id=session_id,
            role="assistant",
            message=response
        )
        ai_chat_dict = ai_chat.model_dump()
        ai_chat_dict['created_at'] = ai_chat_dict['created_at'].isoformat()
        await db.chat_history.insert_one(ai_chat_dict)
        
        return ChatResponse(response=response, session_id=session_id)
        
    except Exception as e:
        logging.error(f"Chat error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")

@api_router.get("/chat/history")
async def get_chat_history(current_user: dict = Depends(get_current_user)):
    session_id = f"{current_user['id']}_chat"
    history = await db.chat_history.find({"session_id": session_id}, {"_id": 0}).sort("created_at", 1).to_list(1000)
    
    for msg in history:
        if isinstance(msg.get('created_at'), str):
            msg['created_at'] = datetime.fromisoformat(msg['created_at'])
    
    return history

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()