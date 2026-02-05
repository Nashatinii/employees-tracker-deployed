import { useLocalStorage } from './useLocalStorage';
import { AttendanceRecord } from '@/types';
import { useCallback } from 'react';

const STORAGE_KEY = 'payroll_attendance';

export function useAttendance() {
  const [attendance, setAttendance] = useLocalStorage<AttendanceRecord[]>(STORAGE_KEY, []);

  const addAttendance = useCallback((record: Omit<AttendanceRecord, 'id'>) => {
    const newRecord: AttendanceRecord = {
      ...record,
      id: crypto.randomUUID(),
    };
    setAttendance((prev) => [...prev, newRecord]);
    return newRecord;
  }, [setAttendance]);

  const updateAttendance = useCallback((id: string, updates: Partial<Omit<AttendanceRecord, 'id'>>) => {
    setAttendance((prev) =>
      prev.map((rec) => (rec.id === id ? { ...rec, ...updates } : rec))
    );
  }, [setAttendance]);

  const deleteAttendance = useCallback((id: string) => {
    setAttendance((prev) => prev.filter((rec) => rec.id !== id));
  }, [setAttendance]);

  const getEmployeeAttendance = useCallback((employeeId: string, month?: string) => {
    return attendance.filter(
      (rec) => rec.employeeId === employeeId && (!month || rec.date.startsWith(month))
    );
  }, [attendance]);

  const getAttendanceByDate = useCallback((date: string) => {
    return attendance.filter((rec) => rec.date === date);
  }, [attendance]);

  const getMonthlyAttendance = useCallback((month: string) => {
    return attendance.filter((rec) => rec.date.startsWith(month));
  }, [attendance]);

  return {
    attendance,
    addAttendance,
    updateAttendance,
    deleteAttendance,
    getEmployeeAttendance,
    getAttendanceByDate,
    getMonthlyAttendance,
  };
}
