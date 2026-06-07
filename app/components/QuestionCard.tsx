import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import MarkdownRenderer from "./MarkdownRenderer";
import type { Question } from "~/types";
import {
  FaHashtag,
  FaChartBar,
  FaCheck,
  FaPrint,
  FaBan,
  FaEdit,
} from "react-icons/fa";
import { useDisplaySettings } from "~/contexts/DisplaySettingsContext";
import { useAuth } from "~/contexts/AuthContext";
import EditQuestionModal from "./EditQuestionModal";

interface QuestionCardProps {
  index: number;
  question: Question;
  onQuestionUpdate?: (updatedQuestion: Question) => void;
}

const QuestionCard: React.FC<QuestionCardProps> = ({
  index,
  question,
  onQuestionUpdate,
}) => {
  const { i18n } = useTranslation();
  const { showMetadata, showPercent, showAnswer } = useDisplaySettings();
  const { isAdmin } = useAuth();
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSolutionOpen, setIsSolutionOpen] = useState(false);
  const [isPrint, setIsPrint] = useState(true);

  const imageSuffix = i18n.language.startsWith("zh") ? "c" : "e";
  const imgUrl = new URL(
    `../assets/images/questions/${question.qId}${imageSuffix}.png?no-inline`,
    import.meta.url,
  ).href;

  const solution = i18n.language.startsWith("zh")
    ? question.solutionC
    : question.solutionE;

  const solutionTitle = i18n.language.startsWith("zh") ? "解答" : "Solution";

  return (
    <article
      className={`question-card relative break-inside-avoid ps-4 pt-4 pb-2 pe-4 ${isPrint ? "" : "no-print opacity-40"}`}
    >
      <EditQuestionModal
        question={question}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={(updatedQuestion) => {
          onQuestionUpdate?.(updatedQuestion);
          setIsEditModalOpen(false);
        }}
      />

      <div className="flex gap-3" id="print-button">
        <label className="toggle text-base-content mr-1 no-print mt-1">
          <input
            type="checkbox"
            defaultChecked
            checked={isPrint}
            onChange={() => setIsPrint(!isPrint)}
          />
          <div className="flex items-center justify-center">
            <FaBan />
          </div>
          <div className="flex items-center justify-center">
            <FaPrint />
          </div>
        </label>

        <div className="font-semibold text-(--on-surface-variant) mt-1">
          {index + 1}.
        </div>

        <div className="grow min-w-0">
          {question.hasImage || i18n.language.startsWith("en") ? (
            <img
              src={imgUrl}
              alt={`Question ${question.qId}`}
              className="max-w-full h-auto rounded-md border border-(--outline-variant) bg-white p-2"
            />
          ) : (
            <div className="question-contents">
              <div className="leading-relaxed">
                <MarkdownRenderer>{question.qText}</MarkdownRenderer>
              </div>

              {question.isStatements && (
                <ol className="list-[upper-roman] mt-3 mb-4 space-y-1 ms-6">
                  {question.statements.map((statement, stmtIndex) => (
                    <li key={stmtIndex} className="ps-4">
                      <MarkdownRenderer>{statement}</MarkdownRenderer>
                    </li>
                  ))}
                </ol>
              )}

              <div className="question-options">
                <ol className="list-[upper-alpha] ms-6">
                  {question.choices.map((choice, choiceIndex) => (
                    <li key={choiceIndex} className="mcq-option">
                      <MarkdownRenderer>{choice}</MarkdownRenderer>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>

      {showMetadata && (
        <div className="mt-2 flex flex-wrap gap-2 justify-end">
          {isAdmin && (
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="btn btn-xs btn-outline btn-primary no-print"
              title="Edit this question"
            >
              <FaEdit className="h-3 w-3 mr-1" />
              Edit
            </button>
          )}
          <div className="badge badge-outline">
            <FaHashtag className="h-3 w-3 mr-1" />
            {question.year} - Q{question.qNum}
          </div>
          {showPercent && question.hkPercent !== undefined && (
            <div className="badge badge-outline">
              <FaChartBar className="h-3 w-3 mr-1" />
              {question.hkPercent}%
            </div>
          )}
          {showAnswer && (
            <button
              onClick={() => setIsSolutionOpen(!isSolutionOpen)}
              className={`badge badge-outline cursor-pointer transition-all duration-200 ${
                isSolutionOpen
                  ? "badge-primary border-primary bg-primary text-primary-content font-semibold"
                  : "hover:border-primary hover:text-primary"
              }`}
              title={
                isSolutionOpen
                  ? "Click to hide solution"
                  : "Click to view solution"
              }
            >
              <FaCheck className="h-3 w-3 mr-1" />
              {question.ans}
            </button>
          )}
        </div>
      )}

      {isSolutionOpen && (
        <div className="mt-4 p-4 rounded-lg bg-base-200/50 border border-(--outline-variant) text-base-content no-print transition-all duration-300 ease-in-out">
          {solution ? (
            <div className="prose prose-sm max-w-none solution-content">
              <MarkdownRenderer>{solution}</MarkdownRenderer>
            </div>
          ) : (
            <div className="text-sm text-base-content/70 italic">
              {i18n.language.startsWith("zh")
                ? "此问题没有解答。"
                : "No solution available for this question."}
            </div>
          )}
        </div>
      )}
    </article>
  );
};

export default QuestionCard;
