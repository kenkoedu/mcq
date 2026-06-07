import React, { useEffect } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "~/contexts/AuthContext";
import QuestionUploadForm from "~/components/admin/QuestionUploadForm";

export function meta() {
  return [
    { title: "Mathematics MCQ - Admin - Question Management" },
    {
      name: "description",
      content: "Manage questions by uploading JSON files",
    },
  ];
}

export default function QuestionManagement() {
  const navigate = useNavigate();
  const { isAdmin, loading } = useAuth();

  // Redirect to home if not admin
  useEffect(() => {
    if (!loading && !isAdmin) {
      navigate("/");
    }
  }, [isAdmin, loading, navigate]);

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="p-4 text-center">
        <span className="loading loading-spinner" />
      </div>
    );
  }

  // Show nothing while redirecting
  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-base-100">
      <QuestionUploadForm />
    </div>
  );
}
