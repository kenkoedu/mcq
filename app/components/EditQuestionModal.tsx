import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { Question } from "~/types";
import {
  updateQuestionByQId,
  validateQuestionData,
} from "~/utils/questionService";
import { getTopicsFromSupabase, type TopicWithId } from "~/utils/topicService";
import { FaTimes, FaPlus, FaTrash } from "react-icons/fa";

interface EditQuestionModalProps {
  question: Question;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedQuestion: Question) => void;
}

const EditQuestionModal: React.FC<EditQuestionModalProps> = ({
  question,
  isOpen,
  onClose,
  onSave,
}) => {
  const { t } = useTranslation();
  const [topics, setTopics] = useState<TopicWithId[]>([]);
  const [topicsLoading, setTopicsLoading] = useState(false);
  const [editedQuestion, setEditedQuestion] =
    useState<Partial<Question>>(question);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [selectedTopicIds, setSelectedTopicIds] = useState<number[]>(
    question.tId || [],
  );

  // Update local selected topics when question changes
  useEffect(() => {
    setSelectedTopicIds(question.tId || []);
    setEditedQuestion(question);
  }, [question]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setTopicsLoading(true);
    getTopicsFromSupabase()
      .then((fetchedTopics) => {
        if (!cancelled) setTopics(fetchedTopics);
      })
      .catch((err) => {
        console.error("Error fetching topics for edit modal:", err);
        if (!cancelled)
          setError(t("errors.fetchTopicsFailed", "Failed to fetch topics."));
      })
      .finally(() => {
        if (!cancelled) setTopicsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, t]);

  const handleInputChange = (field: keyof Question, value: any) => {
    setEditedQuestion((prev) => ({
      ...prev,
      [field]: value,
    }));
    setError(null);
  };

  const handleTopicToggle = (topicId: number) => {
    setSelectedTopicIds((prev) => {
      if (prev.includes(topicId)) {
        return prev.filter((id) => id !== topicId);
      } else {
        return [...prev, topicId];
      }
    });
    // Update the edited question with new topics
    setEditedQuestion((prev) => ({
      ...prev,
      tId: selectedTopicIds.includes(topicId)
        ? selectedTopicIds.filter((id) => id !== topicId)
        : [...selectedTopicIds, topicId],
    }));
  };

  const handleChoiceChange = (index: number, value: string) => {
    const updatedChoices = [...(editedQuestion.choices || [])];
    updatedChoices[index] = value;
    setEditedQuestion((prev) => ({
      ...prev,
      choices: updatedChoices,
    }));
  };

  const handleStatementChange = (index: number, value: string) => {
    const updatedStatements = [...(editedQuestion.statements || [])];
    updatedStatements[index] = value;
    setEditedQuestion((prev) => ({
      ...prev,
      statements: updatedStatements,
    }));
  };

  const addChoice = () => {
    setEditedQuestion((prev) => ({
      ...prev,
      choices: [...(prev.choices || []), ""],
    }));
  };

  const removeChoice = (index: number) => {
    const updatedChoices = (editedQuestion.choices || []).filter(
      (_, i) => i !== index,
    );
    setEditedQuestion((prev) => ({
      ...prev,
      choices: updatedChoices,
    }));
  };

  const addStatement = () => {
    setEditedQuestion((prev) => ({
      ...prev,
      statements: [...(prev.statements || []), ""],
    }));
  };

  const removeStatement = (index: number) => {
    const updatedStatements = (editedQuestion.statements || []).filter(
      (_, i) => i !== index,
    );
    setEditedQuestion((prev) => ({
      ...prev,
      statements: updatedStatements,
    }));
  };

  const handleSave = async () => {
    // Ensure tId is included in edited question
    const finalQuestion = {
      ...editedQuestion,
      tId: selectedTopicIds,
    };

    // Validate before saving
    const errors = validateQuestionData(finalQuestion);
    if (errors.length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);
    setError(null);
    setValidationErrors([]);

    try {
      // Update in Firebase
      await updateQuestionByQId(question.qId, finalQuestion);

      // Call onSave with updated question
      onSave({
        ...question,
        ...finalQuestion,
      } as Question);

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save question");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box w-11/12 max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">
            {t("modal.editQuestion", "Edit Question")} (ID: {question.qId})
          </h3>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
            disabled={loading}
          >
            <FaTimes />
          </button>
        </div>

        {/* Metadata (Now Editable) */}
        <div className="form-control mb-4">
          <label className="label">
            <span className="label-text font-semibold">Metadata</span>
          </label>
          <div className="grid grid-cols-2 gap-4">
            {/* Year */}
            <div className="form-control">
              <label className="label">
                <span className="label-text text-sm">Year</span>
              </label>
              <input
                type="number"
                className="input input-bordered input-sm"
                value={editedQuestion.year || ""}
                onChange={(e) =>
                  handleInputChange("year", parseInt(e.target.value, 10))
                }
                disabled={loading}
              />
            </div>

            {/* Question Number */}
            <div className="form-control">
              <label className="label">
                <span className="label-text text-sm">Question #</span>
              </label>
              <input
                type="number"
                className="input input-bordered input-sm"
                value={editedQuestion.qNum || ""}
                onChange={(e) =>
                  handleInputChange("qNum", parseInt(e.target.value, 10))
                }
                disabled={loading}
              />
            </div>

            {/* Paper */}
            <div className="form-control">
              <label className="label">
                <span className="label-text text-sm">Paper</span>
              </label>
              <input
                type="number"
                className="input input-bordered input-sm"
                value={editedQuestion.paper || ""}
                onChange={(e) =>
                  handleInputChange("paper", parseInt(e.target.value, 10))
                }
                disabled={loading}
              />
            </div>

            {/* HK Percent */}
            <div className="form-control">
              <label className="label">
                <span className="label-text text-sm">HK %</span>
              </label>
              <input
                type="number"
                className="input input-bordered input-sm"
                step="0.1"
                value={editedQuestion.hkPercent || ""}
                onChange={(e) =>
                  handleInputChange("hkPercent", parseFloat(e.target.value))
                }
                disabled={loading}
              />
            </div>
          </div>
        </div>

        {/* Topics Selector */}
        <div className="form-control mb-4">
          <label className="label">
            <span className="label-text font-semibold">
              {t("modal.topics", "Topics")}
            </span>
          </label>
          {topicsLoading ? (
            <div className="text-center py-4">
              <span className="loading loading-spinner loading-sm" />
            </div>
          ) : topics.length > 0 ? (
            <div className="grid grid-cols-1 gap-y-2 bg-base-200 p-3 rounded max-h-64 overflow-y-auto">
              {topics.map((topic) => (
                <label key={topic.tId} className="label cursor-pointer gap-2">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm"
                    checked={selectedTopicIds.includes(topic.tId)}
                    onChange={() => handleTopicToggle(topic.tId)}
                    disabled={loading}
                  />
                  <span className="label-text text-sm">
                    {topic.tTitleC} / {topic.tTitleE}
                  </span>
                </label>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-base-content/60">
              No topics available
            </div>
          )}
        </div>

        {/* Question Text */}
        <div className="form-control mb-4">
          <label className="label">
            <span className="label-text">
              {t("modal.questionText", "Question Text")}
            </span>
          </label>
          <textarea
            className="textarea textarea-bordered"
            rows={3}
            value={editedQuestion.qText || ""}
            onChange={(e) => handleInputChange("qText", e.target.value)}
            disabled={loading}
            placeholder="Enter question text..."
          />
        </div>

        {/* Statements (if applicable) */}
        {editedQuestion.isStatements && (
          <div className="form-control mb-4">
            <label className="label">
              <span className="label-text">
                {t("modal.statements", "Statements")}
              </span>
              <button
                className="btn btn-xs btn-primary"
                onClick={addStatement}
                disabled={loading}
              >
                <FaPlus /> Add
              </button>
            </label>
            <div className="space-y-2">
              {(editedQuestion.statements || []).map((stmt, idx) => (
                <div key={idx} className="flex gap-2">
                  <span className="label-text flex-none pt-2">
                    {String.fromCharCode(73 + idx)}.
                  </span>
                  <textarea
                    className="textarea textarea-bordered flex-1"
                    rows={2}
                    value={stmt || ""}
                    onChange={(e) => handleStatementChange(idx, e.target.value)}
                    disabled={loading}
                    placeholder={`Statement ${idx + 1}...`}
                  />
                  <button
                    className="btn btn-xs btn-error"
                    onClick={() => removeStatement(idx)}
                    disabled={loading}
                  >
                    <FaTrash />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Choices */}
        <div className="form-control mb-4">
          <label className="label">
            <span className="label-text">{t("modal.choices", "Choices")}</span>
            <button
              className="btn btn-xs btn-primary"
              onClick={addChoice}
              disabled={loading}
            >
              <FaPlus /> Add
            </button>
          </label>
          <div className="space-y-2">
            {(editedQuestion.choices || []).map((choice, idx) => (
              <div key={idx} className="flex gap-2">
                <span className="label-text flex-none pt-2">
                  {String.fromCharCode(65 + idx)}.
                </span>
                <textarea
                  className="textarea textarea-bordered flex-1"
                  rows={2}
                  value={choice || ""}
                  onChange={(e) => handleChoiceChange(idx, e.target.value)}
                  disabled={loading}
                  placeholder={`Choice ${String.fromCharCode(65 + idx)}...`}
                />
                <button
                  className="btn btn-xs btn-error"
                  onClick={() => removeChoice(idx)}
                  disabled={loading}
                >
                  <FaTrash />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Answer */}
        <div className="form-control mb-4">
          <label className="label">
            <span className="label-text">{t("modal.answer", "Answer")}</span>
          </label>
          <input
            type="text"
            className="input input-bordered"
            value={editedQuestion.ans || ""}
            onChange={(e) => handleInputChange("ans", e.target.value)}
            disabled={loading}
            placeholder="e.g., A, B, C, D..."
          />
        </div>

        {/* Error Messages */}
        {error && (
          <div className="alert alert-error mb-4">
            <span>{error}</span>
          </div>
        )}

        {validationErrors.length > 0 && (
          <div className="alert alert-warning mb-4">
            <ul className="list-disc list-inside">
              {validationErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Buttons */}
        <div className="modal-action">
          <button className="btn" onClick={onClose} disabled={loading}>
            {t("modal.cancel", "Cancel")}
          </button>
          <button
            className="btn btn-primary"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="loading loading-spinner loading-sm" />
                Saving...
              </>
            ) : (
              t("modal.save", "Save Changes")
            )}
          </button>
        </div>
      </div>

      {/* Modal backdrop */}
      <div className="modal-backdrop" onClick={onClose} />
    </div>
  );
};

export default EditQuestionModal;
