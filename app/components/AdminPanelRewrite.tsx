import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import {
  FaCloudUploadAlt,
  FaBook,
  FaTags,
  FaExchangeAlt,
  FaProjectDiagram,
} from "react-icons/fa";
import { useAuth } from "~/contexts/AuthContext";
import QuestionUploadForm from "./QuestionUploadForm";
import QuestionTopicAssignmentTable from "./QuestionTopicAssignmentTable";
import TopicManager from "./TopicManager";
import SubtopicManager from "./SubtopicManager";
import TextbookManager from "./TextbookManager";
import PrerequisiteTreeEditor from "./PrerequisiteTreeEditor";
import type { Topic } from "~/types";

type TopicWithId = Topic & { id: string };

type TabType =
  | "upload"
  | "question-assignment"
  | "topics"
  | "textbooks"
  | "prerequisites";

export default function AdminPanelRewrite() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAdmin, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("upload");
  const [selectedTopic, setSelectedTopic] = useState<TopicWithId | null>(null);
  const [topicsStep, setTopicsStep] = useState<number>(1); // 1: Topics, 2: Subtopics

  const tt = useCallback(
    (key: string, fallback?: string) =>
      t(key, { defaultValue: fallback ?? key }) as string,
    [t],
  );

  const handleSelectTopic = useCallback((topic: TopicWithId) => {
    setSelectedTopic(topic);
    setTopicsStep(2);
  }, []);

  const handleGoBack = () => {
    if (topicsStep === 2) {
      setTopicsStep(1);
      setSelectedTopic(null);
    }
  };

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg" />
          <p className="mt-4 text-lg">
            {t("pages.admin.loading", "Loading...")}
          </p>
        </div>
      </div>
    );
  }

  // Redirect to home if not admin
  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md text-center">
          <h1 className="text-2xl font-bold">{t("pages.admin.title")}</h1>
          <p className="text-error font-semibold">
            {t("pages.admin.accessDenied", "Access Denied")}
          </p>
          <p className="text-sm text-base-content/70">
            {t(
              "pages.admin.adminOnly",
              "This page is only available to administrators.",
            )}
          </p>
          <button
            onClick={() => navigate("/")}
            className="btn btn-primary w-full"
          >
            {t("pages.admin.backHome", "Back to Home")}
          </button>
        </div>
      </div>
    );
  }

  // Tab styling
  const tabButtonClasses = (tab: TabType) =>
    `px-6 py-3 border-b-2 font-semibold transition-all ${
      activeTab === tab
        ? "border-primary text-primary"
        : "border-transparent text-base-content hover:text-primary"
    }`;

  return (
    <div className="min-h-screen bg-base-100">
      <div className="mx-auto p-4">
        <h1 className="text-3xl font-bold mb-8">
          {t("pages.admin.title", "Admin Panel")}
        </h1>

        {/* Tabs Navigation */}
        <div className="flex border-b border-base-300 mb-8 gap-2">
          <button
            className={tabButtonClasses("upload")}
            onClick={() => setActiveTab("upload")}
          >
            <span className="flex items-center gap-2">
              <FaCloudUploadAlt />
              {t("pages.admin.tabs.upload", "Upload Questions")}
            </span>
          </button>
          <button
            className={tabButtonClasses("question-assignment")}
            onClick={() => setActiveTab("question-assignment")}
          >
            <span className="flex items-center gap-2">
              <FaExchangeAlt />
              {t(
                "pages.admin.tabs.questionAssignment",
                "Question-Topic Assignment",
              )}
            </span>
          </button>
          <button
            className={tabButtonClasses("topics")}
            onClick={() => setActiveTab("topics")}
          >
            <span className="flex items-center gap-2">
              <FaTags />
              {t("pages.admin.tabs.topics", "Topics & Subtopics")}
            </span>
          </button>
          <button
            className={tabButtonClasses("textbooks")}
            onClick={() => setActiveTab("textbooks")}
          >
            <span className="flex items-center gap-2">
              <FaBook />
              {t("pages.admin.tabs.textbooks", "Textbooks & Chapters")}
            </span>
          </button>
          <button
            className={tabButtonClasses("prerequisites")}
            onClick={() => setActiveTab("prerequisites")}
          >
            <span className="flex items-center gap-2">
              <FaProjectDiagram />
              {t("pages.admin.tabs.prerequisites", "Prerequisite Tree")}
            </span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="w-full">
          {activeTab === "upload" && (
            <div>
              <QuestionUploadForm />
            </div>
          )}

          {activeTab === "question-assignment" && (
            <div>
              <QuestionTopicAssignmentTable t={tt} />
            </div>
          )}

          {activeTab === "topics" && (
            <div>
              <ul className="steps w-full mb-8">
                <li className={`step ${topicsStep >= 1 ? "step-primary" : ""}`}>
                  {t("pages.admin.steps.topics", "Manage Topics")}
                </li>
                <li className={`step ${topicsStep >= 2 ? "step-primary" : ""}`}>
                  {t("pages.admin.steps.subtopics", "Manage Subtopics")}
                </li>
              </ul>

              {topicsStep === 1 && (
                <TopicManager t={tt} onSelectTopic={handleSelectTopic} />
              )}

              {topicsStep === 2 && selectedTopic && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <button
                      className="btn btn-sm btn-outline"
                      onClick={handleGoBack}
                    >
                      &larr; {t("pages.admin.backToTopics", "Back to Topics")}
                    </button>
                  </div>
                  <SubtopicManager t={tt} selectedTopic={selectedTopic} />
                </div>
              )}
            </div>
          )}

          {activeTab === "textbooks" && (
            <div>
              <TextbookManager />
            </div>
          )}

          {activeTab === "prerequisites" && (
            <div>
              <PrerequisiteTreeEditor />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
