import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import type { Question, Topic } from "~/types";
import { useAuth } from "~/contexts/AuthContext";
import QuestionSet from "~/components/QuestionSet";
import { fetchQuestions, fetchTopics } from "~/utils/fetchData";

export function meta() {
  return [
    { title: "Mathematics MCQ - By Topic" },
    {
      name: "description",
      content: "Browse mathematics multiple choice questions by topic",
    },
  ];
}

export default function ByTopic() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<number>(101);
  const [topics, setTopics] = useState<Topic[]>([]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    fetchTopics({
      setLoading,
      setError,
      setTopics,
      t,
    });
  }, [t]);

  useEffect(() => {
    if (!user) return;

    fetchQuestions({
      setLoading,
      setError,
      setQuestions,
      condition: { tId: selectedTopic },
      t,
    });
  }, [t, selectedTopic, user]);

  const handleTopicChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const topicValue = event.target.value
      ? parseInt(event.target.value, 10)
      : 0;
    setSelectedTopic(topicValue);
  };

  const handleQuestionUpdate = (updatedQuestion: Question) => {
    setQuestions((prevQuestions) =>
      prevQuestions.map((q) =>
        q.qId === updatedQuestion.qId ? updatedQuestion : q,
      ),
    );
  };

  if (authLoading) {
    return (
      <div className="academic-page text-center">
        <span className="loading loading-spinner" />
      </div>
    );
  }

  if (error) {
    return <div className="academic-page text-center text-error">{error}</div>;
  }

  const selectedTopicTitle = topics.find(
    (topic) => topic.tId === selectedTopic,
  );

  return (
    <div className="academic-page">
      <h1 className="text-3xl font-semibold serif-headline no-print mb-4">
        {t("pages.byTopic.title")}
      </h1>

      <div className="academic-grid">
        <aside className="academic-sidebar no-print">
          <div className="academic-panel">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--on-surface-variant)] mb-2">
              {t("pages.byTopic.selectLabel")}
            </div>
            <select
              id="topic-select"
              value={selectedTopic ?? ""}
              onChange={handleTopicChange}
              className="select select-bordered w-full"
              disabled={loading}
            >
              {topics.map((topic) => (
                <option key={topic.tId} value={topic.tId}>
                  {`${topic.tTitleC} / ${topic.tTitleE}`}
                </option>
              ))}
            </select>
          </div>
        </aside>

        <main>
          {!loading && topics.length > 0 ? (
            selectedTopic && questions.length > 0 ? (
              <QuestionSet
                title={
                  selectedTopicTitle
                    ? `${selectedTopicTitle.tTitleC} / ${selectedTopicTitle.tTitleE}`
                    : ""
                }
                questions={questions}
                sortBy="year-qnum"
                onQuestionUpdate={handleQuestionUpdate}
              />
            ) : (
              <p className="no-print text-[var(--on-surface-variant)]">
                {selectedTopic
                  ? t("pages.byTopic.noQuestionsForTopic")
                  : t("pages.byTopic.selectTopicPrompt")}
              </p>
            )
          ) : (
            <div className="text-center p-6">
              <span className="loading loading-spinner" />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
