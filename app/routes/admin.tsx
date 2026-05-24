import AdminPanelRewrite from '~/components/AdminPanelRewrite';

export function meta() {
  return [
    { title: "Admin Panel" },
    { name: "description", content: "Admin control panel" },
  ];
}

export default function AdminPage() {
  return <AdminPanelRewrite />;
}
