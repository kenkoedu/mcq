import { Outlet } from "react-router"; // Removed HashRouter import
import { Layout } from "~/components/ui/Layout";
import { ErrorBoundary as CustomErrorBoundary } from "~/components/ui/ErrorBoundary";

import "./app.css";
import "./i18n";

export default function App() {
  return (
    // Removed HashRouter wrapper
    <Layout>
      <Outlet />
    </Layout>
  );
}

export const ErrorBoundary = CustomErrorBoundary;
