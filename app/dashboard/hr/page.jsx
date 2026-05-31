"use client";

import { useEffect, useState } from "react";
import { MdOutlineCheckCircle, MdOutlineCancel } from "react-icons/md";

const LoadingSpinner = ({ size = "h-6 w-6" }) => (
  <div
    className={`${size} border-2 border-gray-400 border-t-2 border-t-blue-500 rounded-full animate-spin`}
  ></div>
);

export default function DashboardPage() {
  const [employees, setEmployees] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingLeaveId, setProcessingLeaveId] = useState(null);

  const fullName = (u) =>
    `${u?.profile?.firstName ?? ""} ${u?.profile?.lastName ?? ""}`.trim();

  const load = async () => {
    try {
      setLoading(true);
      const [empRes, leavesRes, payRes] = await Promise.all([
        fetch("/api/employees"),
        fetch("/api/leaves"),
        fetch("/api/payroll"),
      ]);
      const [emp, lv, pr] = await Promise.all([
        empRes.ok ? empRes.json() : [],
        leavesRes.ok ? leavesRes.json() : [],
        payRes.ok ? payRes.json() : [],
      ]);
      setEmployees(Array.isArray(emp) ? emp : []);
      setLeaves(Array.isArray(lv) ? lv : []);
      setPayroll(Array.isArray(pr) ? pr : []);
    } catch (e) {
      setEmployees([]);
      setLeaves([]);
      setPayroll([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleLeaveAction = async (leaveId, action) => {
    setProcessingLeaveId(leaveId);
    try {
      const endpoint = `/api/leaves/${action}`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leaveId }),
      });

      if (res.ok) {
        const newStatus = action === "approve" ? "Approved" : "Rejected";
        setLeaves((prevLeaves) =>
          prevLeaves.map((leave) =>
            leave.id === leaveId ? { ...leave, status: newStatus } : leave
          )
        );
      } else {
        // Handle API errors here
        console.error(`Failed to ${action} leave.`);
      }
    } catch (error) {
      console.error(`Network error during ${action}:`, error);
    } finally {
      setProcessingLeaveId(null);
    }
  };

  const getStatusClasses = (status) => {
    const s = String(status || "").toUpperCase();
    if (s === "PENDING" || s === "SEND_MANAGER_APPROVAL")
      return "bg-yellow-600";
    if (s === "APPROVED" || s === "PAID") return "bg-green-600";
    if (s === "REJECTED" || s === "DENIED") return "bg-red-600";
    return "bg-gray-500";
  };

  const renderTable = (title, headers, data, renderRow) => (
    <div className="bg-dark-card p-4 sm:p-6 rounded-xl shadow-lg border border-gray-700">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-100">{title}</h2>
        <button className="text-gray-400 hover:text-gray-200"></button>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <div className="flex justify-center items-center h-40">
            <LoadingSpinner size="h-8 w-8 border-4" />
          </div>
        ) : data.length === 0 ? (
          <p className="text-gray-400 text-center py-8">No data available.</p>
        ) : (
          <table className="min-w-full">
            <thead className="bg-gray-900 border-b border-gray-700">
              <tr>
                {headers.map((header) => (
                  <th
                    key={header}
                    scope="col"
                    className="px-3 sm:px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-dark-card divide-y divide-gray-700">
              {data.map(renderRow)}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  if (
    loading &&
    employees.length === 0 &&
    leaves.length === 0 &&
    payroll.length === 0
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-bg">
        <div className="flex flex-col items-center">
          <LoadingSpinner size="h-12 w-12 border-4" />
          <p className="mt-4 text-lg text-gray-400">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dark-bg p-4 sm:p-6 text-center md:text-start min-h-screen w-full font-sans text-gray-100">
      <h1 className="text-3xl sm:text-4xl font-bold mt-5 lg:mt-3 mb-8">
        HR Dashboard
      </h1>
      <div className="space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-primary-blue text-white rounded-xl p-5 shadow-lg flex flex-col justify-center items-center">
            <h3 className="text-2xl font-bold">{employees.length}</h3>
            <p className="text-sm">Total Employees</p>
          </div>

          <div className="bg-accent-yellow text-black rounded-xl p-5 shadow-lg flex flex-col justify-center items-center">
            <h3 className="text-2xl font-bold">
              {
                leaves.filter(
                  (l) => (l.status || "").toUpperCase() === "PENDING"
                ).length
              }
            </h3>
            <p className="text-sm">Pending Leaves</p>
          </div>

          <div className="bg-status-paid text-white rounded-xl p-5 shadow-lg flex flex-col justify-center items-center">
            <h3 className="text-2xl font-bold">
              {
                payroll.filter(
                  (p) => (p.payroll?.status || "").toUpperCase() === "PENDING"
                ).length
              }
            </h3>
            <p className="text-sm">Pending Payroll</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderTable(
            "Leave Requests",
            ["Employee", "Leave Type", "Start Date", "Status", "Actions"],
            leaves,
            (row) => {
              const currentStatus = row.status.toUpperCase();
              const isActionable =
                currentStatus === "PENDING" ||
                currentStatus === "SEND_MANAGER_APPROVAL";

              return (
                <tr key={row.id}>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <h4 className="font-medium">
                      {fullName(row.employee) || row.employee?.email}
                    </h4>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <p className="text-sm text-gray-300 capitalize">
                      {row.leaveType}
                    </p>
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {new Date(row.startDate).toISOString().slice(0, 10)}
                  </td>
                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getStatusClasses(
                        row.status
                      )} text-white`}
                    >
                      {row.status}
                    </span>
                  </td>

                  <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                    {isActionable ? (
                      processingLeaveId === row.id ? (
                        <LoadingSpinner size="h-6 w-6 border-2" />
                      ) : (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleLeaveAction(row.id, "approve")}
                            className="p-1.5 sm:p-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                            title="Approve"
                          >
                            <MdOutlineCheckCircle size={20} />
                          </button>
                          <button
                            onClick={() => handleLeaveAction(row.id, "reject")}
                            className="p-1.5 sm:p-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                            title="Reject"
                          >
                            <MdOutlineCancel size={20} />
                          </button>
                        </div>
                      )
                    ) : (
                      <span className="text-gray-400 text-sm">Actioned</span>
                    )}
                  </td>
                </tr>
              );
            }
          )}

          {renderTable(
            "Employees",
            ["Name", "Role", "Department", "Status"],
            employees,
            (row) => (
              <tr key={row.id}>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <h4 className="font-medium">{fullName(row) || row.email}</h4>
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <p className="text-sm text-gray-300 capitalize">{row.role}</p>
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <span className="text-sm text-gray-300">
                    {row?.profile?.department?.name ?? "-"}
                  </span>
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getStatusClasses(
                      row.status
                    )} text-white`}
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
            payroll.filter((p) => p.payroll),
            (row) => (
              <tr key={row.id}>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <h4 className="font-medium">{fullName(row) || row.email}</h4>
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <p className="text-sm text-gray-300">
                    {row.payroll?.paymentPeriod ?? "-"}
                  </p>
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <p className="text-sm text-gray-300">
                    {row.payroll?.netSalary != null
                      ? `Rs.${Number(row.payroll.netSalary).toLocaleString()}`
                      : "-"}
                  </p>
                </td>
                <td className="px-3 sm:px-6 py-4 whitespace-nowrap">
                  <span
                    className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${getStatusClasses(
                      row.payroll?.status
                    )} text-white`}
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
