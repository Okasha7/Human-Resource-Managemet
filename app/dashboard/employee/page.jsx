"use client";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const now = new Date();
const currentMonth = now.getMonth();
const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const toDate = (d) => new Date(d);
const countDaysInclusive = (start, end) =>
  Math.floor((toDate(end) - toDate(start)) / (1000 * 60 * 60 * 24)) + 1;
const isApproved = (lv) =>
  (lv?.status || "").toUpperCase() === "APPROVED" ||
  (lv?.status || "").toUpperCase() === "ACCEPTED";
const isSameYear = (d, year) => new Date(d).getFullYear() === year;
const overlapDaysInclusive = (startA, endA, startB, endB) => {
  const sA = toDate(startA);
  const eA = toDate(endA);
  const sB = toDate(endB);
  const eB = toDate(endB);
  const start = sA > sB ? sA : sB;
  const end = eA < eB ? eA : eB;
  if (end < start) return 0;
  return Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
};
const calculateHoursWorked = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  try {
    const baseDate = "2000/01/01";
    const start = new Date(`${baseDate} ${checkIn}`);
    const end = new Date(`${baseDate} ${checkOut}`);
    if (end < start) {
      end.setDate(end.getDate() + 1);
    }
    if (isNaN(start) || isNaN(end)) return 0;
    const diffMs = end - start;
    const hours = diffMs / (1000 * 60 * 60);
    return hours > 0 ? parseFloat(hours.toFixed(2)) : 0;
  } catch {
    return 0;
  }
};

