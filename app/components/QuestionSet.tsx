import { useTranslation } from "react-i18next";
import type { Question } from "~/types";
import QuestionCard from "./QuestionCard";

interface QuestionSetProps {
  title?: string;
  sortBy?: "year-qnum" | "hkPercent";
  questions?: Question[];
  onQuestionUpdate?: (updatedQuestion: Question) => void;
}

export default function QuestionSet({
  title = "",
  sortBy = "year-qnum",
  questions = [],
  onQuestionUpdate,
}: QuestionSetProps) {
  const { t, i18n } = useTranslation();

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
        <h3 className="text-2xl md:text-3xl font-semibold serif-headline border-b border-[var(--outline-variant)] pb-2 mb-4 break-after-avoid">
          {title}
        </h3>
      )}

      {sortedQuestions.map((question, index) => (
        <div key={question.qId} className="break-inside-avoid mb-2">
          <QuestionCard
            question={question}
            index={index}
            onQuestionUpdate={onQuestionUpdate}
          />
          {/*{sortedQuestions.length - 1 !== index && (
            <div className="h-px bg-[var(--outline-variant)] mt-4" />
          )}*/}
        </div>
      ))}

      {sortedQuestions.length === 0 && (
        <p className="text-[var(--on-surface-variant)] text-sm">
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
