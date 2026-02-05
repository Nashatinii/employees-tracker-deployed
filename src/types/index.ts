export interface Employee {
  id: string;
  name: string;
  monthlySalary: number;
  workingDaysPerMonth: number;
  overtimeHourPrice: number;
  mealPrice: number;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  date: string;
  checkIn: string;
  checkOut?: string;
  status: 'present' | 'absent' | 'vacation';
  notes?: string;
}

export interface MonthlyReport {
  employeeId: string;
  month: string; // YYYY-MM format
  workingDays: number;
  overtimeHours: number;
  meals: number;
  salaryFromDays: number;
  salaryFromOvertime: number;
  salaryFromMeals: number;
  finalSalary: number;
  isClosed: boolean;
}

export interface DashboardStats {
  totalEmployees: number;
  totalWorkingDays: number;
  totalOvertimeHours: number;
  totalMeals: number;
  totalPayroll: number;
}
