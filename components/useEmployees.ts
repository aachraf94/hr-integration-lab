"use client";

import { useCallback, useEffect, useState } from "react";

export interface EmployeeRow {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  departmentId: string;
  departmentName: string | null;
  location: string;
  contractType: string;
  hireDate: string;
  status: "active" | "terminated";
  terminationDate: string | null;
}

export function useEmployees() {
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const reload = useCallback(async () => {
    const r = await fetch("/api/rest/employees", { cache: "no-store" });
    const j = await r.json();
    setEmployees(j.data);
  }, []);
  useEffect(() => {
    reload();
    const h = () => reload();
    window.addEventListener("hr-data-changed", h);
    return () => window.removeEventListener("hr-data-changed", h);
  }, [reload]);
  return { employees, reload };
}

export const notifyDataChanged = () => window.dispatchEvent(new Event("hr-data-changed"));
