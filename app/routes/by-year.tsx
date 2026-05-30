import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import type { Question } from "~/types";
import { useAuth } from "~/contexts/AuthContext";
import QuestionSet from "~/components/QuestionSet";
import { fetchQuestions } from "~/utils/fetchData";

const firstYear = 2012;

export function meta() {
  return [
    { title: "Mathematics MCQ - By Year" },
    {
      name: "description",
      content:
        "Browse mathematics multiple choice questions by examination year",
    },
  ];
}

export default function ByYear() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(2012);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [user, authLoading, navigate]);

  const currentYear = new Date().getFullYear();
  const years = Array.from(
    { length: currentYear - firstYear + 1 },
    (_, i) => firstYear + i,
  );

  useEffect(() => {
    if (!user) return;

    fetchQuestions({
      setLoading,
      setError,
      setQuestions,
      condition: { year: selectedYear },
      t,
    });
  }, [t, selectedYear, user]);

  const handleYearChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const yearValue = event.target.value
      ? parseInt(event.target.value, 10)
      : firstYear;
    setSelectedYear(yearValue);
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

  return (
    <div className="academic-page">
      <h1 className="text-3xl font-semibold serif-headline no-print mb-4">
        {t("pages.byYear.title")}
      </h1>

      <div className="academic-grid">
        <aside className="academic-sidebar no-print">
          <div className="academic-panel">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--on-surface-variant)] mb-2">
              {t("pages.byYear.selectLabel")}
            </div>
            <select
              id="year-select"
              value={selectedYear ?? ""}
              onChange={handleYearChange}
              className="select select-bordered w-full"
              disabled={loading}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </aside>

        <main>
          {!loading ? (
            selectedYear && questions.length > 0 ? (
              <QuestionSet
                title={selectedYear.toString()}
                questions={questions}
                sortBy="year-qnum"
                onQuestionUpdate={handleQuestionUpdate}
              />
            ) : (
              <p className="no-print text-[var(--on-surface-variant)]">
                {selectedYear
                  ? t("pages.byYear.noQuestionsForYear")
                  : t("pages.byYear.selectYearPrompt")}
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
