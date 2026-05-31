import Sidebar from "@/app/components/sidebar";
export default function EmployeeLayout({ children }) {
  return (

    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 min-h-full flex-col">
        <main className="flex-1 ">
          {children}
        </main>
      </div>
    </div>
  );
}
