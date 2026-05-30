import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import MarkdownRenderer from "./MarkdownRenderer";
import type { Question } from "~/types";
import {
  FaCalendarAlt,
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
import SolutionModal from "./SolutionModal";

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
  const [isSolutionModalOpen, setIsSolutionModalOpen] = useState(false);

  const imageSuffix = i18n.language.startsWith("zh") ? "c" : "e";
  const imgUrl = new URL(
    `../assets/images/questions/${question.qId}${imageSuffix}.png?no-inline`,
    import.meta.url,
  ).href;

  return (
    <article className="question-card relative break-inside-avoid">
      <EditQuestionModal
        question={question}
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSave={(updatedQuestion) => {
          onQuestionUpdate?.(updatedQuestion);
          setIsEditModalOpen(false);
        }}
      />
      <SolutionModal
        question={question}
        isOpen={isSolutionModalOpen}
        onClose={() => setIsSolutionModalOpen(false)}
      />

      <div className="flex gap-3">
        <label className="toggle text-base-content mr-1 no-print mt-1">
          <input type="checkbox" defaultChecked />
          <div className="flex items-center justify-center">
            <FaBan />
          </div>
          <div className="flex items-center justify-center">
            <FaPrint />
          </div>
        </label>

        <div className="font-semibold text-[var(--on-surface-variant)] mt-1">
          {index + 1}.
        </div>

        <div className="grow min-w-0">
          {question.hasImage || i18n.language.startsWith("en") ? (
            <img
              src={imgUrl}
              alt={`Question ${question.qId}`}
              className="max-w-full h-auto rounded-md border border-[var(--outline-variant)] bg-white p-2"
            />
          ) : (
            <div className="question-contents">
              <div className="text-[1.05rem] leading-relaxed">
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
        <div className="mt-4 flex flex-wrap gap-2 justify-end no-print">
          {isAdmin && (
            <button
              onClick={() => setIsEditModalOpen(true)}
              className="btn btn-xs btn-outline btn-primary"
              title="Edit this question"
            >
              <FaEdit className="h-3 w-3 mr-1" />
              Edit
            </button>
          )}
          <div className="badge badge-outline">
            <FaCalendarAlt className="h-3 w-3 mr-1" />
            {question.year}
          </div>
          <div className="badge badge-outline">
            <FaHashtag className="h-3 w-3 mr-1" />
            {question.qNum}
          </div>
          {showPercent && question.hkPercent !== undefined && (
            <div className="badge badge-outline">
              <FaChartBar className="h-3 w-3 mr-1" />
              {question.hkPercent}%
            </div>
          )}
          {showAnswer && (
            <button
              onClick={() => setIsSolutionModalOpen(true)}
              className="badge badge-outline cursor-pointer hover:border-primary hover:text-primary transition-colors"
              title="Click to view solution"
            >
              <FaCheck className="h-3 w-3 mr-1" />
              {question.ans}
            </button>
          )}
        </div>
      )}
    </article>
  );
};

export default QuestionCard;
