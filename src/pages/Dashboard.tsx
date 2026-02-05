import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Users, Calendar, Clock, Utensils, Wallet } from 'lucide-react';
import { StatCard } from '@/components/StatCard';
import { Button } from '@/components/ui/button';
import { useEmployees } from '@/hooks/useEmployees';
import { useAttendance } from '@/hooks/useAttendance';
import { 
  calculateMonthlyReport, 
  formatCurrency, 
  getCurrentMonth, 
  getMonthName 
} from '@/utils/payroll';

export default function Dashboard() {
  const navigate = useNavigate();
  const { employees } = useEmployees();
  const { getMonthlyAttendance } = useAttendance();
  
  const currentMonth = getCurrentMonth();
  const monthlyAttendance = getMonthlyAttendance(currentMonth);

  // Calculate dashboard stats
  const stats = employees.reduce(
    (acc, employee) => {
      const report = calculateMonthlyReport(
        employee,
        monthlyAttendance,
        currentMonth
      );
      return {
        totalWorkingDays: acc.totalWorkingDays + report.workingDays,
        totalOvertimeHours: acc.totalOvertimeHours + report.overtimeHours,
        totalMeals: acc.totalMeals + report.meals,
        totalPayroll: acc.totalPayroll + report.finalSalary,
      };
    },
    { totalWorkingDays: 0, totalOvertimeHours: 0, totalMeals: 0, totalPayroll: 0 }
  );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">لوحة التحكم</h1>
          <strong>nashataaaaaaaaaaaaaaaaaaaaaaaaa</strong>
          <p className="text-muted-foreground mt-1">{getMonthName(currentMonth)}</p>
        </div>
        <div className="flex gap-3">
          <Button onClick={() => navigate('/employees')} variant="outline">
            <Users className="h-4 w-4 ml-2" />
            إدارة الموظفين
          </Button>
          <Button onClick={() => navigate('/attendance')} className="bg-primary hover:bg-primary/90">
            <Calendar className="h-4 w-4 ml-2" />
            تسجيل الحضور
          </Button>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 lg:gap-6"
      >
        <StatCard
          title="إجمالي الموظفين"
          value={employees.length}
          icon={Users}
          description="موظف مسجل"
          variant="primary"
          delay={0}
        />
        <StatCard
          title="أيام العمل"
          value={stats.totalWorkingDays}
          icon={Calendar}
          description="هذا الشهر"
          delay={0.1}
        />
        <StatCard
          title="ساعات إضافية"
          value={stats.totalOvertimeHours}
          icon={Clock}
          description="هذا الشهر"
          variant="warning"
          delay={0.2}
        />
        <StatCard
          title="الوجبات"
          value={stats.totalMeals}
          icon={Utensils}
          description="هذا الشهر"
          delay={0.3}
        />
        <StatCard
          title="إجمالي الرواتب"
          value={formatCurrency(stats.totalPayroll)}
          icon={Wallet}
          description="المستحق هذا الشهر"
          variant="success"
          delay={0.4}
        />
      </motion.div>

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-6"
      >
        {/* Recent Employees */}
        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">آخر الموظفين</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/employees')}>
              عرض الكل
            </Button>
          </div>
          {employees.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>لا يوجد موظفين</p>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-3"
                onClick={() => navigate('/employees')}
              >
                إضافة موظف
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {employees.slice(0, 5).map((employee, index) => (
                <motion.li
                  key={employee.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors cursor-pointer"
                  onClick={() => navigate(`/employees/${employee.id}`)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="text-primary font-semibold">
                        {employee.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{employee.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatCurrency(employee.monthlySalary)} / شهرياً
                      </p>
                    </div>
                  </div>
                </motion.li>
              ))}
            </ul>
          )}
        </div>

        {/* This Month Summary */}
        <div className="bg-card rounded-xl border border-border p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">ملخص الشهر</h2>
          <div className="space-y-4">
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span className="text-muted-foreground">عدد أيام العمل</span>
              <span className="font-semibold text-foreground">{stats.totalWorkingDays} يوم</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span className="text-muted-foreground">ساعات إضافية</span>
              <span className="font-semibold text-foreground">{stats.totalOvertimeHours} ساعة</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span className="text-muted-foreground">وجبات</span>
              <span className="font-semibold text-foreground">{stats.totalMeals} وجبة</span>
            </div>
            <div className="flex justify-between items-center p-4 rounded-lg bg-primary/10 border border-primary/20">
              <span className="font-medium text-foreground">إجمالي الرواتب</span>
              <span className="font-bold text-primary text-lg">
                {formatCurrency(stats.totalPayroll)}
              </span>
            </div>
          </div>
          <Button 
            className="w-full mt-4" 
            variant="outline"
            onClick={() => navigate('/reports')}
          >
            عرض التقرير الكامل
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
