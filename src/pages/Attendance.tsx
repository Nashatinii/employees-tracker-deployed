import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Calendar, Pencil, Trash2, Clock, LogIn, LogOut, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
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
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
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

interface CheckInOutFormData {
  employeeId: string;
  date: Date | undefined;
  time: string;
}

const initialFormData: AttendanceFormData = {
  employeeId: '',
  date: new Date(),
  checkIn: '08:00',
  checkOut: '16:00',
  status: 'present',
  notes: '',
};

const initialCheckInOutData: CheckInOutFormData = {
  employeeId: '',
  date: new Date(),
  time: format(new Date(), 'HH:mm'),
};

export default function Attendance() {
  const { employees } = useEmployees();
  const { attendance, addAttendance, updateAttendance, deleteAttendance, getMonthlyAttendance, getAttendanceByDate } = useAttendance();
  const { isMonthClosed } = useClosedMonths();
  
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth());
  const [viewMode, setViewMode] = useState<'employee' | 'day'>('day');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCheckInDialogOpen, setIsCheckInDialogOpen] = useState(false);
  const [isCheckOutDialogOpen, setIsCheckOutDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);
  const [formData, setFormData] = useState<AttendanceFormData>(initialFormData);
  const [checkInOutData, setCheckInOutData] = useState<CheckInOutFormData>(initialCheckInOutData);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());

  const monthlyAttendance = getMonthlyAttendance(selectedMonth);

  // Group attendance by date
  const attendanceByDate = useMemo(() => {
    const grouped: Record<string, AttendanceRecord[]> = {};
    monthlyAttendance.forEach((record) => {
      if (!grouped[record.date]) {
        grouped[record.date] = [];
      }
      grouped[record.date].push(record);
    });
    return grouped;
  }, [monthlyAttendance]);

  const sortedDates = useMemo(() => {
    return Object.keys(attendanceByDate).sort((a, b) => 
      new Date(b).getTime() - new Date(a).getTime()
    );
  }, [attendanceByDate]);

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

  const toggleDayExpansion = (date: string) => {
    setExpandedDays((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(date)) {
        newSet.delete(date);
      } else {
        newSet.add(date);
      }
      return newSet;
    });
  };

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
        checkOut: record.checkOut || '',
        status: record.status,
        notes: record.notes || '',
      });
    } else {
      setSelectedRecord(null);
      setFormData(initialFormData);
    }
    setIsDialogOpen(true);
  };

  const handleCheckIn = () => {
    if (!checkInOutData.employeeId || !checkInOutData.date) {
      toast({ title: 'خطأ', description: 'الرجاء اختيار الموظف والتاريخ', variant: 'destructive' });
      return;
    }

    const dateStr = format(checkInOutData.date, 'yyyy-MM-dd');
    const month = dateStr.substring(0, 7);

    if (isMonthClosed(checkInOutData.employeeId, month)) {
      toast({ 
        title: 'خطأ', 
        description: 'لا يمكن إضافة سجل حضور لشهر مغلق', 
        variant: 'destructive' 
      });
      return;
    }

    // Check if employee already checked in today
    const existingRecord = attendance.find(
      (rec) => rec.employeeId === checkInOutData.employeeId && 
               rec.date === dateStr && 
               rec.status === 'present'
    );

    if (existingRecord) {
      toast({ 
        title: 'خطأ', 
        description: 'تم تسجيل الحضور لهذا الموظف في هذا اليوم بالفعل', 
        variant: 'destructive' 
      });
      return;
    }

    const recordData = {
      employeeId: checkInOutData.employeeId,
      date: dateStr,
      checkIn: checkInOutData.time,
      checkOut: undefined,
      status: 'present' as const,
    };

    addAttendance(recordData);
    toast({ title: 'تم تسجيل الحضور', description: 'تم تسجيل وقت الحضور بنجاح' });
    setIsCheckInDialogOpen(false);
    setCheckInOutData(initialCheckInOutData);
  };

  const handleCheckOut = (record: AttendanceRecord) => {
    const employee = employees.find(e => e.id === record.employeeId);
    if (employee && isMonthClosed(employee.id, record.date.substring(0, 7))) {
      toast({ 
        title: 'خطأ', 
        description: 'لا يمكن تعديل سجل حضور لشهر مغلق', 
        variant: 'destructive' 
      });
      return;
    }

    if (record.checkOut) {
      toast({ 
        title: 'خطأ', 
        description: 'تم تسجيل الانصراف بالفعل', 
        variant: 'destructive' 
      });
      return;
    }

    setSelectedRecord(record);
    setCheckInOutData({
      employeeId: record.employeeId,
      date: new Date(record.date),
      time: format(new Date(), 'HH:mm'),
    });
    setIsCheckOutDialogOpen(true);
  };

  const handleCheckOutSubmit = () => {
    if (!selectedRecord || !checkInOutData.time) {
      return;
    }

    updateAttendance(selectedRecord.id, {
      checkOut: checkInOutData.time,
    });

    toast({ title: 'تم تسجيل الانصراف', description: 'تم تسجيل وقت الانصراف بنجاح' });
    setIsCheckOutDialogOpen(false);
    setSelectedRecord(null);
    setCheckInOutData(initialCheckInOutData);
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
      checkOut: formData.status === 'present' && formData.checkOut ? formData.checkOut : undefined,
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

  const renderDayView = () => {
    if (sortedDates.length === 0) {
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-card rounded-xl border border-border"
        >
          <Calendar className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">لا يوجد سجلات حضور</h3>
          <p className="text-muted-foreground mb-4">ابدأ بتسجيل حضور الموظفين</p>
          <Button onClick={() => setIsCheckInDialogOpen(true)}>
            <LogIn className="h-4 w-4 ml-2" />
            تسجيل حضور
          </Button>
        </motion.div>
      );
    }

    return (
      <div className="space-y-4">
        {sortedDates.map((date) => {
          const records = attendanceByDate[date];
          const isExpanded = expandedDays.has(date);
          const dateObj = new Date(date);
          
          return (
            <motion.div
              key={date}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-xl border border-border overflow-hidden"
            >
              <button
                onClick={() => toggleDayExpansion(date)}
                className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="h-5 w-5 text-primary" />
                  <div className="text-right">
                    <h3 className="font-semibold text-lg text-foreground">
                      {dateObj.toLocaleDateString('ar-SA', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {records.length} موظف
                    </p>
                  </div>
                </div>
                {isExpanded ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-border">
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-muted/50">
                            <tr>
                              <th className="text-right p-4 font-medium text-muted-foreground">الموظف</th>
                              <th className="text-right p-4 font-medium text-muted-foreground">الحضور</th>
                              <th className="text-right p-4 font-medium text-muted-foreground">الانصراف</th>
                              <th className="text-right p-4 font-medium text-muted-foreground">الحالة</th>
                              <th className="text-right p-4 font-medium text-muted-foreground">ساعات</th>
                              <th className="text-right p-4 font-medium text-muted-foreground">إضافي</th>
                              <th className="text-right p-4 font-medium text-muted-foreground">وجبات</th>
                              <th className="text-right p-4 font-medium text-muted-foreground">إجراءات</th>
                            </tr>
                          </thead>
                          <tbody>
                            {records
                              .sort((a, b) => {
                                const nameA = getEmployeeName(a.employeeId);
                                const nameB = getEmployeeName(b.employeeId);
                                return nameA.localeCompare(nameB, 'ar');
                              })
                              .map((record) => {
                                const workedHours = record.status === 'present' && record.checkIn && record.checkOut
                                  ? calculateWorkedHours(record.checkIn, record.checkOut)
                                  : 0;
                                const { overtime, meals } = record.status === 'present' && record.checkIn && record.checkOut
                                  ? calculateOvertimeAndMeals(workedHours)
                                  : { overtime: 0, meals: 0 };
                                const isClosed = isMonthClosed(record.employeeId, record.date.substring(0, 7));
                                const hasCheckOut = !!record.checkOut;
                                
                                return (
                                  <tr
                                    key={record.id}
                                    className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors"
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
                                    <td className="p-4">
                                      <div className="flex items-center gap-2">
                                        <span className="text-foreground">{record.checkIn || '-'}</span>
                                        {record.checkIn && (
                                          <Badge variant="outline" className="bg-green-500/20 text-green-600 border-green-500/30">
                                            <LogIn className="h-3 w-3 ml-1" />
                                            حاضر
                                          </Badge>
                                        )}
                                      </div>
                                    </td>
                                    <td className="p-4">
                                      <div className="flex items-center gap-2">
                                        {hasCheckOut ? (
                                          <>
                                            <span className="text-foreground">{record.checkOut}</span>
                                            <Badge variant="outline" className="bg-blue-500/20 text-blue-600 border-blue-500/30">
                                              <LogOut className="h-3 w-3 ml-1" />
                                              منصرف
                                            </Badge>
                                          </>
                                        ) : record.status === 'present' ? (
                                          <Badge variant="outline" className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30">
                                            <AlertCircle className="h-3 w-3 ml-1" />
                                            بدون انصراف
                                          </Badge>
                                        ) : (
                                          <span className="text-muted-foreground">-</span>
                                        )}
                                      </div>
                                    </td>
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
                                      {record.status === 'present' && hasCheckOut ? `${workedHours.toFixed(1)}` : '-'}
                                    </td>
                                    <td className="p-4">
                                      {overtime > 0 ? (
                                        <Badge variant="outline" className="bg-orange-500/20 text-orange-600 border-orange-500/30">
                                          {overtime}
                                        </Badge>
                                      ) : (
                                        <span className="text-muted-foreground">-</span>
                                      )}
                                    </td>
                                    <td className="p-4">
                                      {meals > 0 ? (
                                        <Badge variant="outline" className="bg-purple-500/20 text-purple-600 border-purple-500/30">
                                          {meals}
                                        </Badge>
                                      ) : (
                                        <span className="text-muted-foreground">-</span>
                                      )}
                                    </td>
                                    <td className="p-4">
                                      <div className="flex gap-1">
                                        {record.status === 'present' && !hasCheckOut && !isClosed && (
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-8"
                                            onClick={() => handleCheckOut(record)}
                                          >
                                            <LogOut className="h-3 w-3 ml-1" />
                                            انصراف
                                          </Button>
                                        )}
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
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    );
  };

  const renderEmployeeView = () => {
    if (monthlyAttendance.length === 0) {
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center py-16 bg-card rounded-xl border border-border"
        >
          <Calendar className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">لا يوجد سجلات حضور</h3>
          <p className="text-muted-foreground mb-4">ابدأ بتسجيل حضور الموظفين</p>
          <Button onClick={() => setIsCheckInDialogOpen(true)}>
            <LogIn className="h-4 w-4 ml-2" />
            تسجيل حضور
          </Button>
        </motion.div>
      );
    }

    return (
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
                    const workedHours = record.status === 'present' && record.checkIn && record.checkOut
                      ? calculateWorkedHours(record.checkIn, record.checkOut)
                      : 0;
                    const { overtime, meals } = record.status === 'present' && record.checkIn && record.checkOut
                      ? calculateOvertimeAndMeals(workedHours)
                      : { overtime: 0, meals: 0 };
                    const isClosed = isMonthClosed(record.employeeId, record.date.substring(0, 7));
                    const hasCheckOut = !!record.checkOut;
                    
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
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="text-foreground">{record.checkIn || '-'}</span>
                            {record.checkIn && (
                              <Badge variant="outline" className="bg-green-500/20 text-green-600 border-green-500/30 text-xs">
                                <LogIn className="h-3 w-3 ml-1" />
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {hasCheckOut ? (
                              <>
                                <span className="text-foreground">{record.checkOut}</span>
                                <Badge variant="outline" className="bg-blue-500/20 text-blue-600 border-blue-500/30 text-xs">
                                  <LogOut className="h-3 w-3 ml-1" />
                                </Badge>
                              </>
                            ) : record.status === 'present' ? (
                              <Badge variant="outline" className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30 text-xs">
                                <AlertCircle className="h-3 w-3 ml-1" />
                                بدون انصراف
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </div>
                        </td>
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
                          {record.status === 'present' && hasCheckOut ? `${workedHours.toFixed(1)}` : '-'}
                        </td>
                        <td className="p-4">
                          {overtime > 0 ? (
                            <Badge variant="outline" className="bg-orange-500/20 text-orange-600 border-orange-500/30">
                              {overtime}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="p-4">
                          {meals > 0 ? (
                            <Badge variant="outline" className="bg-purple-500/20 text-purple-600 border-purple-500/30">
                              {meals}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="p-4 text-muted-foreground text-sm max-w-32 truncate">
                          {record.notes || '-'}
                        </td>
                        <td className="p-4">
                          <div className="flex gap-1">
                            {record.status === 'present' && !hasCheckOut && !isClosed && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8"
                                onClick={() => handleCheckOut(record)}
                                title="تسجيل الانصراف"
                              >
                                <LogOut className="h-4 w-4" />
                              </Button>
                            )}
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
    );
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
          <div className="flex gap-2">
            <Button 
              onClick={() => setIsCheckInDialogOpen(true)} 
              className="bg-primary hover:bg-primary/90"
              disabled={employees.length === 0}
            >
              <LogIn className="h-4 w-4 ml-2" />
              تسجيل حضور
            </Button>
            <Button 
              onClick={() => handleOpenDialog()} 
              variant="outline"
              disabled={employees.length === 0}
            >
              <Plus className="h-4 w-4 ml-2" />
              إضافة سجل
            </Button>
          </div>
        </div>
      </motion.div>

      {/* View Tabs */}
      <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as 'employee' | 'day')}>
        <TabsList className="grid w-full sm:w-auto grid-cols-2">
          <TabsTrigger value="day">حسب اليوم</TabsTrigger>
          <TabsTrigger value="employee">حسب الموظف</TabsTrigger>
        </TabsList>
        <TabsContent value="day" className="mt-4">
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
          ) : (
            renderDayView()
          )}
        </TabsContent>
        <TabsContent value="employee" className="mt-4">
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
          ) : (
            renderEmployeeView()
          )}
        </TabsContent>
      </Tabs>

      {/* Check-In Dialog */}
      <Dialog open={isCheckInDialogOpen} onOpenChange={setIsCheckInDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>تسجيل حضور</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCheckIn(); }} className="space-y-4">
            <div className="space-y-2">
              <Label>الموظف</Label>
              <Select 
                value={checkInOutData.employeeId} 
                onValueChange={(value) => setCheckInOutData({ ...checkInOutData, employeeId: value })}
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
                      !checkInOutData.date && "text-muted-foreground"
                    )}
                  >
                    <Calendar className="ml-2 h-4 w-4" />
                    {checkInOutData.date ? format(checkInOutData.date, "PPP", { locale: ar }) : "اختر التاريخ"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={checkInOutData.date}
                    onSelect={(date) => setCheckInOutData({ ...checkInOutData, date: date || new Date() })}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="checkInTime">وقت الحضور</Label>
              <Input
                id="checkInTime"
                type="time"
                value={checkInOutData.time}
                onChange={(e) => setCheckInOutData({ ...checkInOutData, time: e.target.value })}
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCheckInDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/90">
                تسجيل حضور
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Check-Out Dialog */}
      <Dialog open={isCheckOutDialogOpen} onOpenChange={setIsCheckOutDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>تسجيل انصراف</DialogTitle>
          </DialogHeader>
          <form onSubmit={(e) => { e.preventDefault(); handleCheckOutSubmit(); }} className="space-y-4">
            <div className="space-y-2">
              <Label>الموظف</Label>
              <Input
                value={selectedRecord ? getEmployeeName(selectedRecord.employeeId) : ''}
                disabled
                className="bg-muted"
              />
            </div>

            <div className="space-y-2">
              <Label>التاريخ</Label>
              <Input
                value={selectedRecord ? new Date(selectedRecord.date).toLocaleDateString('ar-SA') : ''}
                disabled
                className="bg-muted"
              />
            </div>

            <div className="space-y-2">
              <Label>وقت الحضور</Label>
              <Input
                value={selectedRecord?.checkIn || ''}
                disabled
                className="bg-muted"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="checkOutTime">وقت الانصراف</Label>
              <Input
                id="checkOutTime"
                type="time"
                value={checkInOutData.time}
                onChange={(e) => setCheckInOutData({ ...checkInOutData, time: e.target.value })}
                required
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsCheckOutDialogOpen(false)}>
                إلغاء
              </Button>
              <Button type="submit" className="bg-primary hover:bg-primary/90">
                تسجيل انصراف
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedRecord ? 'تعديل سجل الحضور' : 'إضافة سجل حضور'}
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
                  <Label htmlFor="checkOut">وقت الانصراف (اختياري)</Label>
                  <Input
                    id="checkOut"
                    type="time"
                    value={formData.checkOut}
                    onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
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
                {selectedRecord ? 'تحديث' : 'إضافة'}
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
