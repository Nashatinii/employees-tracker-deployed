import { useLocalStorage } from './useLocalStorage';
import { Employee } from '@/types';
import { useCallback } from 'react';

const STORAGE_KEY = 'payroll_employees';

export function useEmployees() {
  const [employees, setEmployees] = useLocalStorage<Employee[]>(STORAGE_KEY, []);

  const addEmployee = useCallback((employee: Omit<Employee, 'id' | 'createdAt'>) => {
    const newEmployee: Employee = {
      ...employee,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setEmployees((prev) => [...prev, newEmployee]);
    return newEmployee;
  }, [setEmployees]);

  const updateEmployee = useCallback((id: string, updates: Partial<Omit<Employee, 'id' | 'createdAt'>>) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === id ? { ...emp, ...updates } : emp))
    );
  }, [setEmployees]);

  const deleteEmployee = useCallback((id: string) => {
    setEmployees((prev) => prev.filter((emp) => emp.id !== id));
  }, [setEmployees]);

  const getEmployee = useCallback((id: string) => {
    return employees.find((emp) => emp.id === id);
  }, [employees]);

  return {
    employees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    getEmployee,
  };
}
