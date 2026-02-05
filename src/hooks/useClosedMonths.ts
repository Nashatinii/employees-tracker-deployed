import { useLocalStorage } from './useLocalStorage';
import { useCallback } from 'react';

const STORAGE_KEY = 'payroll_closed_months';

interface ClosedMonth {
  employeeId: string;
  month: string;
}

export function useClosedMonths() {
  const [closedMonths, setClosedMonths] = useLocalStorage<ClosedMonth[]>(STORAGE_KEY, []);

  const closeMonth = useCallback((employeeId: string, month: string) => {
    setClosedMonths((prev) => {
      const exists = prev.some(
        (cm) => cm.employeeId === employeeId && cm.month === month
      );
      if (exists) return prev;
      return [...prev, { employeeId, month }];
    });
  }, [setClosedMonths]);

  const isMonthClosed = useCallback((employeeId: string, month: string) => {
    return closedMonths.some(
      (cm) => cm.employeeId === employeeId && cm.month === month
    );
  }, [closedMonths]);

  const reopenMonth = useCallback((employeeId: string, month: string) => {
    setClosedMonths((prev) =>
      prev.filter((cm) => !(cm.employeeId === employeeId && cm.month === month))
    );
  }, [setClosedMonths]);

  return {
    closedMonths,
    closeMonth,
    isMonthClosed,
    reopenMonth,
  };
}
