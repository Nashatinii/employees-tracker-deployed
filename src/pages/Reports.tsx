import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useEmployees } from '@/hooks/useEmployees';
import { useAttendance } from '@/hooks/useAttendance';
import { 
  calculateMonthlyReport, 
  formatCurrency, 
  getCurrentMonth, 
  getMonthName 
} from '@/utils/payroll';

export default function Reports() {
  const { employees } = useEmployees();
  const { getMonthlyAttendance } = useAttendance();
  
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());

  const monthlyAttendance = getMonthlyAttendance(selectedMonth);

  // Generate month options
  const monthOptions = useMemo(() => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      options.push({ value: month, label: getMonthName(month) });
    }
    return options;
  }, []);

  // Calculate reports for all employees
  const reports = useMemo(() => {
    return employees.map((employee) => ({
      employee,
      report: calculateMonthlyReport(employee, monthlyAttendance, selectedMonth),
    }));
  }, [employees, monthlyAttendance, selectedMonth]);

  // Calculate totals
  const totals = useMemo(() => {
    return reports.reduce(
      (acc, { report }) => ({
        workingDays: acc.workingDays + report.workingDays,
        overtimeHours: acc.overtimeHours + report.overtimeHours,
        meals: acc.meals + report.meals,
        finalSalary: acc.finalSalary + report.finalSalary,
      }),
      { workingDays: 0, overtimeHours: 0, meals: 0, finalSalary: 0 }
    );
  }, [reports]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">التقارير</h1>
          <p className="text-muted-foreground mt-1">ملخص الرواتب الشهرية</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-full sm:w-48">
              <Calendar className="h-4 w-4 ml-2" />
              <SelectValue placeholder="اختر الشهر" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="bg-card rounded-xl border border-border p-4">
          <p className="text-sm text-muted-foreground">إجمالي أيام العمل</p>
          <p className="text-2xl font-bold text-foreground mt-1">{totals.workingDays}</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <p className="text-sm text-muted-foreground">إجمالي الساعات الإضافية</p>
          <p className="text-2xl font-bold text-foreground mt-1">{totals.overtimeHours}</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <p className="text-sm text-muted-foreground">إجمالي الوجبات</p>
          <p className="text-2xl font-bold text-foreground mt-1">{totals.meals}</p>
        </div>
        <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-xl border border-primary/20 p-4">
          <p className="text-sm text-muted-foreground">إجمالي الرواتب</p>
          <p className="text-2xl font-bold text-primary mt-1">{formatCurrency(totals.finalSalary)}</p>
        </div>
      </motion.div>

      {/* Reports Table */}
      {employees.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-card rounded-xl border border-border"
        >
          <FileText className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">لا يوجد تقارير</h3>
          <p className="text-muted-foreground">يجب إضافة موظفين وتسجيل حضورهم أولاً</p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-xl border border-border overflow-hidden"
        >
          <div className="p-6 border-b border-border">
            <h2 className="text-lg font-semibold text-foreground">
              تقرير شهر {getMonthName(selectedMonth)}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-right p-4 font-medium text-muted-foreground">الموظف</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">أيام العمل</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">ساعات إضافية</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">وجبات</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">راتب الأيام</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">راتب الإضافي</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">راتب الوجبات</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">الراتب النهائي</th>
                </tr>
              </thead>
              <tbody>
                {reports.map(({ employee, report }, index) => (
                  <motion.tr
                    key={employee.id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + index * 0.05 }}
                    className="table-row-hover border-b border-border last:border-0"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <span className="text-primary font-semibold">
                            {employee.name.charAt(0)}
                          </span>
                        </div>
                        <span className="font-medium text-foreground">{employee.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-foreground">{report.workingDays}</td>
                    <td className="p-4 text-foreground">{report.overtimeHours}</td>
                    <td className="p-4 text-foreground">{report.meals}</td>
                    <td className="p-4 text-foreground">{formatCurrency(report.salaryFromDays)}</td>
                    <td className="p-4 text-foreground">{formatCurrency(report.salaryFromOvertime)}</td>
                    <td className="p-4 text-foreground">{formatCurrency(report.salaryFromMeals)}</td>
                    <td className="p-4">
                      <span className="font-semibold text-primary">
                        {formatCurrency(report.finalSalary)}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
              <tfoot className="bg-primary/5 border-t-2 border-primary/20">
                <tr>
                  <td className="p-4 font-bold text-foreground">الإجمالي</td>
                  <td className="p-4 font-bold text-foreground">{totals.workingDays}</td>
                  <td className="p-4 font-bold text-foreground">{totals.overtimeHours}</td>
                  <td className="p-4 font-bold text-foreground">{totals.meals}</td>
                  <td className="p-4 font-bold text-foreground">-</td>
                  <td className="p-4 font-bold text-foreground">-</td>
                  <td className="p-4 font-bold text-foreground">-</td>
                  <td className="p-4">
                    <span className="font-bold text-primary text-lg">
                      {formatCurrency(totals.finalSalary)}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
}
