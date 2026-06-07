import AdminPanel from "~/components/admin/AdminPanel";

export function meta() {
  return [
    { title: "Admin Panel" },
    { name: "description", content: "Admin control panel" },
  ];
}

export default function AdminPage() {
  return <AdminPanel />;
}
