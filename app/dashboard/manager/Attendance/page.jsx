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
import { useSession } from "next-auth/react";
import { FaRegClock } from "react-icons/fa";

// Helper: current time
const getCurrentTime = () =>
  new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export default function ManagerDashboardPage() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeAttendance, setActiveAttendance] = useState([]);

  // Manager's own attendance state
  const [currentTime, setCurrentTime] = useState(getCurrentTime());
  const [checkInTime, setCheckInTime] = useState(null);
  const [status, setStatus] = useState("Not Checked In");
  const [late, setLate] = useState(false);
  const [workDuration, setWorkDuration] = useState(0);
  const [lastTotalHours, setLastTotalHours] = useState(null);

  // Timer for current time and work duration
  useEffect(() => {
    const timeUpdater = setInterval(() => {
      setCurrentTime(getCurrentTime());
    }, 1000);

    const durationUpdater = setInterval(() => {
      if (status === "Checked In" && checkInTime) {
        const durationInSeconds = Math.floor(
          (Date.now() - checkInTime.getTime()) / 1000
        );
        setWorkDuration(durationInSeconds);
      }
    }, 1000);

    return () => {
      clearInterval(timeUpdater);
      clearInterval(durationUpdater);
    };
  }, [status, checkInTime]);

  // Effect to load initial data
  useEffect(() => {
    if (!userId) {
      return;
    }

    const fetchAllData = async () => {
      // Fetch manager’s own attendance
      try {
        const res = await fetch(`/api/attendance/history?userId=${userId}`);
        const data = await res.json();
        const today = new Date().toISOString().split("T")[0];

        const todayRecord = data.find(
          (rec) =>
            new Date(rec.checkInTime).toISOString().split("T")[0] === today &&
            !rec.checkOutTime
        );

        if (todayRecord) {
          setCheckInTime(new Date(todayRecord.checkInTime));
          setStatus("Checked In");
          setLate(todayRecord.isLate);
        } else {
          setCheckInTime(null);
          setStatus("Not Checked In");
        }
      } catch (err) {
        console.error("Failed to fetch my attendance:", err);
      }

      // Fetch manager’s employees
      try {
        setLoading(true);
        const res = await fetch("/api/employees?scope=manager");
        if (res.ok) {
          const data = await res.json();
          setEmployees(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error("Failed to load employees:", err);
      } finally {
        setLoading(false);
      }

      // Fetch active attendance
      try {
        const res = await fetch("/api/attendance/active");
        if (res.ok) {
          const data = await res.json();
          setActiveAttendance(data);
        }
      } catch (err) {
        console.error("Failed to fetch active attendance:", err);
      }
    };

    fetchAllData();

    // Set up polling for active attendance
    const interval = setInterval(() => {
      fetch("/api/attendance/active")
        .then((res) => res.json())
        .then((data) => setActiveAttendance(data))
        .catch((err) => console.error("Polling failed:", err));
    }, 15000);

    return () => clearInterval(interval);
  }, [userId]);

  // Handler for manager's own check-in
  const handleCheckIn = async () => {
    try {
      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (res.ok) {
        setCheckInTime(new Date(data.checkInTime));
        setStatus("Checked In");
        setLate(data.isLate);
        setLastTotalHours(null); // Clear previous total on check-in
      } else if (res.status === 409) {
        // Handle the case where the user is already checked in
        setStatus("Checked In");
        // Re-fetch to get the existing check-in time and start the timer
        const historyRes = await fetch(`/api/attendance/history?userId=${userId}`);
        const historyData = await historyRes.json();
        const today = new Date().toISOString().split("T")[0];
        const existingRecord = historyData.find(
          (rec) => new Date(rec.checkInTime).toISOString().split("T")[0] === today && !rec.checkOutTime
        );
        if (existingRecord) {
          setCheckInTime(new Date(existingRecord.checkInTime));
          setLate(existingRecord.isLate);
        }
      } else {
        console.error("Check-in failed:", data.message);
      }
    } catch (err) {
      console.error("Error checking in:", err);
    }
  };

  // Handler for manager's own check-out
  const handleCheckOut = async () => {
    try {
      const res = await fetch("/api/attendance/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (res.ok) {
        const totalDuration = data.totalDuration;
        setCheckInTime(null);
        setStatus("Checked Out");
        setWorkDuration(0);
        setLastTotalHours(formatDuration(totalDuration));
      }
    } catch (err) {
      console.error("Error checking out:", err);
    }
  };

  // Helper for formatting duration
  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  };

  
  const isCheckedIn = (employeeId) =>
    activeAttendance.some((rec) => rec.user.id === employeeId);
  const fullName = (u) =>
    `${u?.profile?.firstName ?? ""} ${u?.profile?.lastName ?? ""}`.trim() ||
    u?.email ||
    "Unknown";

  return (
    <div className="min-h-screen bg-dark-bg text-dark-text p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-4">Attendance</h1>
        <p className="text-gray-400 mb-8">
          Manage your direct reports’ attendance and information
        </p>

        
        <div className="bg-gray-800 rounded-lg shadow p-6 mb-8 border border-gray-700">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">My Attendance</h2>
            <FaRegClock className="text-gray-400" />
          </div>
          <div className="flex items-center justify-between space-x-4">
            <div>
              <p className="text-sm text-gray-400">Status</p>
              <p className="text-lg font-bold">
                {status}
                {late && status === "Checked In" && (
                  <span className="text-yellow-500 text-xs ml-2">(Late)</span>
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-400">
                {status === "Checked Out" ? "Total Work Time" : "Daily Work Time"}
              </p>
              <p className="text-lg font-bold text-blue-400">
                {status === "Checked Out" ? lastTotalHours : formatDuration(workDuration)}
              </p>
            </div>
            {status === "Checked In" ? (
              <Button onClick={handleCheckOut} className="bg-red-600">
                Check Out
              </Button>
            ) : status === "Checked Out" ? (
              <Button disabled className="bg-gray-700">
                Day Ended
              </Button>
            ) : (
              <Button onClick={handleCheckIn} className="bg-blue-600">
                Check In
              </Button>
            )}
          </div>
        </div>

        
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle>My Employees</CardTitle>
            <CardDescription>Direct reports you manage</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p>Loading...</p>
            ) : employees.length === 0 ? (
              <p>No employees found.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-700">
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Attendance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {employees.map((emp) => (
                    <TableRow key={emp.id} className="border-gray-700">
                      <TableCell>{fullName(emp)}</TableCell>
                      <TableCell>{emp.email}</TableCell>
                      <TableCell>{emp.profile?.jobTitle || "N/A"}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            isCheckedIn(emp.id) ? "bg-green-600" : "bg-red-600"
                          }
                        >
                          {isCheckedIn(emp.id) ? "Checked In" : "Checked Out"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}