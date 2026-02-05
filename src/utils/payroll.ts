import { AttendanceRecord, Employee, MonthlyReport } from '@/types';

const NORMAL_WORKDAY_HOURS = 8;
const MEAL_THRESHOLD_HOURS = 10;

export function calculateWorkedHours(checkIn: string, checkOut: string | undefined): number {
  if (!checkIn || !checkOut) {
    return 0;
  }
  
  const [inHours, inMinutes] = checkIn.split(':').map(Number);
  const [outHours, outMinutes] = checkOut.split(':').map(Number);
  
  const inTotalMinutes = inHours * 60 + inMinutes;
  const outTotalMinutes = outHours * 60 + outMinutes;
  
  const diffMinutes = outTotalMinutes - inTotalMinutes;
  return Math.max(0, diffMinutes / 60);
}

export function calculateOvertimeAndMeals(workedHours: number): { overtime: number; meals: number } {
  if (workedHours <= NORMAL_WORKDAY_HOURS) {
    return { overtime: 0, meals: 0 };
  }

  const extraHours = workedHours - NORMAL_WORKDAY_HOURS;
  
  // Any time > 8 hours counts as overtime
  // Fractional hours are rounded UP for overtime calculation
  // But meal threshold is still at 10 hours (2 extra hours)
  
  // If extraHours < 2 (i.e., workedHours < 10), it's overtime
  // Any fractional hour > 0 counts as at least 1 overtime hour (rounded up)
  // But cap at 1 until we hit 10 hours (meal threshold)
  if (extraHours < 2) {
    // Any time > 8 hours counts as at least 1 overtime hour
    const overtime = extraHours > 0 ? 1 : 0;
    return { overtime, meals: 0 };
  }

  // If extraHours >= 2 (i.e., workedHours >= 10), it's a meal (no overtime)
  // For exactly 10 hours, it's 1 meal
  if (extraHours === 2) {
    return { overtime: 0, meals: 1 };
  }

  // More than 10 hours (extraHours > 2)
  // Every 2 hours after 10 = 1 meal
  // Remaining 1 hour = overtime (rounded up)
  const hoursAfterTen = workedHours - MEAL_THRESHOLD_HOURS;
  const roundedHoursAfterTen = Math.ceil(hoursAfterTen);
  const additionalMeals = Math.floor(roundedHoursAfterTen / 2);
  const remainingOvertimeHours = roundedHoursAfterTen % 2;

  return {
    overtime: remainingOvertimeHours,
    meals: 1 + additionalMeals, // 1 meal from 10 hours + additional meals
  };
}

export function calculateDailySalary(employee: Employee): number {
  return employee.monthlySalary / employee.workingDaysPerMonth;
}

export function calculateMonthlyReport(
  employee: Employee,
  attendanceRecords: AttendanceRecord[],
  month: string
): MonthlyReport {
  const monthRecords = attendanceRecords.filter(
    (record) => record.date.startsWith(month) && record.employeeId === employee.id
  );

  let workingDays = 0;
  let totalOvertimeHours = 0;
  let totalMeals = 0;

  monthRecords.forEach((record) => {
    if (record.status === 'present' && record.checkIn && record.checkOut) {
      workingDays++;
      const workedHours = calculateWorkedHours(record.checkIn, record.checkOut);
      const { overtime, meals } = calculateOvertimeAndMeals(workedHours);
      totalOvertimeHours += overtime;
      totalMeals += meals;
    }
  });

  const dailySalary = calculateDailySalary(employee);
  const salaryFromDays = workingDays * dailySalary;
  const salaryFromOvertime = totalOvertimeHours * employee.overtimeHourPrice;
  const salaryFromMeals = totalMeals * employee.mealPrice;
  const finalSalary = salaryFromDays + salaryFromOvertime + salaryFromMeals;

  return {
    employeeId: employee.id,
    month,
    workingDays,
    overtimeHours: totalOvertimeHours,
    meals: totalMeals,
    salaryFromDays: Math.round(salaryFromDays * 100) / 100,
    salaryFromOvertime: Math.round(salaryFromOvertime * 100) / 100,
    salaryFromMeals: Math.round(salaryFromMeals * 100) / 100,
    finalSalary: Math.round(finalSalary * 100) / 100,
    isClosed: false,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-SA', {
    style: 'currency',
    currency: 'SAR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthName(month: string): string {
  const [year, monthNum] = month.split('-');
  const date = new Date(parseInt(year), parseInt(monthNum) - 1, 1);
  return date.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long' });
}
