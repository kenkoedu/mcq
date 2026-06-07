import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Question } from "~/types";
import QuestionCard from "./QuestionCard";
import EditQuestionModal from "./EditQuestionModal";

interface QuestionSetProps {
  title?: string;
  sortBy?: "year-qnum" | "hkPercent";
  questions?: Question[];
  onQuestionUpdate?: (updatedQuestion: Question) => void;
  columns?: number;
}

export default function QuestionSet({
  title = "",
  sortBy = "year-qnum",
  questions = [],
  onQuestionUpdate,
  columns = 1,
}: QuestionSetProps) {
  const { t, i18n } = useTranslation();
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);

  const sortQuestions = (a: Question, b: Question): number => {
    if (sortBy === "hkPercent") {
      const percentA = a.hkPercent ?? -1;
      const percentB = b.hkPercent ?? -1;
      return percentB - percentA;
    }

    return a.year - b.year || a.qNum - b.qNum;
  };

  const sortedQuestions = [...questions].sort(sortQuestions);

  return (
    <section>
      {title && (
        <h3 className="text-2xl md:text-3xl font-semibold serif-headline border-b border-(--outline-variant) pb-2 mb-4 break-after-avoid">
          {title}
        </h3>
      )}

      {editingQuestion && (
        <EditQuestionModal
          question={editingQuestion}
          isOpen={!!editingQuestion}
          onClose={() => setEditingQuestion(null)}
          onSave={(updatedQuestion) => {
            onQuestionUpdate?.(updatedQuestion);
            setEditingQuestion(null);
          }}
        />
      )}

      <div
        className={
          columns === 2
            ? "grid grid-cols-1 lg:grid-cols-2 print:grid-cols-2 gap-x-8 gap-y-6"
            : "space-y-4"
        }
      >
        {sortedQuestions.map((question, index) => {
          const isUsingImage =
            question.hasImage || i18n.language.startsWith("en");
          return (
            <div
              key={question.qId}
              className={`break-inside-avoid ${
                columns === 2 && isUsingImage
                  ? "col-span-1 lg:col-span-2 print:col-span-2"
                  : ""
              }`}
            >
              <QuestionCard
                question={question}
                index={index}
                onEditClick={setEditingQuestion}
              />
            </div>
          );
        })}
      </div>

      {sortedQuestions.length === 0 && (
        <p className="text-(--on-surface-variant) text-sm">
          {t("common.noData", {
            defaultValue: i18n.language.startsWith("zh")
              ? "沒有資料"
              : "No data available",
          })}
        </p>
      )}
    </section>
  );
}
