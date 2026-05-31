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

const LoadingSpinner = () => (
    <div className="h-6 w-6 border-2 border-gray-400 border-t-2 border-t-blue-500 rounded-full animate-spin"></div>
);

const getCurrentTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export default function HrDashboardPage() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeAttendance, setActiveAttendance] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  
  const [currentTime, setCurrentTime] = useState(getCurrentTime());
  const [checkInTime, setCheckInTime] = useState(null);
  const [status, setStatus] = useState("Not Checked In");
  const [late, setLate] = useState(false);
  const [workDuration, setWorkDuration] = useState(0);

  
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

  useEffect(() => {
    if (!userId) {
      return;
    }
    
    
    const fetchMyAttendanceStatus = async () => {
      try {
        const historyRes = await fetch(`/api/attendance/history?userId=${userId}`);
        const historyData = await historyRes.json();
        
        const today = new Date().toISOString().split('T')[0];
        const latestRecord = historyData.find(record => 
          new Date(record.checkInTime).toISOString().split('T')[0] === today && !record.checkOutTime
        );

        if (latestRecord) {
          setCheckInTime(new Date(latestRecord.checkInTime));
          setStatus("Checked In");
          setLate(latestRecord.isLate);
        } else {
          setStatus("Not Checked In");
          setCheckInTime(null);
        }
      } catch (error) {
        console.error("Failed to fetch my attendance data:", error);
      }
    };
    
    
    const loadEmployees = async () => {
      try {
        const res = await fetch('/api/employees');
        if (res.ok) {
          const data = await res.json();
          setEmployees(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error("Error loading employees:", error);
        setEmployees([]);
      }
    };

    
    const fetchActiveAttendance = async () => {
      try {
        const res = await fetch('/api/attendance/active');
        if (res.ok) {
          const data = await res.json();
          setActiveAttendance(data);
        }
      } catch (error) {
        console.error("Error fetching active attendance:", error);
      } finally {
        
        setLoading(false); 
      }
    };

    setLoading(true);
    fetchMyAttendanceStatus();
    loadEmployees();
    fetchActiveAttendance();

    
    const interval = setInterval(fetchActiveAttendance, 15000);

    return () => clearInterval(interval);
  }, [userId]);

  
  const handleCheckIn = async () => {
    setIsSubmitting(true);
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
        
        await fetch('/api/attendance/active').then(r => r.json()).then(setActiveAttendance); 
      } else {
        console.error("Check-in failed:", data.message);
      }
    } catch (error) {
      console.error("Failed to check in:", error);
    } finally {
        setIsSubmitting(false);
    }
};

  const handleCheckOut = async () => {
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/attendance/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();

      if (res.ok) {
        setStatus("Checked Out");
        setCheckInTime(null);
        setWorkDuration(0);
        
        await fetch('/api/attendance/active').then(r => r.json()).then(setActiveAttendance); 
      } else {
        console.error("Check-out failed:", data.message);
      }
    } catch (error) {
      console.error("Failed to check out:", error);
    } finally {
        setIsSubmitting(false);
    }
  };
  
  
  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  };

  
  const fullName = (u) => `${u?.profile?.firstName ?? ''} ${u?.profile?.lastName ?? ''}`.trim() || u?.email || 'Unknown';
  const pendingEmployees = employees.filter(emp => emp.status === 'PENDING_APPROVAL'); 
  const isCheckedIn = (employeeId) => {
    return activeAttendance.some(record => record.userId === employeeId);
  };

  if (loading) {
    return (
        <div className="min-h-screen flex items-center justify-center bg-dark-bg text-white">
            <div className="flex flex-col items-center">
                <LoadingSpinner />
                <p className="mt-4 text-lg">Loading HR dashboard data...</p>
            </div>
        </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-dark-bg text-white p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Attendance</h1>
          <p className="text-gray-400">Manage company-wide employee attendance</p>
        </div>

        
        <div className="bg-gray-800 rounded-lg shadow p-6 mb-8 border border-gray-700">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">My Attendance</h2>
            <FaRegClock className="text-gray-400" />
          </div>
          <div className="flex items-center justify-between space-x-4">
            <div className="flex-1">
              <p className="text-sm text-gray-400">Current Status</p>
              <p className="text-lg font-bold">
                {status}
                {late && status ===  "Checked In" && <span className="text-yellow-500 text-xs font-normal ml-2">(Late)</span>}
              </p>
            </div>
            
            <div>
              <p className="text-sm text-gray-400">Daily Work Time</p>
              <p className="text-lg font-bold text-blue-400">
                {formatDuration(workDuration)}
              </p>
            </div>
            
            {status === "Checked Out" ? (
              <Button disabled className="bg-gray-700 text-gray-500 cursor-not-allowed">Day Ended</Button>
            ) : status === "Checked In" ? (
              <Button 
                onClick={handleCheckOut} 
                className="bg-red-600 hover:bg-red-700 text-white disabled:opacity-50"
                disabled={isSubmitting}
              >
                {isSubmitting ? <LoadingSpinner /> : "Check Out"}
              </Button>
            ) : (
              <Button 
                onClick={handleCheckIn} 
                className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                disabled={isSubmitting}
              >
                {isSubmitting ? <LoadingSpinner /> : "Check In"}
              </Button>
            )}
          </div>
        </div>

        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{employees.length}</div>
              <p className="text-xs text-gray-400">All employees on record</p>
            </CardContent>
          </Card>

          <Card className="bg-gray-800 border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-500">{pendingEmployees.length}</div>
              <p className="text-xs text-gray-400">Users awaiting HR approval</p>
            </CardContent>
          </Card>
          
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Currently Checked-In</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">{activeAttendance.length}</div>
              <p className="text-xs text-gray-400">Employees currently at work</p>
            </CardContent>
          </Card>
        </div>

        
        <Card className="bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle>All Employees</CardTitle>
            <CardDescription>View and monitor the entire workforce's status</CardDescription>
          </CardHeader>
          <CardContent>
            {employees.length === 0 ? (
              <p className="text-gray-400">No employees found</p>
            ) : (
              <div className="w-full overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-700">
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Job Title</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Attendance Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {employees.map((employee) => (
                      <TableRow key={employee.id} className="border-gray-700">
                        <TableCell className="font-medium">{fullName(employee)}</TableCell>
                        <TableCell>{employee.email}</TableCell>
                        <TableCell>{employee.profile?.jobTitle || 'N/A'}</TableCell>
                        <TableCell>{employee.profile?.department?.name || 'N/A'}</TableCell>
                        
                        <TableCell>
                          <Badge 
                            variant="outline"
                            className={
                              employee.status === 'PENDING_APPROVAL'
                                ? 'bg-yellow-500'
                                : isCheckedIn(employee.id) 
                                ? 'bg-green-600' 
                                : 'bg-red-600'
                            }
                          >
                            {employee.status === 'PENDING_APPROVAL' 
                                ? 'Pending Approval' 
                                : isCheckedIn(employee.id) 
                                ? 'Checked In' 
                                : 'Checked Out'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}