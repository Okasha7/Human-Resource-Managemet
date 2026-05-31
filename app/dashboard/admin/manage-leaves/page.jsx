"use client";

import { useState, useEffect } from "react";
import Head from "next/head";
import { MdCheckCircle, MdCancel, MdVisibility, MdClose } from "react-icons/md";
import { format } from "date-fns";

const getStatusColor = (status) => {
  switch (status) {
    case "APPROVED":
      return "bg-green-500 text-white";
    case "PENDING_HR_APPROVAL":
    case "PENDING_MANAGER_APPROVAL":
    case "PENDING_ADMIN_APPROVAL":
      return "bg-yellow-500 text-white";
    case "REJECTED":g
      return "bg-red-500 text-white";
    default:
      return "bg-gray-700 text-white";
  }
};

export default function LeaveSummaryPage() {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [selectedLeaveReason, setSelectedLeaveReason] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(null);
  const [userRole, setUserRole] = useState(null); 

  const fetchLeaveRequests = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/leaves", { credentials: "include" });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch leave requests.");
      }
      const data = await response.json();
      
      const fetchedLeaves = data.leaveRequests || [];
      
      const leavesForAdmin = fetchedLeaves.filter(
        (leave) =>
          leave.status === "PENDING_MANAGER_APPROVAL" ||
          leave.status === "PENDING_HR_APPROVAL" ||
          leave.status === "PENDING_ADMIN_APPROVAL"
      );

      setLeaveRequests(leavesForAdmin);
      setUserRole(data.userRole);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  const handleStatusChange = async (id, action) => {
    setStatusUpdating(id + action);
    try {
      const response = await fetch(`/api/leaves/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to update leave status.");
      }

      await fetchLeaveRequests();
    } catch (err) {
      console.error(err);
    } finally {
      setStatusUpdating(null);
    }
  };

  const handleViewReason = (reason) => {
    setSelectedLeaveReason(reason);
    setShowReasonModal(true);
  };

  if (isLoading) {
    // --- 💥 UPDATED LOADING BLOCK WITH SPINNER 💥 ---
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-bg">
        <div className="flex flex-col items-center">
          {/* Spinner: large, thick border, spinning with primary blue color */}
          <div className="h-12 w-12 border-4 border-gray-600 border-t-4 border-t-primary-blue rounded-full animate-spin"></div>
          <p className="mt-4 text-lg text-dark-text">Loading leave requests...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex justify-center items-center min-h-screen text-red-500 bg-dark-bg">
        Error: {error}
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 w-full bg-dark-bg min-h-screen text-dark-text">
      <Head>
        <title>Leave Management</title>
      </Head>
      <main className="max-w-7xl mx-auto w-full">
        <div className="space-y-8 mt-8 lg:mt-0">
          <h2 className="text-3xl font-bold text-center md:text-left text-white">
          Leave Management
          </h2>

          <div className="bg-dark-card p-4 sm:p-6 rounded-xl">
            {leaveRequests.length === 0 ? (
              <p className="text-center text-gray-400">
                No leave applications found.
              </p>
            ) : (
              <>
                <div className="hidden lg:block overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-dark-card text-dark-text border-b border-dark-border">
                      <tr>
                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wide">
                          Employee
                        </th>
                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wide">
                          Department
                        </th>
                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wide">
                          Leave Type
                        </th>
                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wide">
                          Dates
                        </th>
                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wide">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left font-semibold uppercase tracking-wide">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-border">
                      {leaveRequests.map((leave, index) => (
                        <tr
                          key={leave.id}
                          className={`${
                            index % 2 === 0
                              ? "bg-dark-bg"
                              : "bg-dark-card"
                          } hover:bg-gray-700 transition-colors duration-200`}
                        >
                          <td className="px-6 py-4 whitespace-nowrap">
                            {leave.employee?.profile?.firstName}{" "}
                            {leave.employee?.profile?.lastName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {leave.employee?.profile?.department?.name || "N/A"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {leave.leaveType || "N/A"}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {format(
                              new Date(leave.startDate),
                              "yyyy-MM-dd"
                            )}{" "}
                            →{" "}
                            {format(
                              new Date(leave.endDate),
                              "yyyy-MM-dd"
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                                leave.status
                              )}`}
                            >
                              {leave.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium flex gap-2">
                            <button
                              onClick={() => handleViewReason(leave.reason)}
                              className="text-primary-blue hover:text-blue-500"
                              title="View Reason"
                            >
                              <MdVisibility size={20} />
                            </button>
                            {(leave.status === "PENDING_MANAGER_APPROVAL" ||
                              leave.status === "PENDING_HR_APPROVAL" ||
                              leave.status === "PENDING_ADMIN_APPROVAL") && (
                              <>
                                <button
                                  onClick={() =>
                                    handleStatusChange(leave.id, "approve")
                                  }
                                  className={`text-green-500 hover:text-green-400 ${
                                    statusUpdating === leave.id + "approve"
                                      ? "opacity-50 pointer-events-none"
                                      : ""
                                  }`}
                                  title="Approve"
                                  disabled={
                                    statusUpdating === leave.id + "approve"
                                  }
                                >
                                  <MdCheckCircle size={20} />
                                </button>
                                <button
                                  onClick={() =>
                                    handleStatusChange(leave.id, "reject")
                                  }
                                  className={`text-red-500 hover:text-red-400 ${
                                    statusUpdating === leave.id + "reject"
                                      ? "opacity-50 pointer-events-none"
                                      : ""
                                  }`}
                                  title="Reject"
                                  disabled={
                                    statusUpdating === leave.id + "reject"
                                  }
                                >
                                  <MdCancel size={20} />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="block lg:hidden">
                  <div className="space-y-4">
                    {leaveRequests.map((leave) => (
                      <div
                        key={leave.id}
                        className="rounded-xl border border-dark-border bg-dark-card p-4 flex flex-col gap-2 shadow-sm"
                      >
                        <div className="flex justify-between items-center w-full">
                          <div className="text-lg font-semibold text-dark-text">
                            {leave.employee?.profile?.firstName}{" "}
                            {leave.employee?.profile?.lastName}
                          </div>
                          <span
                            className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(
                              leave.status
                            )}`}
                          >
                            {leave.status}
                          </span>
                        </div>
                        <div className="text-sm text-gray-300">
                          <span className="font-medium text-gray-200">
                            Department:
                          </span>{" "}
                          {leave.employee?.profile?.department?.name || "N/A"}
                        </div>
                        <div className="text-sm text-gray-300">
                          <span className="font-medium text-gray-200">
                            Leave Type:
                          </span>{" "}
                          {leave.leaveType || "N/A"}
                        </div>
                        <div className="text-sm text-gray-300">
                          <span className="font-medium text-gray-200">
                            Dates:
                          </span>{" "}
                          {format(
                            new Date(leave.startDate),
                            "yyyy-MM-dd"
                          )}{" "}
                          →{" "}
                          {format(
                            new Date(leave.endDate),
                            "yyyy-MM-dd"
                          )}
                        </div>
                        <div className="flex justify-start gap-3 mt-2">
                          <button
                            onClick={() => handleViewReason(leave.reason)}
                            className="p-2 rounded-full text-primary-blue hover:bg-gray-700"
                            title="View Reason"
                          >
                            <MdVisibility size={22} />
                          </button>
                          {(leave.status === "PENDING_MANAGER_APPROVAL" ||
                            leave.status === "PENDING_HR_APPROVAL" ||
                            leave.status === "PENDING_ADMIN_APPROVAL") && (
                            <>
                              <button
                                onClick={() =>
                                  handleStatusChange(leave.id, "approve")
                                }
                                className={`p-2 rounded-full text-green-500 hover:bg-gray-700 ${
                                  statusUpdating === leave.id + "approve"
                                    ? "opacity-50 pointer-events-none"
                                    : ""
                                }`}
                                title="Approve"
                              >
                                <MdCheckCircle size={22} />
                              </button>
                              <button
                                onClick={() =>
                                  handleStatusChange(leave.id, "reject")
                                }
                                className={`p-2 rounded-full text-red-500 hover:bg-gray-700 ${
                                  statusUpdating === leave.id + "reject"
                                    ? "opacity-50 pointer-events-none"
                                    : ""
                                }`}
                                title="Reject"
                              >
                                <MdCancel size={22} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {showReasonModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-dark-card text-dark-text rounded-xl p-6 w-full max-w-md shadow-lg relative">
            <button
              onClick={() => setShowReasonModal(false)}
              className="absolute top-2 right-2 text-gray-400 hover:text-white"
            >
              <MdClose size={24} />
            </button>
            <h2 className="text-xl font-bold mb-4">Leave Reason</h2>
            <p className="text-gray-300">{selectedLeaveReason}</p>
          </div>
        </div>
      )}
    </div>
  );
}