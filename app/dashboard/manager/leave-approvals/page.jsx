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

export default function ManagerLeaveApprovalsPage() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const loadLeaves = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/leaves");
      if (res.ok) {
        const data = await res.json();

        const fetchedLeaves = data.leaveRequests || [];
        setLeaves(Array.isArray(fetchedLeaves) ? fetchedLeaves : []);
      } else {
        setLeaves([]);
      }
    } catch (error) {
      console.error("Error loading leaves:", error);
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, []);

  const handleApproval = async (leaveId, action) => {
    setActionLoading(leaveId + action);
    try {
      const res = await fetch(`/api/leaves/${leaveId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });

      if (res.ok) {
        const updatedLeave = await res.json();

        setLeaves((prev) =>
          prev.map((leave) => (leave.id === leaveId ? updatedLeave : leave))
        );
      } else {
        const errorData = await res.json();
        console.error("Error updating leave:", errorData.error);
      }
    } catch (error) {
      console.error(`Error ${action}ing leave:`, error);
    } finally {
      setActionLoading(null);
    }
  };

  const fullName = (u) =>
    `${u?.profile?.firstName ?? ""} ${u?.profile?.lastName ?? ""}`.trim() ||
    u?.email ||
    "Unknown";

  const pendingLeaves = leaves.filter(
    (l) => l.status === "PENDING_MANAGER_APPROVAL"
  );

  const approvedLeaves = leaves.filter((l) => l.status === "APPROVED");
  const rejectedLeaves = leaves.filter((l) => l.status === "REJECTED");

  return (
    <div className="min-h-screen bg-dark-bg text-dark-text p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Leave Approvals</h1>
          <p className="text-gray-400">
            Review and approve leave requests from your team
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-dark-card border-dark-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-400">
                {loading ? (
                  <LoadingSpinner size={6} />
                ) : (
                  pendingLeaves.length
                )}
              </div>
              <p className="text-xs text-gray-400">Awaiting approval</p>
            </CardContent>
          </Card>

          <Card className="bg-dark-card border-dark-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Approved</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-400">
                {loading ? (
                  <LoadingSpinner size={6} />
                ) : (
                  approvedLeaves.length
                )}
              </div>
              <p className="text-xs text-gray-400">This month</p>
            </CardContent>
          </Card>

          <Card className="bg-dark-card border-dark-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Rejected</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-400">
                {loading ? (
                  <LoadingSpinner size={6} />
                ) : (
                  rejectedLeaves.length
                )}
              </div>
              <p className="text-xs text-gray-400">This month</p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-dark-card border-dark-border mb-6">
          <CardHeader>
            <CardTitle>Pending Leave Requests</CardTitle>
            <CardDescription>
              Review and take action on pending requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center py-4">
                <LoadingSpinner size={6} />
                <p className="ml-3">Loading requests...</p>
              </div>
            ) : pendingLeaves.length === 0 ? (
              <p className="text-gray-400">No pending leave requests</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Leave Type</TableHead>
                    <TableHead>Start Date</TableHead>
                    <TableHead>End Date</TableHead>
                    <TableHead>Reason</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pendingLeaves.map((leave) => {
                    const isApproving = actionLoading === leave.id + "approve";
                    const isRejecting = actionLoading === leave.id + "reject";
                    const isActionDisabled = isApproving || isRejecting;

                    return (
                      <TableRow key={leave.id}>
                        <TableCell className="font-medium">
                          {fullName(leave.employee)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{leave.leaveType}</Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(leave.startDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          {new Date(leave.endDate).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">
                          {leave.reason}
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                handleApproval(leave.id, "approve")
                              }
                              className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 flex items-center gap-2"
                              disabled={isActionDisabled}
                            >
                              {isApproving ? <LoadingSpinner /> : "Approve"}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleApproval(leave.id, "reject")
                              }
                              className="border-red-400 text-red-400 hover:bg-red-400 hover:text-white disabled:opacity-50 flex items-center gap-2"
                              disabled={isActionDisabled}
                            >
                              {isRejecting ? <LoadingSpinner /> : "Reject"}
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card className="bg-dark-card border-dark-border">
          <CardHeader>
            <CardTitle>Recent Approvals</CardTitle>
            <CardDescription>
              Recently approved and rejected requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center items-center py-4">
                <LoadingSpinner size={6} />
                <p className="ml-3">Loading history...</p>
              </div>
            ) : [...approvedLeaves, ...rejectedLeaves].length === 0 ? (
              <p className="text-gray-400">No recent approvals</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Employee</TableHead>
                    <TableHead>Leave Type</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...approvedLeaves, ...rejectedLeaves]
                    .sort(
                      (a, b) =>
                        new Date(b.updatedAt) - new Date(a.updatedAt)
                    )
                    .slice(0, 10)
                    .map((leave) => (
                      <TableRow key={leave.id}>
                        <TableCell className="font-medium">
                          {fullName(leave.employee)}
                        </TableCell>
                        <TableCell>{leave.leaveType}</TableCell>
                        <TableCell>
                          {Math.ceil(
                            (new Date(leave.endDate) -
                              new Date(leave.startDate)) /
                              (1000 * 60 * 60 * 24)
                          ) + 1}{" "}
                          days
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              leave.status === "APPROVED"
                                ? "default"
                                : "destructive"
                            }
                            className={
                              leave.status === "APPROVED"
                                ? "bg-green-600"
                                : "bg-red-600"
                            }
                          >
                            {leave.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {new Date(leave.updatedAt).toLocaleDateString()}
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