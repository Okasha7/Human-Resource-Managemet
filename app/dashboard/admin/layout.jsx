import Sidebar from "@/app/components/sidebar";

export default function AdminLayout({ children }) {
  return (
    <div className="flex min-h-screen bg-[#f5f7fa]">
      <Sidebar />

      <div className="flex-1 bg-dark-bg  flex-col">
        <main className="flex-1 ">
          {children}
        </main>
      </div>
    </div>
  );
}
