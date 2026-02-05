import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, Clock, Utensils, Wallet, Lock, Unlock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { StatCard } from '@/components/StatCard';
import { useEmployees } from '@/hooks/useEmployees';
import { useAttendance } from '@/hooks/useAttendance';
import { useClosedMonths } from '@/hooks/useClosedMonths';
import { 
  calculateMonthlyReport, 
  formatCurrency, 
  getCurrentMonth, 
  getMonthName,
  calculateWorkedHours,
  calculateOvertimeAndMeals
} from '@/utils/payroll';
import { toast } from '@/hooks/use-toast';

export default function EmployeeReport() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { getEmployee } = useEmployees();
  const { getEmployeeAttendance } = useAttendance();
  const { closeMonth, isMonthClosed, reopenMonth } = useClosedMonths();
  
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);

  const employee = getEmployee(id || '');
  const attendance = getEmployeeAttendance(id || '', selectedMonth);
  const isClosed = isMonthClosed(id || '', selectedMonth);

  // Generate month options (last 12 months)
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

  if (!employee) {
    return (
      <div className="text-center py-16">
        <h2 className="text-xl font-semibold text-foreground mb-2">الموظف غير موجود</h2>
        <Button onClick={() => navigate('/employees')}>
          العودة للموظفين
        </Button>
      </div>
    );
  }

  const report = calculateMonthlyReport(employee, attendance, selectedMonth);

  const handleCloseMonth = () => {
    closeMonth(employee.id, selectedMonth);
    toast({ 
      title: 'تم إغلاق الشهر', 
      description: `تم إغلاق شهر ${getMonthName(selectedMonth)} بنجاح` 
    });
    setCloseDialogOpen(false);
  };

  const handleReopenMonth = () => {
    reopenMonth(employee.id, selectedMonth);
    toast({ 
      title: 'تم فتح الشهر', 
      description: `تم فتح شهر ${getMonthName(selectedMonth)} للتعديل` 
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-4"
      >
        <Button 
          variant="ghost" 
          className="w-fit" 
          onClick={() => navigate('/employees')}
        >
          <ArrowRight className="h-4 w-4 ml-2" />
          العودة للموظفين
        </Button>
        
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-primary font-bold text-2xl">
                {employee.name.charAt(0)}
              </span>
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground">{employee.name}</h1>
              <p className="text-muted-foreground">
                {formatCurrency(employee.monthlySalary)} / شهرياً
              </p>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-full sm:w-48">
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
            
            {isClosed ? (
              <Button variant="outline" onClick={handleReopenMonth}>
                <Unlock className="h-4 w-4 ml-2" />
                فتح الشهر
              </Button>
            ) : (
              <Button 
                onClick={() => setCloseDialogOpen(true)}
                className="bg-primary hover:bg-primary/90"
              >
                <Lock className="h-4 w-4 ml-2" />
                إغلاق الشهر
              </Button>
            )}
          </div>
        </div>

        {isClosed && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20 text-warning"
          >
            <Lock className="h-4 w-4" />
            <span className="text-sm font-medium">هذا الشهر مغلق ولا يمكن تعديل بيانات الحضور</span>
          </motion.div>
        )}
      </motion.div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="أيام العمل"
          value={report.workingDays}
          icon={Calendar}
          description="يوم"
          delay={0}
        />
        <StatCard
          title="ساعات إضافية"
          value={report.overtimeHours}
          icon={Clock}
          description="ساعة"
          variant="warning"
          delay={0.1}
        />
        <StatCard
          title="الوجبات"
          value={report.meals}
          icon={Utensils}
          description="وجبة"
          delay={0.2}
        />
        <StatCard
          title="الراتب النهائي"
          value={formatCurrency(report.finalSalary)}
          icon={Wallet}
          variant="success"
          delay={0.3}
        />
      </div>

      {/* Salary Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="bg-card rounded-xl border border-border p-6"
      >
        <h2 className="text-lg font-semibold text-foreground mb-4">تفاصيل الراتب</h2>
        <div className="space-y-3">
          <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
            <span className="text-muted-foreground">راتب الأيام ({report.workingDays} يوم)</span>
            <span className="font-medium text-foreground">{formatCurrency(report.salaryFromDays)}</span>
          </div>
          <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
            <span className="text-muted-foreground">راتب الساعات الإضافية ({report.overtimeHours} ساعة)</span>
            <span className="font-medium text-foreground">{formatCurrency(report.salaryFromOvertime)}</span>
          </div>
          <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
            <span className="text-muted-foreground">راتب الوجبات ({report.meals} وجبة)</span>
            <span className="font-medium text-foreground">{formatCurrency(report.salaryFromMeals)}</span>
          </div>
          <div className="flex justify-between items-center p-4 rounded-lg bg-primary/10 border border-primary/20">
            <span className="font-semibold text-foreground">الراتب النهائي</span>
            <span className="font-bold text-primary text-xl">{formatCurrency(report.finalSalary)}</span>
          </div>
        </div>
      </motion.div>

      {/* Attendance Records */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-card rounded-xl border border-border overflow-hidden"
      >
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-semibold text-foreground">سجل الحضور</h2>
        </div>
        
        {attendance.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>لا يوجد سجلات حضور لهذا الشهر</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-right p-4 font-medium text-muted-foreground">التاريخ</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">الحضور</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">الانصراف</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">الحالة</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">ساعات العمل</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">إضافي</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">وجبات</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {attendance.map((record, index) => {
                    const workedHours = record.status === 'present' && record.checkIn && record.checkOut
                      ? calculateWorkedHours(record.checkIn, record.checkOut)
                      : 0;
                    const { overtime, meals } = record.status === 'present' && record.checkIn && record.checkOut
                      ? calculateOvertimeAndMeals(workedHours)
                      : { overtime: 0, meals: 0 };
                    
                    return (
                      <motion.tr
                        key={record.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="table-row-hover border-b border-border last:border-0"
                      >
                        <td className="p-4 text-foreground">
                          {new Date(record.date).toLocaleDateString('ar-SA')}
                        </td>
                        <td className="p-4 text-foreground">{record.checkIn || '-'}</td>
                        <td className="p-4 text-foreground">{record.checkOut || '-'}</td>
                        <td className="p-4">
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            record.status === 'present' 
                              ? 'bg-success/20 text-success' 
                              : record.status === 'vacation'
                              ? 'bg-warning/20 text-warning'
                              : 'bg-destructive/20 text-destructive'
                          }`}>
                            {record.status === 'present' ? 'حاضر' : record.status === 'vacation' ? 'إجازة' : 'غائب'}
                          </span>
                        </td>
                        <td className="p-4 text-foreground">
                          {record.status === 'present' ? `${workedHours.toFixed(1)} ساعة` : '-'}
                        </td>
                        <td className="p-4 text-foreground">{overtime > 0 ? `${overtime} ساعة` : '-'}</td>
                        <td className="p-4 text-foreground">{meals > 0 ? `${meals} وجبة` : '-'}</td>
                      </motion.tr>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </motion.div>

      {/* Close Month Dialog */}
      <AlertDialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>إغلاق الشهر</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم إغلاق شهر {getMonthName(selectedMonth)} ومنع أي تعديلات على سجلات الحضور.
              يمكنك إعادة فتح الشهر لاحقاً إذا لزم الأمر.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleCloseMonth} className="bg-primary hover:bg-primary/90">
              إغلاق الشهر
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
