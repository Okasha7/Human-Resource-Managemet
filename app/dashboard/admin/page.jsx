"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const LoadingSpinner = ({ size = 4 }) => (
  <div
    className={`h-${size} w-${size} border-2 border-gray-400 border-t-2 border-t-white rounded-full animate-spin`}
  ></div>
);

export default function DashboardPage() {
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [loading, setLoading] = useState(true);
  const fullName = (u) =>
    `${u?.profile?.firstName ?? ""} ${u?.profile?.lastName ?? ""}`.trim();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [empRes, leavesRes, payRes] = await Promise.all([
          fetch("/api/employees"),
          fetch("/api/leaves"),
          fetch("/api/payroll"),
        ]);

        // Parse all responses concurrently
        const [emp, lv, pr] = await Promise.all([
          empRes.ok ? empRes.json() : [],
          leavesRes.ok ? leavesRes.json() : [],
          payRes.ok ? payRes.json() : [],
        ]);

        const leavesData = lv.leaveRequests || lv;
        const payrollData = pr.payrollRecords || pr;

        setEmployees(Array.isArray(emp) ? emp : []);
        setLeaves(Array.isArray(leavesData) ? leavesData : []);
        setPayroll(Array.isArray(payrollData) ? payrollData : []);
      } catch (e) {
        console.error("Error loading data:", e);
        setEmployees([]);
        setLeaves([]);
        setPayroll([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const pendingLeaves = leaves.filter((l) => {
    const status = (l?.status || "").toUpperCase();
    return status !== "APPROVED" && status !== "REJECTED";
  });

  const pendingPayroll = payroll.filter((p) => {
    const status = (p?.payroll?.status || "").toUpperCase();
    return status === "PENDING";
  });

  const renderTable = (title, headers, data, renderRow) => (
    <div className="bg-dark-card p-6 rounded-xl shadow-lg border border-dark-border">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-dark-text">{title}</h2>
        <button className="text-gray-400 hover:text-gray-200"></button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-10">
          <LoadingSpinner size={6} />
          <p className="ml-3 text-gray-400">Loading {title.toLowerCase()}...</p>
        </div>
      ) : data.length === 0 ? (
        <p className="text-gray-400 py-10">
          No {title.toLowerCase()} records found.
        </p>
      ) : (
        <div className="w-full h-96 overflow-y-auto overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-dark-bg border-b border-dark-border sticky top-0">
              <tr>
                {headers.map((header) => (
                  <th
                    key={header}
                    scope="col"
                    className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-dark-card divide-y divide-dark-border">
              {data.map(renderRow)}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div className="bg-dark-bg p-6 text-center md:text-start min-h-screen w-full font-sans text-dark-text">
      <h1 className="text-4xl font-bold mt-5 lg:mt-3 mb-8">Admin Dashboard</h1>
      <div className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="bg-primary-blue text-white rounded-lg p-4 shadow-md flex flex-col justify-center items-center">
            <h3 className="text-xl md:text-2xl font-bold">
              {loading ? <LoadingSpinner size={6} /> : employees.length}
            </h3>
            <p className="text-sm">Total Employees</p>
          </div>
          <div className="bg-accent-yellow text-black rounded-lg p-4 shadow-md flex flex-col justify-center items-center">
            <h3 className="text-xl md:text-2xl font-bold">
              {loading ? <LoadingSpinner size={6} /> : pendingLeaves.length}
            </h3>
            <p className="text-sm">Pending Leaves</p>
          </div>
          <div className="bg-status-paid text-white rounded-lg p-4 shadow-md flex flex-col justify-center items-center">
            <h3 className="text-xl md:text-2xl font-bold">
              {loading ? <LoadingSpinner size={6} /> : pendingPayroll.length}
            </h3>
            <p className="text-sm">Pending Payroll</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderTable(
            "Leave Requests",
            ["Employee", "Leave Type", "Start Date", "Status"],
            loading ? [] : leaves,
            (row) => (
              <tr key={row.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <h4 className="font-medium">
                    {fullName(row.employee) || row.employee?.email}
                  </h4>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <p className="text-sm text-gray-300 capitalize">
                    {row.leaveType}
                  </p>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                  {new Date(row.startDate).toISOString().slice(0, 10)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      String(row.status).toUpperCase() !== "APPROVED" &&
                      String(row.status).toUpperCase() !== "REJECTED"
                        ? "bg-status-pending"
                        : "bg-status-paid"
                    } text-white`}
                  >
                    {row.status}
                  </span>
                </td>
              </tr>
            )
          )}

          {renderTable(
            "Employees",
            ["Name", "Role", "Department", "Status"],
            loading ? [] : employees,
            (row) => (
              <tr key={row.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <h4 className="font-medium">{fullName(row) || row.email}</h4>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <p className="text-sm text-gray-300">{row.role}</p>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-gray-300">
                    {row?.profile?.department?.name ?? "-"}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      String(row.status).toUpperCase() === "ACTIVE"
                        ? "bg-status-paid"
                        : "bg-status-pending"
                    } text-white`}
                  >
                    {row.status}
                  </span>
                </td>
              </tr>
            )
          )}

          {renderTable(
            "Payroll",
            ["Employee", "Period", "Amount", "Status"],

            loading ? [] : payroll.filter((p) => p.payroll),
            (row) => (
              <tr key={row.id}>
                <td className="px-6 py-4 whitespace-nowrap">
                  <h4 className="font-medium">{fullName(row) || row.email}</h4>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <p className="text-sm text-gray-300">
                    {row.payroll?.paymentPeriod ?? "-"}
                  </p>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <p className="text-sm text-gray-300">
                    {row.payroll?.netSalary != null
                      ? `Rs.${Number(row.payroll.netSalary).toLocaleString()}`
                      : "-"}
                  </p>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                      String(row.payroll?.status).toUpperCase() === "PAID"
                        ? "bg-status-paid"
                        : "bg-status-pending"
                    } text-white`}
                  >
                    {row.payroll?.status ?? "-"}
                  </span>
                </td>
              </tr>
            )
          )}
        </div>
      </div>
    </div>
  );
}
