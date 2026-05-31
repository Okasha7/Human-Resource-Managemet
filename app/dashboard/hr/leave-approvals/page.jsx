"use client";

import { useState, useEffect } from "react";
import { MdCheckCircle, MdCancel, MdVisibility, MdClose } from "react-icons/md";
import { format } from "date-fns";

const LoadingSpinner = () => (
  <div className="h-5 w-5 border-2 border-gray-400 border-t-2 border-t-white rounded-full animate-spin"></div>
);

const getStatusColor = (status) => {
  switch (status) {
    case "APPROVED":
      return "bg-green-500 text-white";
    case "PENDING_HR_APPROVAL":
    case "PENDING_MANAGER_APPROVAL":
    case "PENDING_ADMIN_APPROVAL":
      return "bg-yellow-500 text-white";
    case "REJECTED":
      return "bg-red-500 text-white";
    default:
      return "bg-gray-700 text-white";
  }
};

export default function HrLeavePage() {
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [selectedLeaveReason, setSelectedLeaveReason] = useState("");
  const [statusUpdating, setStatusUpdating] = useState(null);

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

      const leaveRequestsData = Array.isArray(data) ? data : data.leaveRequests;

      const hrLeaves = leaveRequestsData.filter(
        (leave) =>
          leave.status === "PENDING_MANAGER_APPROVAL" ||
          leave.status === "PENDING_HR_APPROVAL"
      );
      setLeaveRequests(hrLeaves);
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
    const actionKey = id + action;
    setStatusUpdating(actionKey);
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
    return (
      <div className="flex justify-center items-center min-h-screen bg-dark-bg text-dark-text">
        <div className="flex flex-col items-center">
          <div className="h-10 w-10 border-4 border-gray-600 border-t-4 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="mt-4 text-lg">Loading leave requests...</p>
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
      <main className="max-w-7xl mx-auto w-full">
        <div className="space-y-8 mt-8 lg:mt-0">
          <h2 className="text-3xl font-bold text-center md:text-left text-white">
            Leave Requests
          </h2>

          <div className="bg-dark-card p-4 sm:p-6 rounded-xl">
            {leaveRequests.length === 0 ? (
              <p className="text-center text-gray-400">
                No leave applications pending your approval.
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
                      {leaveRequests.map((leave, index) => {
                        const isApproving =
                          statusUpdating === leave.id + "approve";
                        const isRejecting =
                          statusUpdating === leave.id + "reject";
                        const isActionDisabled = isApproving || isRejecting;

                        return (
                          <tr
                            key={leave.id}
                            className={`${
                              index % 2 === 0 ? "bg-dark-bg" : "bg-dark-card"
                            } hover:bg-gray-700 transition-colors duration-200`}
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              {leave.employee?.profile?.firstName}{" "}
                              {leave.employee?.profile?.lastName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {leave.employee?.profile?.department?.name ||
                                "N/A"}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {leave.leaveType || "N/A"}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {format(new Date(leave.startDate), "yyyy-MM-dd")}{" "}
                              → {format(new Date(leave.endDate), "yyyy-MM-dd")}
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
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium flex gap-2 items-center">
                              <button
                                onClick={() => handleViewReason(leave.reason)}
                                className="text-primary-blue hover:text-blue-500 disabled:opacity-50"
                                title="View Reason"
                                disabled={isActionDisabled}
                              >
                                <MdVisibility size={20} />
                              </button>

                              {(leave.status === "PENDING_HR_APPROVAL" ||
                                leave.status ===
                                  "PENDING_MANAGER_APPROVAL") && (
                                <>
                                  <button
                                    onClick={() =>
                                      handleStatusChange(leave.id, "approve")
                                    }
                                    className={`p-2 rounded-full text-green-500 hover:bg-gray-700 disabled:opacity-50 flex items-center justify-center`}
                                    title="Approve"
                                    disabled={isActionDisabled}
                                  >
                                    {isApproving ? (
                                      <LoadingSpinner />
                                    ) : (
                                      <MdCheckCircle size={22} />
                                    )}
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleStatusChange(leave.id, "reject")
                                    }
                                    className={`p-2 rounded-full text-red-500 hover:bg-gray-700 disabled:opacity-50 flex items-center justify-center`}
                                    title="Reject"
                                    disabled={isActionDisabled}
                                  >
                                    {isRejecting ? (
                                      <LoadingSpinner />
                                    ) : (
                                      <MdCancel size={22} />
                                    )}
                                  </button>
                                </>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="block lg:hidden">
                  <div className="space-y-4">
                    {leaveRequests.map((leave) => {
                      const isApproving =
                        statusUpdating === leave.id + "approve";
                      const isRejecting =
                        statusUpdating === leave.id + "reject";
                      const isActionDisabled = isApproving || isRejecting;

                      return (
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
                            {format(new Date(leave.startDate), "yyyy-MM-dd")} →{" "}
                            {format(new Date(leave.endDate), "yyyy-MM-dd")}
                          </div>
                          <div className="flex justify-start gap-3 mt-2 items-center">
                            <button
                              onClick={() => handleViewReason(leave.reason)}
                              className="p-2 rounded-full text-primary-blue hover:bg-gray-700 disabled:opacity-50"
                              title="View Reason"
                              disabled={isActionDisabled}
                            >
                              <MdVisibility size={22} />
                            </button>

                            {(leave.status === "PENDING_HR_APPROVAL" ||
                              leave.status === "PENDING_MANAGER_APPROVAL") && (
                              <>
                                <button
                                  onClick={() =>
                                    handleStatusChange(leave.id, "approve")
                                  }
                                  className={`p-2 rounded-full text-green-500 hover:bg-gray-700 disabled:opacity-50 flex items-center justify-center`}
                                  title="Approve"
                                  disabled={isActionDisabled}
                                >
                                  {isApproving ? (
                                    <LoadingSpinner />
                                  ) : (
                                    <MdCheckCircle size={22} />
                                  )}
                                </button>
                                <button
                                  onClick={() =>
                                    handleStatusChange(leave.id, "reject")
                                  }
                                  className={`p-2 rounded-full text-red-500 hover:bg-gray-700 disabled:opacity-50 flex items-center justify-center`}
                                  title="Reject"
                                  disabled={isActionDisabled}
                                >
                                  {isRejecting ? (
                                    <LoadingSpinner />
                                  ) : (
                                    <MdCancel size={22} />
                                  )}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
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
