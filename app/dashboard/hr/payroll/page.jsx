"use client";
import { useState, useEffect } from "react";
import { MdOutlinePaid, MdSearch, MdEdit, MdDelete } from "react-icons/md";
import { FaFileCsv, FaPlus } from "react-icons/fa";

const LoadingSpinner = () => (
  <div className="h-5 w-5 border-2 border-gray-400 border-t-2 border-t-white rounded-full animate-spin"></div>
);

const exportToCSV = (data, filename = "payroll.csv") => {
  const headers = [
    "Employee",
    "Department",
    "Job Title",
    "Base Salary",
    "Net Pay",
    "Status",
  ];
  const rows = data.map((emp) => [
    `${emp?.profile?.firstName} ${emp?.profile?.lastName}`,
    emp?.profile?.department?.name || "N/A",
    emp?.profile?.jobTitle || "N/A",
    emp.payroll?.basicSalary || "N/A",
    emp.payroll?.netSalary || "N/A",
    emp.payroll?.status || "N/A",
  ]);
  let csvContent =
    "data:text/csv;charset=utf-8," +
    [headers, ...rows].map((e) => e.join(",")).join("\n");

  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csvContent));
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export default function PayrollPage() {
  const [search, setSearch] = useState("");
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingPayrollId, setEditingPayrollId] = useState(null);
  const [formData, setFormData] = useState({
    userId: "",
    basicSalary: 0,
    hra: 0,
    medical: 0,
    conveyance: 0,
    providentFund: 0,
    incomeTax: 0,
    paymentPeriod: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/payroll");
      if (!res.ok) {
        setEmployees([]);
        return;
      }
      const data = await res.json();
      setEmployees(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error("Failed to load employees for payroll", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const filteredData = employees.filter((emp) =>
    `${emp?.profile?.firstName ?? ""} ${emp?.profile?.lastName ?? ""}`
      .trim()
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleSave = async () => {
    try {
      setSubmitting(true);
      const endpoint = editingPayrollId
        ? `/api/payroll/${editingPayrollId}`
        : "/api/payroll";
      const method = editingPayrollId ? "PUT" : "POST";

      const dataToSend = editingPayrollId
        ? { ...formData, id: editingPayrollId }
        : formData;

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dataToSend),
      });

      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to save payroll");
        return;
      }
    } catch (e) {
      console.error("Failed to save payroll", e);
      alert("An error occurred. Please check the console.");
    } finally {
      setSubmitting(false);
      setShowForm(false);
      setEditingPayrollId(null);
      setFormData({
        userId: "",
        basicSalary: 0,
        hra: 0,
        medical: 0,
        conveyance: 0,
        providentFund: 0,
        incomeTax: 0,
        paymentPeriod: "",
      });
      fetchEmployees();
    }
  };

  const handleEdit = (emp) => {
    if (!emp.payroll) return;
    setEditingPayrollId(emp.payroll.id);
    setFormData({
      userId: emp.id,
      basicSalary: emp.payroll.basicSalary,
      hra: emp.payroll.hra,
      medical: emp.payroll.medical,
      conveyance: emp.payroll.conveyance,
      providentFund: emp.payroll.providentFund,
      incomeTax: emp.payroll.incomeTax,
      paymentPeriod: emp.payroll.paymentPeriod,
    });
    setShowForm(true);
  };

  const handleDelete = async (payrollId) => {
    if (confirm("Are you sure you want to delete this payroll record?")) {
      setDeletingId(payrollId);
      try {
        const res = await fetch(`/api/payroll/${payrollId}`, {
          method: "DELETE",
        });

        if (!res.ok) {
          const err = await res.json();
          alert(err.error || "Failed to delete payroll");
          return;
        }

        fetchEmployees();
      } catch (e) {
        console.error("Failed to delete payroll", e);
        alert("An error occurred. Please check the console.");
      } finally {
        setDeletingId(null);
      }
    }
  };

  const handleUpdateStatus = async (payrollId, newStatus) => {
    setUpdatingStatusId(payrollId);
    try {
      const res = await fetch(`/api/payroll/${payrollId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to update status");
        return;
      }
      fetchEmployees();
    } catch (e) {
      console.error("Failed to update status", e);
      alert("An error occurred. Please check the console.");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="h-10 w-10 border-4 border-gray-600 border-t-4 border-t-primary-blue rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 w-full bg-dark-bg min-h-screen text-dark-text">
      <div className="flex flex-col mt-8 md:flex-row md:items-center md:justify-between mb-6 gap-3 text-center md:text-left">
        <h1 className="text-4xl font-bold mb-2">Payroll</h1>
        <div className="flex gap-3 justify-center md:justify-end">
          <button
            onClick={() => {
              setShowForm(true);
              setEditingPayrollId(null);
              setFormData({
                userId: "",
                basicSalary: 0,
                hra: 0,
                medical: 0,
                conveyance: 0,
                providentFund: 0,
                incomeTax: 0,
                paymentPeriod: "",
              });
            }}
            className="bg-accent-yellow text-black px-4 py-2 rounded-lg font-semibold hover:bg-yellow-600 flex items-center gap-2 disabled:opacity-50"
            disabled={submitting}
          >
            <FaPlus /> Add Payroll
          </button>
          <button
            onClick={() => exportToCSV(employees)}
            className="bg-dark-card text-dark-text px-4 py-2 rounded-lg font-semibold hover:bg-gray-600 flex items-center gap-2 disabled:opacity-50"
            disabled={submitting}
          >
            <FaFileCsv /> Export
          </button>
        </div>
      </div>

      <div className="flex items-center bg-dark-card rounded-lg px-3 py-2 mb-5 max-w-md mx-auto md:mx-0 border border-dark-border">
        <MdSearch className="text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Search employee..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent outline-none ml-2 flex-1 text-dark-text placeholder-gray-400"
        />
      </div>

      <div className="overflow-x-auto hidden md:block">
        <table className="w-full border-collapse rounded-lg shadow overflow-hidden">
          <thead className="bg-dark-card text-dark-text">
            <tr className="text-left">
              <th className="p-3">Employee</th>
              <th className="p-3">Department</th>
              <th className="p-3">Job Title</th>
              <th className="p-3">Payroll</th>
              <th className="p-3">Status</th>
              <th className="p-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dark-border">
            {filteredData.map((emp, idx) => (
              <tr
                key={emp.id}
                className={`${
                  idx % 2 === 0 ? "bg-dark-bg" : "bg-dark-card"
                } hover:bg-gray-700`}
              >
                <td className="p-3 font-semibold text-dark-text">
                  {`${emp?.profile?.firstName ?? ""} ${
                    emp?.profile?.lastName ?? ""
                  }`.trim() || emp.email}
                </td>
                <td className="p-3 text-gray-300">
                  {emp?.profile?.department?.name ?? "-"}
                </td>
                <td className="p-3 text-gray-300">
                  {emp?.profile?.jobTitle ?? "-"}
                </td>
                <td className="p-3">
                  {emp.payroll ? (
                    <span className="text-green-400">Created</span>
                  ) : (
                    <span className="text-yellow-400">Not Created</span>
                  )}
                </td>
                <td className="p-3">
                  {emp.payroll?.status ? (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        emp.payroll.status === "PAID"
                          ? "bg-green-500"
                          : "bg-yellow-500"
                      } text-white`}
                    >
                      {emp.payroll.status}
                    </span>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="p-3 flex gap-3 items-center">
                  {emp.payroll ? (
                    <>
                      <button
                        onClick={() => handleEdit(emp)}
                        className="text-primary-blue hover:text-blue-500 disabled:opacity-50"
                        disabled={submitting || deletingId || updatingStatusId}
                      >
                        <MdEdit size={20} />
                      </button>
                      <button
                        onClick={() => handleDelete(emp.payroll.id)}
                        className="text-red-400 hover:text-red-500 disabled:opacity-50 flex items-center justify-center"
                        disabled={submitting || deletingId || updatingStatusId}
                      >
                        {deletingId === emp.payroll.id ? <LoadingSpinner /> : <MdDelete size={20} />}
                      </button>
                      {emp.payroll.status === "PENDING" && (
                        <button
                          onClick={() =>
                            handleUpdateStatus(emp.payroll.id, "PAID")
                          }
                          className="text-green-400 hover:text-green-500 disabled:opacity-50 flex items-center justify-center"
                          disabled={submitting || deletingId || updatingStatusId}
                        >
                          {updatingStatusId === emp.payroll.id ? <LoadingSpinner /> : <MdOutlinePaid size={20} />}
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={() => {
                        setShowForm(true);
                        setEditingPayrollId(null);
                        setFormData({ ...formData, userId: emp.id });
                      }}
                      className="text-primary-blue hover:text-blue-500 disabled:opacity-50"
                      disabled={submitting || deletingId || updatingStatusId}
                    >
                      <FaPlus size={20} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:hidden">
        {filteredData.map((emp) => (
          <div
            key={emp.id}
            className="bg-dark-card text-dark-text rounded-xl shadow-lg p-5 flex flex-col gap-3 border border-dark-border"
          >
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-bold">
                {`${emp?.profile?.firstName ?? ""} ${
                  emp?.profile?.lastName ?? ""
                }`.trim() || emp.email}
              </h2>
              {emp.payroll && (
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    emp.payroll.status === "PAID"
                      ? "bg-green-500"
                      : "bg-yellow-500"
                  } text-white`}
                >
                  {emp.payroll.status}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-400">
              {emp?.profile?.department?.name ?? "-"}
            </p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Job Title:</span>
                <span>{emp?.profile?.jobTitle ?? "-"}</span>
              </div>
              <div className="flex justify-between font-semibold text-lg mt-2">
                <span>Payroll:</span>
                <span>{emp.payroll ? "Created" : "Not Created"}</span>
              </div>
            </div>
            <div className="flex gap-5 mt-3 justify-center items-center">
              {emp.payroll ? (
                <>
                  <button
                    onClick={() => handleEdit(emp)}
                    className="p-2 rounded-full text-primary-blue hover:bg-gray-700 disabled:opacity-50"
                    disabled={submitting || deletingId || updatingStatusId}
                  >
                    <MdEdit size={22} />
                  </button>
                  <button
                    onClick={() => handleDelete(emp.payroll.id)}
                    className="p-2 rounded-full text-red-400 hover:bg-gray-700 disabled:opacity-50 flex items-center justify-center"
                    disabled={submitting || deletingId || updatingStatusId}
                  >
                    {deletingId === emp.payroll.id ? <LoadingSpinner /> : <MdDelete size={22} />}
                  </button>
                  {emp.payroll.status === "PENDING" && (
                    <button
                      onClick={() => handleUpdateStatus(emp.payroll.id, "PAID")}
                      className="p-2 rounded-full text-green-400 hover:bg-gray-700 disabled:opacity-50 flex items-center justify-center"
                      disabled={submitting || deletingId || updatingStatusId}
                    >
                      {updatingStatusId === emp.payroll.id ? <LoadingSpinner /> : <MdOutlinePaid size={22} />}
                    </button>
                  )}
                </>
              ) : (
                <button
                  onClick={() => {
                    setShowForm(true);
                    setEditingPayrollId(null);
                    setFormData({ ...formData, userId: emp.id });
                  }}
                  className="p-2 rounded-full text-primary-blue hover:bg-gray-700 disabled:opacity-50"
                  disabled={submitting || deletingId || updatingStatusId}
                >
                  <FaPlus size={22} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
          <div className="bg-dark-card text-dark-text rounded-xl p-6 w-full max-w-md shadow-lg">
            <h2 className="text-xl font-bold mb-4">
              {editingPayrollId ? "Edit Payroll" : "Create Payroll"}
            </h2>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-400">
                  Employee
                </label>
                <select
                  value={formData.userId}
                  onChange={(e) =>
                    setFormData({ ...formData, userId: e.target.value })
                  }
                  className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text"
                  disabled={!!editingPayrollId || submitting}
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {`${emp?.profile?.firstName ?? ""} ${
                        emp?.profile?.lastName ?? ""
                      }`.trim() || emp.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400">
                  Payment Period
                </label>
                <input
                  type="text"
                  placeholder="e.g., Oct 2024"
                  value={formData.paymentPeriod}
                  onChange={(e) =>
                    setFormData({ ...formData, paymentPeriod: e.target.value })
                  }
                  className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text placeholder-gray-400"
                  disabled={submitting}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-400">
                    Basic Salary
                  </label>
                  <input
                    type="number"
                    value={formData.basicSalary}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        basicSalary: Number(e.target.value),
                      })
                    }
                    className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">
                    HRA
                  </label>
                  <input
                    type="number"
                    value={formData.hra}
                    onChange={(e) =>
                      setFormData({ ...formData, hra: Number(e.target.value) })
                    }
                    className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">
                    Medical
                  </label>
                  <input
                    type="number"
                    value={formData.medical}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        medical: Number(e.target.value),
                      })
                    }
                    className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">
                    Conveyance
                  </label>
                  <input
                    type="number"
                    value={formData.conveyance}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        conveyance: Number(e.target.value),
                      })
                    }
                    className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">
                    Provident Fund
                  </label>
                  <input
                    type="number"
                    value={formData.providentFund}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        providentFund: Number(e.target.value),
                      })
                    }
                    className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text"
                    disabled={submitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">
                    Income Tax
                  </label>
                  <input
                    type="number"
                    value={formData.incomeTax}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        incomeTax: Number(e.target.value),
                      })
                    }
                    className="w-full border border-dark-border px-3 py-2 rounded-lg bg-gray-700 text-dark-text"
                    disabled={submitting}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-5">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 rounded-lg bg-gray-600 text-dark-text hover:bg-gray-700 disabled:opacity-50"
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                onClick={handleSave}
                className="px-4 py-2 rounded-lg bg-primary-blue text-white hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? <LoadingSpinner /> : (editingPayrollId ? "Save Changes" : "Create Payroll")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}