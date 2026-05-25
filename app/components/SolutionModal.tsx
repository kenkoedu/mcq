import React from 'react';
import { useTranslation } from 'react-i18next';
import MarkdownRenderer from './MarkdownRenderer';
import type { Question } from '~/types';
import { FaTimes } from 'react-icons/fa';

interface SolutionModalProps {
  question: Question;
  isOpen: boolean;
  onClose: () => void;
}

const SolutionModal: React.FC<SolutionModalProps> = ({
  question,
  isOpen,
  onClose,
}) => {
  const { i18n, t } = useTranslation();

  if (!isOpen) return null;

  // Determine which solution to display based on language
  const solution = i18n.language.startsWith('zh')
    ? question.solutionC
    : question.solutionE;

  const solutionTitle = i18n.language.startsWith('zh') ? '解答' : 'Solution';

  return (
    <div className="modal modal-open">
      <div className="modal-box w-11/12 max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">
            {solutionTitle} (Q{question.qId})
          </h3>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
          >
            <FaTimes />
          </button>
        </div>

        {solution ? (
          <div className="prose prose-sm max-w-none">
            <MarkdownRenderer>{solution}</MarkdownRenderer>
          </div>
        ) : (
          <div className="alert alert-info">
            <span>
              {i18n.language.startsWith('zh')
                ? '此问题没有解答。'
                : 'No solution available for this question.'}
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="modal-action">
          <button
            className="btn"
            onClick={onClose}
          >
            {t('modal.close', 'Close')}
          </button>
        </div>
      </div>

      {/* Modal backdrop */}
      <div className="modal-backdrop" onClick={onClose} />
    </div>
  );
};

export default SolutionModal;
