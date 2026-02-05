import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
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
import { useEmployees } from '@/hooks/useEmployees';
import { Employee } from '@/types';
import { formatCurrency } from '@/utils/payroll';
import { toast } from '@/hooks/use-toast';

interface EmployeeFormData {
  name: string;
  monthlySalary: string;
  workingDaysPerMonth: string;
  overtimeHourPrice: string;
  mealPrice: string;
}

const initialFormData: EmployeeFormData = {
  name: '',
  monthlySalary: '',
  workingDaysPerMonth: '26',
  overtimeHourPrice: '',
  mealPrice: '',
};

export default function Employees() {
  const navigate = useNavigate();
  const { employees, addEmployee, updateEmployee, deleteEmployee } = useEmployees();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [formData, setFormData] = useState<EmployeeFormData>(initialFormData);

  const handleOpenDialog = (employee?: Employee) => {
    if (employee) {
      setSelectedEmployee(employee);
      setFormData({
        name: employee.name,
        monthlySalary: employee.monthlySalary.toString(),
        workingDaysPerMonth: employee.workingDaysPerMonth.toString(),
        overtimeHourPrice: employee.overtimeHourPrice.toString(),
        mealPrice: employee.mealPrice.toString(),
      });
    } else {
      setSelectedEmployee(null);
      setFormData(initialFormData);
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const employeeData = {
      name: formData.name.trim(),
      monthlySalary: parseFloat(formData.monthlySalary),
      workingDaysPerMonth: parseInt(formData.workingDaysPerMonth),
      overtimeHourPrice: parseFloat(formData.overtimeHourPrice),
      mealPrice: parseFloat(formData.mealPrice),
    };

    if (!employeeData.name) {
      toast({ title: 'خطأ', description: 'الرجاء إدخال اسم الموظف', variant: 'destructive' });
      return;
    }

    if (selectedEmployee) {
      updateEmployee(selectedEmployee.id, employeeData);
      toast({ title: 'تم التحديث', description: 'تم تحديث بيانات الموظف بنجاح' });
    } else {
      addEmployee(employeeData);
      toast({ title: 'تمت الإضافة', description: 'تم إضافة الموظف بنجاح' });
    }

    setIsDialogOpen(false);
    setFormData(initialFormData);
    setSelectedEmployee(null);
  };

  const handleDelete = () => {
    if (selectedEmployee) {
      deleteEmployee(selectedEmployee.id);
      toast({ title: 'تم الحذف', description: 'تم حذف الموظف بنجاح' });
    }
    setDeleteDialogOpen(false);
    setSelectedEmployee(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">الموظفين</h1>
          <p className="text-muted-foreground mt-1">إدارة بيانات الموظفين</p>
        </div>
        <Button onClick={() => handleOpenDialog()} className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 ml-2" />
          إضافة موظف
        </Button>
      </motion.div>

      {/* Employees Grid */}
      {employees.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-card rounded-xl border border-border"
        >
          <User className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">لا يوجد موظفين</h3>
          <p className="text-muted-foreground mb-4">ابدأ بإضافة موظف جديد</p>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 ml-2" />
            إضافة موظف
          </Button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <AnimatePresence>
            {employees.map((employee, index) => (
              <motion.div
                key={employee.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ delay: index * 0.05 }}
                whileHover={{ y: -4 }}
                className="bg-card rounded-xl border border-border p-6 cursor-pointer group"
                onClick={() => navigate(`/employees/${employee.id}`)}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                      <span className="text-primary font-bold text-lg">
                        {employee.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{employee.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {formatCurrency(employee.monthlySalary)} / شهرياً
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDialog(employee);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEmployee(employee);
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-muted-foreground text-xs">أيام العمل</p>
                    <p className="font-medium text-foreground">{employee.workingDaysPerMonth} يوم</p>
                  </div>
                  <div className="p-2 rounded-lg bg-muted/50">
                    <p className="text-muted-foreground text-xs">سعر الساعة الإضافية</p>
                    <p className="font-medium text-foreground">{formatCurrency(employee.overtimeHourPrice)}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-muted/50 col-span-2">
                    <p className="text-muted-foreground text-xs">سعر الوجبة</p>
                    <p className="font-medium text-foreground">{formatCurrency(employee.mealPrice)}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedEmployee ? 'تعديل بيانات الموظف' : 'إضافة موظف جديد'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">اسم الموظف</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="أدخل اسم الموظف"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="monthlySalary">الراتب الشهري</Label>
              <Input
                id="monthlySalary"
                type="number"
                min="0"
                step="0.01"
                value={formData.monthlySalary}
                onChange={(e) => setFormData({ ...formData, monthlySalary: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workingDaysPerMonth">أيام العمل في الشهر</Label>
              <Input
                id="workingDaysPerMonth"
                type="number"
                min="1"
                max="31"
                value={formData.workingDaysPerMonth}
                onChange={(e) => setFormData({ ...formData, workingDaysPerMonth: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="overtimeHourPrice">سعر ساعة العمل الإضافي</Label>
              <Input
                id="overtimeHourPrice"
                type="number"
                min="0"
                step="0.01"
                value={formData.overtimeHourPrice}
                onChange={(e) => setFormData({ ...formData, overtimeHourPrice: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mealPrice">سعر الوجبة</Label>
              <Input
                id="mealPrice"
                type="number"
                min="0"
                step="0.01"
                value={formData.mealPrice}
                onChange={(e) => setFormData({ ...formData, mealPrice: e.target.value })}
                placeholder="0.00"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/90">
                {selectedEmployee ? 'تحديث' : 'إضافة'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>هل أنت متأكد؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف الموظف "{selectedEmployee?.name}" نهائياً. هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
