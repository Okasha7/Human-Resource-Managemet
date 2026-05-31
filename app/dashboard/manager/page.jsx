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

const CURRENT_MANAGER_ID = 'manager-123'; 

const LoadingSpinner = ({ size = 4 }) => (
  <div
    className={`h-${size} w-${size} border-2 border-gray-400 border-t-2 border-t-white rounded-full animate-spin`}
  ></div>
);

export default function ManagerDashboardPage() {
  const [directReports, setDirectReports] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);

  const fullName = (u) => `${u?.profile?.firstName ?? ''} ${u?.profile?.lastName ?? ''}`.trim() || u?.email || 'Unknown';

  const loadData = async () => {
    try {
      setLoading(true);
      
      const empRes = await fetch(`/api/employees?managerId=${CURRENT_MANAGER_ID}`);
      const leavesRes = await fetch(`/api/leaves?managerId=${CURRENT_MANAGER_ID}&status=PENDING_MANAGER_APPROVAL`);
      
      const empData = empRes.ok ? await empRes.json() : [];
      const leavesData = leavesRes.ok ? await leavesRes.json() : [];
    
      const fetchedLeaves = leavesData.leaveRequests || leavesData;

      setDirectReports(Array.isArray(empData) ? empData : []);
      setLeaves(Array.isArray(fetchedLeaves) ? fetchedLeaves : []);
      
    } catch (e) {
      console.error("Error loading data:", e);
      setDirectReports([]);
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleApproval = async (leaveId, action) => {
    setActionLoading(leaveId + action);
    try {
      const res = await fetch(`/api/leaves/${leaveId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });

      if (res.ok) {
        await loadData();
      } else {
        const errorData = await res.json();
        console.error('Error updating leave:', errorData.error);
      }
    } catch (error) {
      console.error(`Error ${action}ing leave:`, error);
    } finally {
      setActionLoading(null);
    }
  };

  const renderTable = (title, headers, data, renderRow) => (
    <Card className="bg-dark-card border-dark-border">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {title === 'Direct Reports' ? 'View employees reporting directly to you' : 'Leave requests awaiting your approval'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex justify-center items-center py-4">
            <LoadingSpinner size={6} />
            <p className="ml-3 text-gray-400">Loading {title.toLowerCase()}...</p>
          </div>
        ) : data.length === 0 ? (
          <p className="text-gray-400">No {title.toLowerCase().replace(' direct reports', ' direct reports')} found.</p>
        ) : (
          <div className="w-full h-96 overflow-y-auto overflow-x-auto">
            <Table>
              <TableHeader className="bg-dark-bg sticky top-0">
                <TableRow>
                  {headers.map((header) => (
                    <TableHead key={header}>{header}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map(renderRow)}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
  
  const pendingLeaves = leaves.filter(l => l.status === 'PENDING_MANAGER_APPROVAL'); 

  return (
    <div className="min-h-screen bg-dark-bg text-dark-text p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Manager Dashboard</h1>
          <p className="text-gray-400">Review your team's details and approve pending leave requests.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="bg-dark-card border-dark-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Direct Reports</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {loading ? <LoadingSpinner size={6} /> : directReports.length}
              </div>
              <p className="text-xs text-gray-400">Employees assigned to you</p>
            </CardContent>
          </Card>

          <Card className="bg-dark-card border-dark-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {loading ? <LoadingSpinner size={6} /> : pendingLeaves.length}
              </div>
              <p className="text-xs text-gray-400">Awaiting your action</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderTable(
            'Direct Reports',
            ['Name', 'Role', 'Department', 'Status'],
            directReports,
            (employee) => (
              <TableRow key={employee.id}>
                <TableCell className="font-medium">
                  {fullName(employee)}
                </TableCell>
                <TableCell>{employee.role}</TableCell>
                <TableCell>
                  <p className="text-sm text-gray-300">
                    {employee.profile?.department?.name ?? '-'}
                  </p>
                </TableCell>
                <TableCell>
                  <Badge variant={'default'}>
                    {employee.status || 'Active'}
                  </Badge>
                </TableCell>
              </TableRow>
            )
          )}

          {renderTable(
            'Pending Leave Approvals',
            ['Employee', 'Leave Type', 'Start Date', 'End Date', 'Actions'],
            pendingLeaves,
            (leave) => {
              const isApproving = actionLoading === leave.id + 'approve';
              const isRejecting = actionLoading === leave.id + 'reject';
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
                  <TableCell>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        onClick={() => handleApproval(leave.id, 'approve')}
                        className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 flex items-center gap-2"
                        disabled={isActionDisabled}
                      >
                        {isApproving ? <LoadingSpinner /> : 'Approve'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleApproval(leave.id, 'reject')}
                        className="border-red-400 text-red-400 hover:bg-red-400 hover:text-white disabled:opacity-50 flex items-center gap-2"
                        disabled={isActionDisabled}
                      >
                        {isRejecting ? <LoadingSpinner /> : 'Reject'}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
}