"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import {
  MdDashboard,
  MdOutlinePeopleAlt,
  MdOutlineManageAccounts,
  MdOutlineAssignment,
  MdOutlinePaid,
  MdOutlineLogout,
} from "react-icons/md";
import Image from "next/image";

const Icons = {
  MdDashboard,
  MdOutlinePeopleAlt,
  MdOutlineManageAccounts,
  MdOutlineAssignment,
  MdOutlinePaid,
  MdOutlineLogout,
};

const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [userName, setUserName] = useState("User");
  const [role, setRole] = useState(null);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1250) {
        setIsSidebarOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const menuItems = {
    admin: [
      { href: "/dashboard/admin", label: "Dashboard", icon: "MdDashboard" },
      { href: "/dashboard/admin/manage-users", label: "Users", icon: "MdOutlinePeopleAlt" },
      { href: "/dashboard/admin/manage-leaves", label: "Leaves", icon: "MdOutlineAssignment" },
      { href: "/dashboard/admin/payroll", label: "Payroll", icon: "MdOutlinePaid" },
      { href: "/dashboard/admin/manage-approvals", label: "Approvals", icon: "MdOutlinePeopleAlt" },
      { href: "/dashboard/admin/attendance", label: "Attendance", icon: "MdOutlineAssignment" },
    ],
    hr: [
      { href: "/dashboard/hr", label: "Dashboard", icon: "MdDashboard" },
      { href: "/dashboard/hr/employee-management", label: "Users", icon: "MdOutlinePeopleAlt" },
      { href: "/dashboard/hr/leave-approvals", label: "Leaves", icon: "MdOutlineAssignment" },
      { href: "/dashboard/hr/payroll", label: "Payroll", icon: "MdOutlinePaid" },
      { href: "/dashboard/hr/attendance", label: "Attendance", icon: "MdOutlineAssignment" },
    ],
    manager: [
      { href: "/dashboard/manager", label: "Dashboard", icon: "MdDashboard" },
      { href: "/dashboard/manager/leave-approvals", label: "Leaves", icon: "MdOutlineAssignment" },
      { href: "/dashboard/manager/Attendance", label: "Attendance", icon: "MdOutlinePeopleAlt" },
    ],
    employee: [
      { href: "/dashboard/employee", label: "Dashboard", icon: "MdDashboard" },
      { href: "/dashboard/employee/update-profile", label: "My Profile", icon: "MdOutlinePeopleAlt" },
      { href: "/dashboard/employee/apply-leaves", label: "Apply for Leave", icon: "MdOutlineAssignment" },
      { href: "/dashboard/employee/attendance", label: "Attendance", icon: "MdOutlineAssignment" },
      { href: "/dashboard/employee/view-salary", label: "Salary Slip", icon: "MdOutlinePaid" },
    ],
  };

  useEffect(() => {
    const loadUser = async () => {
      try {
        const res = await fetch("/api/employees/profile", { method: "GET" });
        if (!res.ok) throw new Error("Failed to fetch profile");
        const data = await res.json();
        const profile = data.profile;
        const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : (data.email?.split("@")[0] || "User");
        const roleLower = (data.role || "").toLowerCase();
        setUserName(fullName);
        setRole(roleLower);
      } catch (error) {
        console.error("Failed to load user profile:", error);
      }
    };
    loadUser();
  }, []);

  const currentMenuItems = menuItems[role] || [];

  return (
    <>
      <div className="2xl:hidden">
        <button
          onClick={toggleSidebar}
          aria-label="Toggle menu"
          className="absolute top-2 left-2 z-50 p-2 rounded-md hover:bg-yellow-500 hover:text-black transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-7 w-7 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
          </svg>
        </button>
      </div>

      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 2xl:hidden"
          onClick={toggleSidebar}
        />
      )}

      <div
        className={`
          text-white flex flex-col transition-transform duration-300 transform
          fixed inset-y-0 left-0 z-50 overflow-y-auto
          w-56 lg:w-60
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
          bg-gray-900
          2xl:static 2xl:translate-x-0 2xl:w-72
        `}
      >
        <div className="mb-3 p-1 md:p-2 ms-4 flex justify-start mt-4">
          <Image src="/images/devlogo.png" alt="Company Logo" width={110} height={190} />
        </div>

        <div className="h-px bg-gray-300 w-full mb-4 md:hidden"></div>

        <div
          className="flex p-4 mt-3 flex-row space-x-4 mb-4 md:p-2 rounded-lg 
          text-white border border-transparent transition-all duration-300 
          hover:bg-yellow-500 hover:text-black hover:border-yellow-500 cursor-pointer"
        >
          <Image
            src="/images/profile.svg"
            alt="User Profile"
            width={54}
            height={54}
            className="rounded-full ms-3 border-2 border-white transition-colors duration-300 group-hover:border-black"
          />
          <div className="2xl:text-left">
            <h3 className="text-lg 2xl:text-xl font-bold">{userName}</h3>
            <p className="text-sm text-white capitalize">{role}</p>
          </div>
        </div>

        <nav className="flex-grow p-4">
          {currentMenuItems.map((item) => {
            const IconComponent = Icons[item.icon];
            const isActive =
              pathname === item.href || (item.href === `/dashboard/${role}` && pathname === "/dashboard");

            const linkClasses = `
              flex flex-row items-center justify-start py-2 gap-3 px-2 rounded-lg transition-colors group
              ${isActive ? "bg-yellow-500 text-black" : "text-white hover:bg-yellow-500 hover:text-black"}
            `;

            const iconClasses = `
              w-5 h-5 md:w-6 md:h-6 transition-colors
              ${isActive ? "text-black" : "text-white group-hover:text-black"}
            `;

            return (
              <div key={item.href} className="mb-5">
                <Link href={item.href} className={linkClasses}>
                  {IconComponent && <IconComponent className={iconClasses} />}
                  <span className="font-semibold transition-colors text-sm 2xl:text-base">
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          })}
        </nav>

        <div className="px-4 mb-6">
          <button
            onClick={handleLogout}
            className="w-full bg-[#E54848] text-white py-2 rounded-lg hover:bg-red-700 flex items-center justify-center font-semibold"
          >
            <MdOutlineLogout className="w-6 h-6 mr-2" />
            Log Out
          </button>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
