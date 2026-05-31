"use client";

import { useState, useEffect } from "react";
import Head from "next/head";
import { MdEdit, MdDelete, MdClose } from "react-icons/md";
import EmployeeForm from "@/app/components/Employeeform";

const LoadingSpinner = ({ size = "h-5 w-5 border-2" }) => (
  <div
    className={`${size} border-gray-400 border-t-2 border-t-white rounded-full animate-spin`}
  ></div>
);

const staticDepartments = [
  { id: "dev-1", name: "IT" },
  { id: "eng-1", name: "Engineering" },
  { id: "mkt-1", name: "Marketing" },
  { id: "hr-1", name: "Human Resources" },
  { id: "acc-1", name: "Accounting" },
];

export default function ManageEmployeesPageHR() {
  const [employees, setEmployees] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editEmployee, setEditEmployee] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [activeActionId, setActiveActionId] = useState(null);
  const [error, setError] = useState(null);
  const [managers, setManagers] = useState([]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [employeesResponse, managersResponse] = await Promise.all([
        fetch("/api/employees", { credentials: "include" }),
        fetch("/api/employees?role=MANAGER", { credentials: "include" }),
      ]);

      if (!employeesResponse.ok) throw new Error("Failed to fetch employees.");
      if (!managersResponse.ok) throw new Error("Failed to fetch managers.");

      const employeesData = await employeesResponse.json();
      const managersData = await managersResponse.json();

      const formattedEmployees = employeesData.map((emp) => ({
        id: emp.id,
        email: emp.email,
        role: emp.role,
        name: `${emp.profile?.firstName || ""} ${
          emp.profile?.lastName || ""
        }`.trim(),
        department: emp.profile?.department?.name,
        jobTitle: emp.profile?.jobTitle,
        hireDate: emp.profile?.hireDate,
        category: emp.profile?.category,
        gender: emp.profile?.gender,
        managerId: emp.managerId,
      }));

      setEmployees(formattedEmployees);
      setManagers(managersData);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleDelete = async (id) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this employee? This action cannot be undone."
      )
    )
      return;

    setIsActionLoading(true);
    setActiveActionId(id);
    try {
      const response = await fetch(`/api/employees/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to delete employee.");
      }
      fetchData();
    } catch (err) {
      console.error("Delete error:", err);
    } finally {
      setIsActionLoading(false);
      setActiveActionId(null);
    }
  };

  const handleEdit = (employee) => {
    setEditEmployee(employee);
    setIsModalOpen(true);
  };

  const handleSave = async (employeeData) => {
    setIsActionLoading(true);
    setActiveActionId(employeeData.id || "new");

    try {
      let response;
      const isNewEmployee = !employeeData.id;
      const userPassword = isNewEmployee ? "pass123" : undefined;
      const newEmployeeRole = "EMPLOYEE";

      const departmentName = staticDepartments.find(
        (dept) => dept.id === employeeData.departmentId
      )?.name;

      const userObject = {
        email: employeeData.email,
        password: userPassword,
      };

      if (isNewEmployee) {
        userObject.role = newEmployeeRole;
      }

      const body = {
        user: userObject,
        profile: {
          firstName: employeeData.firstName,
          lastName: employeeData.lastName,
          jobTitle: employeeData.jobTitle,
          department: { name: departmentName },
          category: employeeData.jobType,
          hireDate: employeeData.hireDate,
          dob: employeeData.dob,
          gender: employeeData.gender,
          phoneNumber: employeeData.phoneNumber,
          address: employeeData.address,
          city: employeeData.city,
          country: employeeData.country,
          emergencyContact: employeeData.emergencyContact,
          emergencyRelation: employeeData.emergencyRelation,
          contractDuration: employeeData.contractDuration,
        },
        managerId: employeeData.managerId || null,
      };

      if (employeeData.id) {
        response = await fetch(`/api/employees/${employeeData.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          credentials: "include",
        });
      } else {
        response = await fetch("/api/employees", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          credentials: "include",
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save employee.");
      }

      if (isNewEmployee) {
        alert(`New employee created! Temporary Password: pass123`);
      }

      setIsModalOpen(false);
      fetchData();
    } catch (err) {
      console.error("Save error:", err);
    } finally {
      setIsActionLoading(false);
      setActiveActionId(null);
      setEditEmployee(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark-bg text-dark-text">
        <div className="flex flex-col items-center">
          <div className="h-10 w-10 border-4 border-gray-600 border-t-4 border-t-primary-blue rounded-full animate-spin"></div>
          <p className="mt-4 text-lg">Loading employee data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500 bg-dark-bg">
        Error: {error}
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Manage Employees (HR)</title>
      </Head>
      <div className="min-h-screen bg-dark-bg text-dark-text p-6">
        <div className="flex flex-col mt-7 lg:flex-row justify-center gap-3 lg:justify-between items-center mb-6 text-center lg:text-left">
          <h1 className="text-3xl font-bold">Employees </h1>
          <button
            onClick={() => {
              setEditEmployee(null);
              setIsModalOpen(true);
            }}
            className="mt-4 lg:mt-0 bg-primary-blue hover:bg-blue-700 px-4 py-2 rounded-lg text-white disabled:opacity-50 flex items-center justify-center"
            disabled={isActionLoading}
          >
            {isActionLoading && activeActionId === "new" ? (
              <LoadingSpinner />
            ) : (
              "Add Employee"
            )}
          </button>
        </div>

        <div className="hidden lg:block overflow-x-auto">
          <table className="min-w-full divide-y divide-dark-border text-sm">
            <thead className="bg-dark-card">
              <tr>
                <th className="px-6 py-3 text-left">Name</th>
                <th className="px-6 py-3 text-left">Email</th>
                <th className="px-6 py-3 text-left">Department</th>
                <th className="px-6 py-3 text-left">Job Title</th>
                <th className="px-6 py-3 text-left">Hire Date</th>
                <th className="px-6 py-3 text-left">Category</th>
                <th className="px-6 py-3 text-left">Gender</th>
                <th className="px-6 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-border">
              {employees.map((employee, idx) => (
                <tr
                  key={employee.id}
                  className={`${
                    idx % 2 === 0 ? "bg-dark-bg" : "bg-dark-card"
                  } hover:bg-gray-700`}
                >
                  <td className="px-6 py-4">{employee.name}</td>
                  <td className="px-6 py-4">{employee.email}</td>
                  <td className="px-6 py-4">{employee.department}</td>
                  <td className="px-6 py-4">{employee.jobTitle}</td>
                  <td className="px-6 py-4">
                    {employee.hireDate
                      ? new Date(employee.hireDate).toISOString().split("T")[0]
                      : null}
                  </td>
                  <td className="px-6 py-4">{employee.category}</td>
                  <td className="px-6 py-4">{employee.gender}</td>
                  <td className="px-6 py-4 flex items-center space-x-3">
                    <button
                      onClick={() => handleEdit(employee)}
                      className="text-primary-blue hover:text-blue-400 disabled:opacity-50"
                      disabled={isActionLoading}
                      title="Edit Employee"
                    >
                      <MdEdit size={22} />
                    </button>
                    <button
                      onClick={() => handleDelete(employee.id)}
                      className="text-red-500 hover:text-red-400 disabled:opacity-50"
                      disabled={isActionLoading}
                      title="Delete Employee"
                    >
                      {isActionLoading && activeActionId === employee.id ? (
                        <LoadingSpinner size="h-5 w-5 border-2" />
                      ) : (
                        <MdDelete size={22} />
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-4 lg:hidden">
          {employees.map((employee) => (
            <div
              key={employee.id}
              className="bg-dark-card p-6 rounded-lg shadow-md space-y-4 border border-dark-border"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h2 className="text-xl font-bold">{employee.name}</h2>
                  <p className="text-sm text-gray-400">{employee.jobTitle}</p>
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={() => handleEdit(employee)}
                    className="text-primary-blue hover:text-blue-400 disabled:opacity-50"
                    disabled={isActionLoading}
                    title="Edit Employee"
                  >
                    <MdEdit size={22} />
                  </button>
                  <button
                    onClick={() => handleDelete(employee.id)}
                    className="text-red-500 hover:text-red-400 disabled:opacity-50"
                    disabled={isActionLoading}
                    title="Delete Employee"
                  >
                    {isActionLoading && activeActionId === employee.id ? (
                      <LoadingSpinner size="h-5 w-5 border-2" />
                    ) : (
                      <MdDelete size={22} />
                    )}
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-300">
                <div>
                  <span className="font-semibold text-gray-400">Email:</span>{" "}
                  {employee.email}
                </div>
                <div>
                  <span className="font-semibold text-gray-400">
                    Department:
                  </span>{" "}
                  {employee.department}
                </div>
                <div>
                  <span className="font-semibold text-gray-400">
                    Hire Date:
                  </span>{" "}
                  {employee.hireDate
                    ? new Date(employee.hireDate).toISOString().split("T")[0]
                    : null}
                </div>
                <div>
                  <span className="font-semibold text-gray-400">Category:</span>{" "}
                  {employee.category}
                </div>
                <div>
                  <span className="font-semibold text-gray-400">Gender:</span>{" "}
                  {employee.gender}
                </div>
              </div>
            </div>
          ))}
        </div>

        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
            <div className="relative w-full max-w-2xl mx-auto rounded-lg bg-dark-card text-dark-text shadow-lg max-h-[90vh] overflow-y-auto">
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditEmployee(null);
                }}
                className="absolute top-4 right-4 text-gray-400 transition-colors duration-200 hover:text-white"
                disabled={isActionLoading}
              >
                <MdClose size={24} />
              </button>
              <div className="p-6">
                <EmployeeForm
                  employee={editEmployee}
                  managers={managers}
                  disableRoleSelection={true}
                  currentUserRole="HR"
                  onSave={handleSave}
                  isSubmitting={isActionLoading}
                  onCancel={() => {
                    setIsModalOpen(false);
                    setEditEmployee(null);
                  }}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
