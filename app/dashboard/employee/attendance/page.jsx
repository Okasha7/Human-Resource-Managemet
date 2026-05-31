"use client";
import { useEffect, useState } from "react";
import { FaRegClock, FaRegCalendarAlt } from "react-icons/fa";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const LoadingSpinner = ({ size = 4 }) => (
  <div
    className={`h-${size} w-${size} border-2 border-gray-400 border-t-2 border-t-white rounded-full animate-spin`}
  ></div>
);

const getCurrentTime = () =>
  new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
const getCurrentDate = () =>
  new Date().toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

const formatTimeDisplay = (date) =>
  date
    ? date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      })
    : "--";

export default function AttendancePage() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const [currentTime, setCurrentTime] = useState(getCurrentTime());
  const [checkInTime, setCheckInTime] = useState(null);
  const [checkOutDisplayTime, setCheckOutDisplayTime] = useState(null);
  const [status, setStatus] = useState("Not Checked In");
  const [late, setLate] = useState(false);
  const [dailyHours, setDailyHours] = useState({});
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);
  // NEW STATE: To hold the final total duration after check-out
  const [finalWorkDuration, setFinalWorkDuration] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(getCurrentTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!userId) return;

    const fetchAttendanceData = async () => {
      try {
        const historyRes = await fetch(
          `/api/attendance/history?userId=${userId}`
        );
        const historyData = await historyRes.json();

        const hoursByDate = historyData.reduce((acc, record) => {
          if (record.checkOutTime) {
            const date = new Date(record.checkInTime)
              .toISOString()
              .split("T")[0];
            const durationInHours = record.totalDuration / 3600;
            acc[date] = durationInHours.toFixed(2);
          }
          return acc;
        }, {});
        setDailyHours(hoursByDate);

        const today = new Date().toISOString().split("T")[0];
        const latestRecord = historyData
          .filter(
            (record) =>
              new Date(record.checkInTime).toISOString().split("T")[0] === today
          )
          .sort((a, b) => new Date(b.checkInTime) - new Date(a.checkInTime))[0];
        if (latestRecord) {
          setCheckInTime(new Date(latestRecord.checkInTime));
          setLate(latestRecord.isLate);

          if (!latestRecord.checkOutTime) {
            setStatus("Checked In");
            setCheckOutDisplayTime(null);
            setFinalWorkDuration(0);
          } else {
            setStatus("Checked Out");
            setCheckOutDisplayTime(new Date(latestRecord.checkOutTime));
            setFinalWorkDuration(latestRecord.totalDuration);
          }
        } else {
          setStatus("Not Checked In");
          setCheckInTime(null);
          setLate(false);
          setCheckOutDisplayTime(null);
          setFinalWorkDuration(0);
        }
      } catch (error) {
        console.error("Failed to fetch initial attendance data:", error);
        setStatus("Not Checked In");
        setCheckInTime(null);
        setLate(false);
        setCheckOutDisplayTime(null);
        setFinalWorkDuration(0);
      }
    };

    fetchAttendanceData();
  }, [userId, refreshTrigger]);

  const handleCheckIn = async () => {
    setActionLoading(true);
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
        setCheckOutDisplayTime(null);
        setFinalWorkDuration(0);
      } else if (res.status === 409) {
        setStatus("Checked In");

        const historyRes = await fetch(
          `/api/attendance/history?userId=${userId}`
        );
        const history = await historyRes.json();
        const today = new Date().toISOString().split("T")[0];
        const todayRecord = history.find(
          (r) =>
            new Date(r.checkInTime).toISOString().split("T")[0] === today &&
            !r.checkOutTime
        );
        if (todayRecord) {
          setCheckInTime(new Date(todayRecord.checkInTime));
          setLate(todayRecord.isLate);
          setCheckOutDisplayTime(null);
          setFinalWorkDuration(0);
        }
      } else {
        console.error("Check-in failed:", data.message);
      }
    } catch (error) {
      console.error("Failed to check in:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      const res = await fetch("/api/attendance/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();

      if (res.ok) {
        setStatus("Checked Out");
        const coTime = new Date(data.checkOutTime);
        setCheckOutDisplayTime(coTime);
        setFinalWorkDuration(data.totalDuration);

        const newDailyHours = { ...dailyHours };
        const date = coTime.toISOString().split("T")[0];
        const durationInHours = data.totalDuration / 3600;
        newDailyHours[date] = durationInHours.toFixed(2);
        setDailyHours(newDailyHours);
        setCheckInTime(null);
        setRefreshTrigger((prev) => prev + 1);
      } else {
        console.error("Check-out failed:", data.message);
      }
    } catch (error) {
      console.error("Failed to check out:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDuration = (seconds) => {
    const absSeconds = Math.abs(seconds);
    const hours = Math.floor(absSeconds / 3600);
    const minutes = Math.floor((absSeconds % 3600) / 60);
    const remainingSeconds = absSeconds % 60;
    return `${hours}h ${minutes}m ${remainingSeconds}s`;
  };

  const workDuration =
    status === "Checked In" && checkInTime
      ? Math.floor((Date.now() - new Date(checkInTime).getTime()) / 1000)
      : finalWorkDuration;

  return (
    <div className="min-h-screen bg-dark-bg text-white p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-1">Attendance</h1>
            <div className="text-gray-400">{getCurrentDate()}</div>
          </div>
          <div className="flex items-center space-x-4 mt-4 md:mt-0">
            <span className="text-lg font-mono text-gray-400">
              {currentTime}
            </span>
            {status === "Checked Out" ? (
              <Button
                disabled
                className="bg-gray-700 text-gray-500 cursor-not-allowed"
              >
                Day Ended
              </Button>
            ) : status === "Checked In" ? (
              <Button
                onClick={handleCheckOut}
                className="bg-red-600 hover:bg-red-700 text-white flex items-center gap-2"
                disabled={actionLoading}
              >
                {actionLoading ? <LoadingSpinner /> : "Check Out"}
              </Button>
            ) : (
              <Button
                onClick={handleCheckIn}
                className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
                disabled={actionLoading}
              >
                {actionLoading ? <LoadingSpinner /> : "Check In"}
              </Button>
            )}
          </div>
        </div>

        <Card className="bg-gray-800 rounded-lg shadow p-6 mb-10 border border-gray-700">
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              <span>My Attendance</span>
              <FaRegClock className="text-gray-400" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4">
              <div className="flex-1">
                <p className="text-sm text-gray-400">Current Status</p>
                <p className="text-lg font-bold">
                  {status}
                  {late && status === "Checked In" && (
                    <span className="text-yellow-500 text-xs font-normal ml-2">
                      (Late)
                    </span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-400">
                  {status === "Checked Out"
                    ? "Total Hours Worked"
                    : "Daily Work Time"}
                </p>
                <p className="text-lg font-bold text-blue-400">
                  {formatDuration(workDuration)}
                </p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 text-gray-400">
              <div className="text-sm">
                <p>Check In:</p>
                <p className="font-medium text-white">
                  {formatTimeDisplay(checkInTime)}
                </p>
              </div>
              <div className="text-sm">
                <p>Check Out:</p>
                <p className="font-medium text-white">
                  {formatTimeDisplay(checkOutDisplayTime)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-800 rounded-lg shadow p-6 border border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Attendance Calendar</span>
              <FaRegCalendarAlt className="text-gray-400" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AttendanceCalendar />
          </CardContent>
        </Card>
      </div>
    </div>
  );

  function AttendanceCalendar() {
    const realToday = new Date();
    const [month, setMonth] = useState(realToday.getMonth());
    const [year, setYear] = useState(realToday.getFullYear());

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let d = 1; d <= daysInMonth; d++) days.push(d);

    const goPrevMonth = () => {
      setMonth((m) => {
        if (m === 0) {
          setYear((y) => y - 1);
          return 11;
        }
        return m - 1;
      });
    };

    const goNextMonth = () => {
      setMonth((m) => {
        if (m === 11) {
          setYear((y) => y + 1);
          return 0;
        }
        return m + 1;
      });
    };

    return (
      <div className="w-full">
        <div className="flex items-center justify-between mb-4 text-gray-400">
          <Button
            onClick={goPrevMonth}
            className="text-gray-400 hover:text-white"
          >
            {"<"}
          </Button>
          <div className="font-semibold text-center text-white">
            {new Date(year, month, 1).toLocaleString("default", {
              month: "long",
            })}{" "}
            {year}
          </div>
          <Button
            onClick={goNextMonth}
            className="text-gray-400 hover:text-white"
          >
            {">"}
          </Button>
        </div>
        <div className="grid grid-cols-7 gap-2 text-xs text-center">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
            <div key={d} className="font-bold text-gray-400 p-2">
              {d}
            </div>
          ))}
          {days.map((d, i) => (
            <div
              key={i}
              className={`group relative p-4 rounded-lg flex flex-col items-center justify-center cursor-pointer
                ${
                  d &&
                  d === realToday.getDate() &&
                  month === realToday.getMonth() &&
                  year === realToday.getFullYear()
                    ? "border-2 border-blue-600"
                    : "border border-transparent"
                }
              `}
            >
              <span
                className={`font-semibold ${
                  d &&
                  d === realToday.getDate() &&
                  month === realToday.getMonth() &&
                  year === realToday.getFullYear()
                    ? "text-blue-400"
                    : "text-gray-300"
                }`}
              >
                {d ? d : ""}
              </span>
              {d &&
                dailyHours[
                  new Date(year, month, d).toISOString().split("T")[0]
                ] && (
                  <span className="text-xs text-blue-400 mt-1 z-10">
                    {
                      dailyHours[
                        new Date(year, month, d).toISOString().split("T")[0]
                      ]
                    }
                    h
                  </span>
                )}
              {d && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-28 p-2 bg-gray-900 border border-gray-600 rounded-md text-center text-xs text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                  Hours:{" "}
                  {dailyHours[
                    new Date(year, month, d).toISOString().split("T")[0]
                  ] || "0.00"}
                  h
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }
}