export default function EmployeeDashboardPage() {
  const [employeeData, setEmployeeData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      const fetchOptions = { credentials: "include" };

      const fetchData = async (url, name) => {
        const res = await fetch(url, fetchOptions);
        if (!res.ok) {
          console.error(`Error fetching ${name}: Status ${res.status}`);
          if (name === "profile") {
            throw new Error(
              `Failed to fetch ${name} data (Status: ${res.status}).`
            );
          }
          return null;
        }
        return res.json();
      };

      const profileData = await fetchData("/api/employees/profile", "profile");
      if (!profileData) {
        throw new Error("Employee profile data is missing or inaccessible.");
      }

      const userId = profileData.id;
      if (!userId) {
        throw new Error("Employee ID is missing from profile data.");
      }

      const [leavesData, salarySlip, attendanceData] = await Promise.all([
        fetchData("/api/leaves", "leaves"),
        fetchData("/api/salary-slip", "salary"),
        fetchData(`/api/attendance/history?userId=${userId}`, "attendance"),
      ]);

      const profile = profileData;
      const leaves = Array.isArray(leavesData)
        ? leavesData
        : leavesData?.leaveRequests || [];
      const allAttendanceRecords = Array.isArray(attendanceData)
        ? attendanceData
        : attendanceData?.records || [];

      const TOTAL_LEAVE_DAYS = 18;
      const year = now.getFullYear();

      const approvedThisYear = leaves.filter(
        (lv) =>
          isApproved(lv) &&
          (isSameYear(lv.startDate, year) || isSameYear(lv.endDate, year))
      );
      const takenDays = approvedThisYear.reduce(
        (sum, lv) => sum + countDaysInclusive(lv.startDate, lv.endDate),
        0
      );
      const remainingDays = Math.max(TOTAL_LEAVE_DAYS - takenDays, 0);
      const monthly = months.map((name, idx) => {
        const monthStart = new Date(year, idx, 1);
        const monthEnd = new Date(year, idx + 1, 0);
        const days = leaves
          .filter(isApproved)
          .reduce(
            (sum, lv) =>
              sum +
              overlapDaysInclusive(
                lv.startDate,
                lv.endDate,
                monthStart,
                monthEnd
              ),
            0
          );
        return { name, days };
      });

      const processedAttendance = allAttendanceRecords
        .map((att) => ({
          ...att,
          date: toDate(att.date),
          hours: calculateHoursWorked(att.checkIn, att.checkOut),
        }))
        .sort((a, b) => b.date.getTime() - a.date.getTime());

      const recentAttendance = processedAttendance.slice(0, 5);

      const currentMonthAttendance = processedAttendance.filter(
        (att) => att.date.getMonth() === currentMonth
      );

      const totalHoursThisMonth = currentMonthAttendance.reduce(
        (sum, att) => sum + att.hours,
        0
      );
      const daysPresentThisMonth = new Set(
        currentMonthAttendance.map((att) => format(att.date, "yyyy-MM-dd"))
      ).size;

      const mapped = {
        name:
          `${profile?.profile?.firstName ?? ""} ${
            profile?.profile?.lastName ?? ""
          }`.trim() ||
          profile?.email ||
          "Employee",
        leaves: {
          taken: takenDays,
          remaining: remainingDays,
          total: TOTAL_LEAVE_DAYS,
          requests: leaves,
          monthly,
        },
        salary: {
          amount:
            salarySlip?.netSalary != null
              ? `Rs.${Number(salarySlip.netSalary).toLocaleString()}`
              : "-",
          latestSlipDate:
            salarySlip?.paymentPeriod ||
            (salarySlip?.createdAt
              ? format(toDate(salarySlip.createdAt), "MMM dd, yyyy")
              : "-"),
        },
        attendance: {
          daysPresentThisMonth: daysPresentThisMonth,
          totalHoursThisMonth: totalHoursThisMonth.toFixed(1),
          recent: recentAttendance,
        },
      };

      setEmployeeData(mapped);
    } catch (e) {
      console.error("Dashboard Fetch Error:", e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground">
        <div className="h-10 w-10 border-4 border-t-4 border-blue-500 border-opacity-25 rounded-full animate-spin">
          <div className="h-full w-full border-t-4 border-blue-500 rounded-full animate-spin-reverse" />
        </div>
        <p className="mt-4 text-lg">Loading dashboard data...</p>
      </div>
    );
  }

  if (error) return <p className="p-6 text-red-500">Error: {error}</p>;
  if (!employeeData) return <p className="p-6">No dashboard data found.</p>;

  const leaveData = [
    { name: "Taken", value: employeeData.leaves.taken },
    { name: "Remaining", value: employeeData.leaves.remaining },
  ];
  const COLORS = ["#f87171", "#3b82f6"];

  return (
    <>
      <div className="min-h-screen bg-background p-6">
        <div className="flex flex-col py-5 text-center lg:flex-row lg:justify-between lg:items-center lg:text-left">
          <h1 className="text-4xl font-bold">Welcome, {employeeData.name}!</h1>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Leave Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {employeeData.leaves.remaining} of {employeeData.leaves.total}{" "}
                days
              </div>
              <p className="text-xs text-muted-foreground">
                {employeeData.leaves.taken} days taken this year
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Latest Salary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {employeeData.salary.amount}
              </div>
              <p className="text-xs text-muted-foreground">
                Last slip: {employeeData.salary.latestSlipDate}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Days Present
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {employeeData.attendance.daysPresentThisMonth} days
              </div>
              <p className="text-xs text-muted-foreground">
                {months[currentMonth]}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Hours</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {employeeData.attendance.totalHoursThisMonth} hrs
              </div>
              <p className="text-xs text-muted-foreground">
                {months[currentMonth]}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 mt-8 md:grid-cols-3">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Leave Balance</CardTitle>
            </CardHeader>
            <CardContent>
              <div style={{ width: "100%", height: 250 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={leaveData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {leaveData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg md:col-span-2">
            <CardHeader>
              <CardTitle>Recent Attendance</CardTitle>
              <CardDescription>
                Your last {employeeData.attendance.recent.length} check-ins and
                check-outs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Check-In</TableHead>
                    <TableHead>Check-Out</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employeeData.attendance.recent.length > 0 ? (
                    employeeData.attendance.recent.map((att, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">
                          {format(att.date, "MMM dd, yyyy")}
                        </TableCell>
                        <TableCell>{att.checkIn || "N/A"}</TableCell>
                        <TableCell>{att.checkOut || "N/A"}</TableCell>
                        <TableCell className="text-right">
                          {att.hours > 0 ? `${att.hours}h` : "N/A"}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="text-center text-muted-foreground"
                      >
                        No recent attendance records found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 mt-8">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Monthly Leave Taken</CardTitle>
              <CardDescription>
                Approved leave days per month this year
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div style={{ width: "100%", height: 250 }}>
                <ResponsiveContainer>
                  <BarChart data={employeeData.leaves.monthly}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="days" fill="#3b82f6" name="Days Taken" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
