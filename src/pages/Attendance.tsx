import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Calendar, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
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
import { useAttendance } from '@/hooks/useAttendance';
import { useClosedMonths } from '@/hooks/useClosedMonths';
import { AttendanceRecord } from '@/types';
import { calculateWorkedHours, calculateOvertimeAndMeals, getCurrentMonth, getMonthName } from '@/utils/payroll';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface AttendanceFormData {
  employeeId: string;
  date: Date | undefined;
  checkIn: string;
  checkOut: string;
  status: 'present' | 'absent' | 'vacation';
  notes: string;
}

const initialFormData: AttendanceFormData = {
  employeeId: '',
  date: new Date(),
  checkIn: '08:00',
  checkOut: '16:00',
  status: 'present',
  notes: '',
};

export default function Attendance() {
  const { employees } = useEmployees();
  const { attendance, addAttendance, updateAttendance, deleteAttendance, getMonthlyAttendance } = useAttendance();
  const { isMonthClosed } = useClosedMonths();
  
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [formData, setFormData] = useState<AttendanceFormData>(initialFormData);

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

  const handleOpenDialog = (record?: AttendanceRecord) => {
    if (record) {
      const employee = employees.find(e => e.id === record.employeeId);
      if (employee && isMonthClosed(employee.id, record.date.substring(0, 7))) {
        toast({ 
          title: 'خطأ', 
          description: 'لا يمكن تعديل سجل حضور لشهر مغلق', 
          variant: 'destructive' 
        });
        return;
      }
      setSelectedRecord(record);
      setFormData({
        employeeId: record.employeeId,
        date: new Date(record.date),
        checkIn: record.checkIn,
        checkOut: record.checkOut,
        status: record.status,
        notes: record.notes || '',
      });
    } else {
      setSelectedRecord(null);
      setFormData(initialFormData);
    }
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.employeeId || !formData.date) {
      toast({ title: 'خطأ', description: 'الرجاء اختيار الموظف والتاريخ', variant: 'destructive' });
      return;
    }

    const dateStr = format(formData.date, 'yyyy-MM-dd');
    const month = dateStr.substring(0, 7);

    if (isMonthClosed(formData.employeeId, month)) {
      toast({ 
        title: 'خطأ', 
        description: 'لا يمكن إضافة سجل حضور لشهر مغلق', 
        variant: 'destructive' 
      });
      return;
    }

    const recordData = {
      employeeId: formData.employeeId,
      date: dateStr,
      checkIn: formData.status === 'present' ? formData.checkIn : '',
      checkOut: formData.status === 'present' ? formData.checkOut : '',
      status: formData.status,
      notes: formData.notes.trim() || undefined,
    };

    if (selectedRecord) {
      updateAttendance(selectedRecord.id, recordData);
      toast({ title: 'تم التحديث', description: 'تم تحديث سجل الحضور بنجاح' });
    } else {
      addAttendance(recordData);
      toast({ title: 'تمت الإضافة', description: 'تم تسجيل الحضور بنجاح' });
    }

    setIsDialogOpen(false);
    setFormData(initialFormData);
    setSelectedRecord(null);
  };

  const handleDelete = () => {
    if (selectedRecord) {
      deleteAttendance(selectedRecord.id);
      toast({ title: 'تم الحذف', description: 'تم حذف سجل الحضور بنجاح' });
    }
    setDeleteDialogOpen(false);
    setSelectedRecord(null);
  };

  const getEmployeeName = (employeeId: string) => {
    const employee = employees.find(e => e.id === employeeId);
    return employee?.name || 'غير معروف';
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
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">الحضور</h1>
          <p className="text-muted-foreground mt-1">تسجيل حضور وانصراف الموظفين</p>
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
          <Button 
            onClick={() => handleOpenDialog()} 
            className="bg-primary hover:bg-primary/90"
            disabled={employees.length === 0}
          >
            <Plus className="h-4 w-4 ml-2" />
            تسجيل حضور
          </Button>
        </div>
      </motion.div>

      {/* Attendance Records */}
      {employees.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-card rounded-xl border border-border"
        >
          <Calendar className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">لا يوجد موظفين</h3>
          <p className="text-muted-foreground">يجب إضافة موظفين أولاً لتسجيل الحضور</p>
        </motion.div>
      ) : monthlyAttendance.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-card rounded-xl border border-border"
        >
          <Calendar className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">لا يوجد سجلات حضور</h3>
          <p className="text-muted-foreground mb-4">ابدأ بتسجيل حضور الموظفين</p>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 ml-2" />
            تسجيل حضور
          </Button>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-card rounded-xl border border-border overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50">
                <tr>
                  <th className="text-right p-4 font-medium text-muted-foreground">الموظف</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">التاريخ</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">الحضور</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">الانصراف</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">الحالة</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">ساعات</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">إضافي</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">وجبات</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">ملاحظات</th>
                  <th className="text-right p-4 font-medium text-muted-foreground">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {monthlyAttendance
                    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .map((record, index) => {
                      const workedHours = record.status === 'present' 
                        ? calculateWorkedHours(record.checkIn, record.checkOut)
                        : 0;
                      const { overtime, meals } = record.status === 'present'
                        ? calculateOvertimeAndMeals(workedHours)
                        : { overtime: 0, meals: 0 };
                      const isClosed = isMonthClosed(record.employeeId, record.date.substring(0, 7));
                      
                      return (
                        <motion.tr
                          key={record.id}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -20 }}
                          transition={{ delay: index * 0.03 }}
                          className="table-row-hover border-b border-border last:border-0"
                        >
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                                <span className="text-primary text-sm font-medium">
                                  {getEmployeeName(record.employeeId).charAt(0)}
                                </span>
                              </div>
                              <span className="font-medium text-foreground">
                                {getEmployeeName(record.employeeId)}
                              </span>
                            </div>
                          </td>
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
                            {record.status === 'present' ? `${workedHours.toFixed(1)}` : '-'}
                          </td>
                          <td className="p-4 text-foreground">{overtime > 0 ? overtime : '-'}</td>
                          <td className="p-4 text-foreground">{meals > 0 ? meals : '-'}</td>
                          <td className="p-4 text-muted-foreground text-sm max-w-32 truncate">
                            {record.notes || '-'}
                          </td>
                          <td className="p-4">
                            <div className="flex gap-1">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8"
                                onClick={() => handleOpenDialog(record)}
                                disabled={isClosed}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => {
                                  if (isClosed) {
                                    toast({ 
                                      title: 'خطأ', 
                                      description: 'لا يمكن حذف سجل حضور لشهر مغلق', 
                                      variant: 'destructive' 
                                    });
                                    return;
                                  }
                                  setSelectedRecord(record);
                                  setDeleteDialogOpen(true);
                                }}
                                disabled={isClosed}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedRecord ? 'تعديل سجل الحضور' : 'تسجيل حضور جديد'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>الموظف</Label>
              <Select 
                value={formData.employeeId} 
                onValueChange={(value) => setFormData({ ...formData, employeeId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر الموظف" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id}>
                      {employee.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>التاريخ</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-right font-normal",
                      !formData.date && "text-muted-foreground"
                    )}
                  >
                    <Calendar className="ml-2 h-4 w-4" />
                    {formData.date ? format(formData.date, "PPP", { locale: ar }) : "اختر التاريخ"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={formData.date}
                    onSelect={(date) => setFormData({ ...formData, date })}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>الحالة</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value: 'present' | 'absent' | 'vacation') => 
                  setFormData({ ...formData, status: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="present">حاضر</SelectItem>
                  <SelectItem value="absent">غائب</SelectItem>
                  <SelectItem value="vacation">إجازة</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {formData.status === 'present' && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="checkIn">وقت الحضور</Label>
                  <Input
                    id="checkIn"
                    type="time"
                    value={formData.checkIn}
                    onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="checkOut">وقت الانصراف</Label>
                  <Input
                    id="checkOut"
                    type="time"
                    value={formData.checkOut}
                    onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">ملاحظات (اختياري)</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="أضف ملاحظات..."
                rows={2}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/90">
                {selectedRecord ? 'تحديث' : 'تسجيل'}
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
              سيتم حذف سجل الحضور هذا نهائياً. هذا الإجراء لا يمكن التراجع عنه.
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
