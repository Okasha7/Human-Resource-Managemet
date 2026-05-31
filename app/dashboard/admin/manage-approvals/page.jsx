"use client";
import { useState, useEffect } from "react";
import Head from "next/head";
import { MdOutlineCheckCircle, MdOutlineCancel } from "react-icons/md";

const LoadingSpinner = ({ size = "h-6 w-6" }) => (
  <div
    className={`${size} border-2 border-gray-400 border-t-2 border-t-blue-500 rounded-full animate-spin`}
  ></div>
);

export default function ManageApprovalsPage() {
  const [pendingUsers, setPendingUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const fetchPendingUsers = async () => {
    try {
      const response = await fetch("/api/auth/pending", {
        credentials: "include",
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch pending users.");
      }
      const data = await response.json();
      setPendingUsers(data);
    } catch (err) {
      console.error("Fetch error:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingUsers();
  }, []);

  const handleAction = async (userId, actionType) => {
    setProcessingId(userId);
    try {
      const response = await fetch(`/api/auth/${actionType}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: userId }),
        credentials: "include",
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to ${actionType} user.`);
      }
      fetchPendingUsers();
    } catch (err) {
      console.error(`${actionType} error:`, err);
    } finally {
      setProcessingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 text-gray-100">
        <div className="flex flex-col items-center">
          <LoadingSpinner size="h-12 w-12 border-4" />
          <p className="mt-4 text-lg text-gray-100">Loading pending users...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-500 bg-gray-900">
        Error: {error}
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Manage Approvals</title>
      </Head>
      <div className="min-h-screen bg-dark-bg text-gray-100 p-4 sm:p-6">
        <h1 className="text-3xl font-bold mt-5 md:mt-0 text-center md:text-start mb-6">
          User Approvals
        </h1>

        {pendingUsers.length === 0 ? (
          <div className="text-center text-lg mt-10 p-4 bg-gray-800 rounded-lg">
            No new sign-up requests.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg shadow-lg">
            <table className="min-w-full divide-y divide-gray-700 text-sm">
              <thead className="bg-gray-800">
                <tr>
                  <th className="px-4 py-3 text-left whitespace-nowrap">
                    Name
                  </th>

                  <th className="hidden sm:table-cell px-4 py-3 text-left whitespace-nowrap">
                    Email
                  </th>

                  <th className="hidden md:table-cell px-4 py-3 text-left whitespace-nowrap">
                    Job Title
                  </th>
                  <th className="px-4 py-3 text-left whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {pendingUsers.map((user, idx) => (
                  <tr
                    key={user.id}
                    className={`${
                      idx % 2 === 0 ? "bg-gray-900" : "bg-gray-800"
                    } hover:bg-gray-700 transition-colors`}
                  >
                    <td className="px-4 py-3 font-medium text-sm whitespace-nowrap">
                      {`${user.profile?.firstName || ""} ${
                        user.profile?.lastName || ""
                      }`.trim() || user.email}
                    </td>

                    <td className="hidden sm:table-cell px-4 py-3 text-xs whitespace-nowrap">
                      {user.email}
                    </td>

                    <td className="hidden md:table-cell px-4 py-3 text-xs whitespace-nowrap">
                      {user.profile?.jobTitle || "N/A"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap w-32">
                      {processingId === user.id ? (
                        <div className="h-6 flex items-center">
                          <LoadingSpinner size="h-6 w-6 border-2" />
                        </div>
                      ) : (
                        <div className="flex space-x-2">
                          <button
                            onClick={() => handleAction(user.id, "approve")}
                            className="p-1.5 sm:p-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                            title="Approve"
                          >
                            <MdOutlineCheckCircle size={20} />
                          </button>
                          <button
                            onClick={() => handleAction(user.id, "decline")}
                            className="p-1.5 sm:p-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                            title="Decline"
                          >
                            <MdOutlineCancel size={20} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
