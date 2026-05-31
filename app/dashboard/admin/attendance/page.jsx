"use client";
import { useEffect, useState, useCallback } from "react";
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
import { useRouter } from "next/navigation";

const formatDuration = (seconds) => {
  if (seconds === null || seconds === undefined) return '0h 0m 0s';
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return `${hours}h ${minutes}m ${remainingSeconds}s`;
};

const LoadingSpinner = ({ size = 'w-6 h-6' }) => (
    <div className={`${size} border-2 border-gray-400 border-t-2 border-t-blue-500 rounded-full animate-spin`}></div>
);


export default function AdminDashboardPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const userId = session?.user?.id;
  const userRole = session?.user?.role;
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  
  
  const [activeUserIds, setActiveUserIds] = useState(new Set()); 
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  const [checkInTime, setCheckInTime] = useState(null);
  const [userStatus, setUserStatus] = useState("Not Checked In");
  const [late, setLate] = useState(false);
  const [workDuration, setWorkDuration] = useState(0);
  const [lastTotalHours, setLastTotalHours] = useState(null);
  
  const loadEmployeesAndAttendance = useCallback(async () => {
    setLoading(true);
    try {
      let empUrl = '/api/employees';
      if (userRole === 'MANAGER' && userId) {
          empUrl += `?managerId=${userId}`;
      }
      

      const [empRes, activeRes] = await Promise.all([
        fetch(empUrl),
        fetch('/api/attendance/active')
      ]);
      
      const empData = empRes.ok ? await empRes.json() : [];
      const activeData = activeRes.ok ? await activeRes.json() : [];


      const activeIds = new Set(activeData.map(record => record.userId));
      setActiveUserIds(activeIds);


      const employeesWithStatus = Array.isArray(empData) ? empData.map(emp => ({
          ...emp,
          attendanceStatus: activeIds.has(emp.id) ? 'Checked In' : 'Checked Out'
      })) : [];

      setEmployees(employeesWithStatus);
      
    } catch (error) {
      console.error("Error loading dashboard data:", error);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  }, [userId, userRole]);

  useEffect(() => {
      if (sessionStatus === 'loading') return;
      if (sessionStatus === 'unauthenticated') {
          router.push('/login');
          return;
      }
      if (userRole && !['ADMIN', 'HR', 'MANAGER'].includes(userRole)) {
          router.push('/dashboard/employee');
      }
  }, [sessionStatus, userRole, router]);


  // 1. DEDICATED EFFECT FOR DATA LOADING AND CURRENT TIME
  useEffect(() => {
    if (!userId || !userRole || sessionStatus !== 'authenticated') {
      return;
    }

    // Interval for CURRENT TIME
    const timeUpdater = setInterval(() => setCurrentTime(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })), 1000);
    
    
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
          setUserStatus("Checked In");
          setLate(latestRecord.isLate);
          const initialDuration = Math.floor((Date.now() - new Date(latestRecord.checkInTime).getTime()) / 1000);
          setWorkDuration(initialDuration);
        } else {
           const yesterdayRecord = historyData.find(
            record => new Date(record.checkOutTime || 0).toISOString().split('T')[0] !== today && record.checkOutTime
          );
          if (yesterdayRecord?.totalDuration) {
             setLastTotalHours(formatDuration(yesterdayRecord.totalDuration));
          }
          setUserStatus("Not Checked In");
          setCheckInTime(null);
          setWorkDuration(0);
        }
      } catch (error) {
        console.error("Failed to fetch my attendance data:", error);
      }
    };

   
    fetchMyAttendanceStatus();
    loadEmployeesAndAttendance();

    return () => {
        clearInterval(timeUpdater);
    };
  }, [userId, userRole, sessionStatus, loadEmployeesAndAttendance]);
  
  
  // 2. DEDICATED EFFECT FOR WORK DURATION TIMER (Fixes the timer issue)
  useEffect(() => {
    let durationUpdater;
    
    if (userStatus === "Checked In" && checkInTime) {
      // Start the interval only when checked in
      durationUpdater = setInterval(() => {
          const durationInSeconds = Math.floor((Date.now() - checkInTime.getTime()) / 1000);
          setWorkDuration(durationInSeconds);
      }, 1000);
    } else {
      // Set duration to 0 when not checked in
      setWorkDuration(0);
    }
    
    // Cleanup runs when component unmounts OR when dependencies change
    return () => {
        if (durationUpdater) {
            clearInterval(durationUpdater);
        }
    };
    // Re-run this effect whenever checkInTime or userStatus changes
  }, [checkInTime, userStatus]); 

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
        setUserStatus("Checked In");
        setLate(data.isLate);
        setWorkDuration(0);
        setLastTotalHours(null); 
        loadEmployeesAndAttendance(); 
      } else if (res.status === 409) {
          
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
        const totalDuration = data.totalDuration;
        setUserStatus("Checked Out");
        setCheckInTime(null);
        setWorkDuration(0);
        setLastTotalHours(formatDuration(totalDuration));

        loadEmployeesAndAttendance();
      } else {
        console.error("Check-out failed:", data.message);
      }
    } catch (error) {
      console.error("Failed to check out:", error);
    } finally {
        setIsSubmitting(false);
    }
  };
  
  
  const handleCheckOutUser = async (employeeId) => {
    if (!window.confirm("Are you sure you want to force check out this user?")) {
      return;
    }
    
    try {
      const res = await fetch("/api/attendance/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: employeeId }),
      });

      if (res.ok) {

        setEmployees(prev => prev.map(emp => 
            emp.id === employeeId ? { ...emp, attendanceStatus: 'Checked Out' } : emp
        ));

        setActiveUserIds(prev => {
            const newSet = new Set(prev);
            newSet.delete(employeeId);
            return newSet;
        });
        console.log(`Successfully checked out user with ID: ${employeeId}`);
      } else {
        const data = await res.json();
        console.error("Check-out failed:", data.message);
      }
    } catch (error) {
      console.error("Failed to check out user:", error);
    }
  };


  
  const fullName = (u) => `${u?.profile?.firstName ?? ''} ${u?.profile?.lastName ?? ''}`.trim() || u?.email || 'N/A';
  
  if (sessionStatus === 'loading') {
      return (
        <div className="min-h-screen flex items-center justify-center bg-dark-bg text-dark-text">
            <div className="flex flex-col items-center">
                <LoadingSpinner size="w-8 h-8" />
                <p className="mt-4 text-lg text-gray-400">Authenticating...</p>
            </div>
        </div>
      );
  }
  
  if (!['ADMIN', 'HR', 'MANAGER'].includes(userRole)) {
      return null;
  }
  
  return (
    <div className="min-h-screen bg-dark-bg text-dark-text px-4 pb-4 sm:p-6"> 
      <div className="max-w-7xl mx-auto">
        
        <div className="pt-4 sm:pt-0 mb-6 sm:mb-8 text-center sm:text-left">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">Attendance </h1>
         
        </div>
        
        <div className="bg-dark-card rounded-lg shadow p-4 sm:p-6 mb-6 sm:mb-8 border border-dark-border">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold">My Attendance ({currentTime})</h2>
            <FaRegClock className="text-gray-400" />
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between space-y-4 sm:space-y-0 sm:space-x-4">
            
            <div className="text-center sm:text-left">
              <p className="text-sm text-gray-400">Current Status</p>
              <p className="text-lg font-bold">
                {userStatus}
                {late && userStatus === "Checked In" && <span className="text-accent-yellow text-xs font-normal ml-2">(Late)</span>}
              </p>
            </div>
            
            <div className="text-center sm:text-left">
              <p className="text-sm text-gray-400 whitespace-nowrap">
                  {userStatus === "Checked Out" && lastTotalHours ? "Previous Total Time" : "Daily Work Time"}
              </p>
              <p className="text-lg font-bold text-primary-blue">
                  {userStatus === "Checked Out" ? (lastTotalHours || "0h 0m 0s") : formatDuration(workDuration)}
              </p>
            </div>

            <div className="w-full sm:w-auto mt-2 sm:mt-0">
                {userStatus === "Checked Out" ? (
                  <Button disabled className="w-full bg-gray-700 text-gray-500 cursor-not-allowed">Day Ended</Button>
                ) : userStatus === "Checked In" ? (
                  <Button 
                    onClick={handleCheckOut} 
                    size="sm" 
                    className="w-full h-8 text-sm sm:h-10 sm:text-base bg-red-600 hover:bg-red-700 text-white" 
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? <LoadingSpinner size="w-4 h-4" /> : "Check Out"}
                  </Button>
                ) : (
                  <Button 
                    onClick={handleCheckIn} 
                    size="sm" 
                    className="w-full h-8 text-sm sm:h-10 sm:text-base bg-blue-600 hover:bg-blue-700 text-white" 
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? <LoadingSpinner size="w-4 h-4" /> : "Check In"}
                  </Button>
                )}
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="bg-dark-card border-dark-border text-center sm:text-left">
            <CardHeader className="space-y-0 pb-2 text-center sm:text-left">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{loading ? <LoadingSpinner /> : employees.length}</div>
              <p className="text-xs text-gray-400">
                  {userRole === 'MANAGER' ? 'Your direct reports' : 'All registered users'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-dark-card border-dark-border text-center sm:text-left">
            <CardHeader className="space-y-0 pb-2 text-center sm:text-left">
              <CardTitle className="text-sm font-medium">Currently Checked-In</CardTitle>
            </CardHeader>
            <CardContent>
              
              <div className="text-2xl font-bold text-green-400">{loading ? <LoadingSpinner /> : activeUserIds.size}</div>
              <p className="text-xs text-gray-400">Users currently at work</p>
            </CardContent>
          </Card>
        </div>

        
        <Card className="bg-dark-card border-dark-border">
          <CardHeader className="text-center sm:text-left">
            <CardTitle>All Users</CardTitle>
            <CardDescription>View and manage all users in the system</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <LoadingSpinner />
                <p className="text-gray-400 ml-4">Loading user list...</p>
              </div>
            ) : employees.length === 0 ? (
              <p className="text-gray-400 text-center">No users found</p>
            ) : (
              <div className="w-full overflow-x-auto">
                <div className="max-h-[50vh] overflow-y-auto">
                    <Table className="min-w-[600px] sm:min-w-full">
                      <TableHeader className="sticky top-0 bg-dark-card z-10">
                        <TableRow>
                          <TableHead className="whitespace-nowrap px-4">Name</TableHead>
                          <TableHead className="hidden sm:table-cell whitespace-nowrap px-4">Email</TableHead>
                          <TableHead className="whitespace-nowrap hidden xs:table-cell px-4">Role</TableHead>
                          <TableHead className="hidden md:table-cell whitespace-nowrap px-4">Job Title</TableHead>
                          <TableHead className="whitespace-nowrap px-4">Status</TableHead>
                          <TableHead className="whitespace-nowrap px-4">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {employees.map((employee) => (
                          <TableRow key={employee.id}>
                            <TableCell className="font-medium whitespace-nowrap px-4 py-3">{fullName(employee)}</TableCell>
                            <TableCell className="text-xs hidden sm:table-cell whitespace-nowrap px-4 py-3">{employee.email}</TableCell>
                            <TableCell className="whitespace-nowrap hidden xs:table-cell px-4 py-3"><Badge>{employee.role}</Badge></TableCell>
                            <TableCell className="hidden md:table-cell whitespace-nowrap px-4 py-3">{employee.profile?.jobTitle || 'N/A'}</TableCell>
                            <TableCell className="whitespace-nowrap px-4 py-3">
                              <Badge 
                                variant="outline"
                                className={employee.attendanceStatus === 'Checked In' ? 'bg-green-600 hover:bg-green-600/80' : 'bg-red-600 hover:bg-red-600/80'}
                              >
                                {employee.attendanceStatus === 'Checked In' ? 'Checked In' : 'Checked Out'}
                              </Badge>
                            </TableCell>
                            <TableCell className="whitespace-nowrap px-4 py-3">
                              <div className="flex space-x-2">
                                
                                {['ADMIN', 'HR'].includes(userRole) && employee.attendanceStatus === 'Checked In' && (
                                  <Button 
                                    size="sm" 
                                    variant="destructive"
                                    onClick={() => handleCheckOutUser(employee.id)}
                                  >
                                    Check Out
                                  </Button>
                                )}
                                
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}