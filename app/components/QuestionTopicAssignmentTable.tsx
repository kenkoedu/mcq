import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { db } from '~/firebaseConfig';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  writeBatch,
  orderBy,
} from 'firebase/firestore';
import Select from 'react-select';
import type { Topic, Subtopic, Question } from '~/types';
import { FaFilter, FaSync } from 'react-icons/fa';

type TopicWithId = Topic & { id: string };
type QuestionWithId = Question & { id: string };
type SelectOption = { value: number; label: string };

interface QuestionTopicAssignmentTableProps {
  t: (key: string, fallback?: string) => string;
}

type ViewMode = 'by-topic' | 'by-year' | 'full-table';

export default function QuestionTopicAssignmentTable({
  t,
}: QuestionTopicAssignmentTableProps) {
  const { i18n } = useTranslation(); // Get i18n for language detection
  const [viewMode, setViewMode] = useState<ViewMode>('by-topic');
  const [questions, setQuestions] = useState<QuestionWithId[]>([]);
  const [topics, setTopics] = useState<TopicWithId[]>([]);
  const [subtopics, setSubtopics] = useState<Subtopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter states
  const [selectedTopic, setSelectedTopic] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);

  // Edited assignments
  const [editedAssignments, setEditedAssignments] = useState<{
    [qId: string]: number[];
  }>({});

  // Bulk selection
  const [selectedQuestions, setSelectedQuestions] = useState<Set<string>>(new Set());
  const [bulkTopicIds, setBulkTopicIds] = useState<number[]>([]);

  // Lazy loading
  const [displayedCount, setDisplayedCount] = useState(50);
  const tableEndRef = useRef<HTMLDivElement>(null);

  const questionsCollectionRef = collection(db, 'questions');
  const topicsCollectionRef = collection(db, 'topics');
  const subtopicsCollectionRef = collection(db, 'subtopics');

  // Fetch all data
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch topics
      const topicsQuery = query(topicsCollectionRef, orderBy('tId'));
      const topicsSnapshot = await getDocs(topicsQuery);
      const topicsData = topicsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as TopicWithId));
      setTopics(topicsData);

      // Fetch subtopics
      const subtopicsQuery = query(subtopicsCollectionRef, orderBy('stId'));
      const subtopicsSnapshot = await getDocs(subtopicsQuery);
      const subtopicsData = subtopicsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as Subtopic));
      setSubtopics(subtopicsData);

      // Fetch all questions
      const questionsQuery = query(questionsCollectionRef, orderBy('year'), orderBy('qNum'));
      const questionsSnapshot = await getDocs(questionsQuery);
      const questionsData = questionsSnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      } as QuestionWithId));
      setQuestions(questionsData);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError(t('pages.admin.errors.fetchData', 'Failed to fetch data'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Get filtered questions based on view mode and filters
  const getFilteredQuestions = (): QuestionWithId[] => {
    let filtered = questions;

    if (viewMode === 'by-topic' && selectedTopic !== null) {
      filtered = questions.filter((q) => q.tId && q.tId.includes(selectedTopic));
    } else if (viewMode === 'by-year' && selectedYear !== null) {
      filtered = questions.filter((q) => q.year === selectedYear);
    }

    return filtered.sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      return a.qNum - b.qNum;
    });
  };

  const filteredQuestions = getFilteredQuestions();

  // Intersection observer for lazy loading
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && displayedCount < filteredQuestions.length) {
          setDisplayedCount(prev => Math.min(prev + 50, filteredQuestions.length));
        }
      },
      { threshold: 0.1 }
    );

    if (tableEndRef.current) {
      observer.observe(tableEndRef.current);
    }

    return () => {
      if (tableEndRef.current) {
        observer.unobserve(tableEndRef.current);
      }
    };
  }, [displayedCount, filteredQuestions.length]);

  const topicOptions: SelectOption[] = topics.map((t) => ({
    value: t.tId,
    label: `${t.tId} - ${t.tTitleE} / ${t.tTitleC}`,
  }));

  const yearOptions = Array.from(new Set(questions.map((q) => q.year)))
    .sort((a, b) => b - a)
    .map((year) => ({
      value: year,
      label: year.toString(),
    }));

  // Helper function to generate Chinese question image URL
  const getQuestionImageUrl = (qId: number): string => {
    return new URL(`../assets/images/questions/${qId}c.png`, import.meta.url).href;
  };

  const handleAssignmentChange = (questionId: string, selectedOptions: readonly SelectOption[]) => {
    const assignedTopicIds = selectedOptions.map((option) => option.value);
    setEditedAssignments((prev) => ({
      ...prev,
      [questionId]: assignedTopicIds,
    }));
  };

  const handleSelectQuestion = (questionId: string) => {
    const newSelected = new Set(selectedQuestions);
    if (newSelected.has(questionId)) {
      newSelected.delete(questionId);
    } else {
      newSelected.add(questionId);
    }
    setSelectedQuestions(newSelected);
  };

  const handleSelectAllVisible = () => {
    const allSelected = filteredQuestions.every((q) => selectedQuestions.has(q.id));

    const newSelected = new Set(selectedQuestions);
    filteredQuestions.forEach((q) => {
      if (allSelected) {
        newSelected.delete(q.id);
      } else {
        newSelected.add(q.id);
      }
    });
    setSelectedQuestions(newSelected);
  };

  const handleApplyBulkAssignment = async () => {
    if (selectedQuestions.size === 0) {
      setError(t('pages.admin.errors.selectQuestions', 'Please select at least one question'));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const batch = writeBatch(db);

      selectedQuestions.forEach((questionId) => {
        const questionRef = doc(questionsCollectionRef, questionId);
        batch.update(questionRef, { tId: bulkTopicIds });
      });

      await batch.commit();
      setSelectedQuestions(new Set());
      setBulkTopicIds([]);
      await fetchData();
    } catch (err) {
      console.error('Error updating assignments:', err);
      setError(t('pages.admin.errors.updateFailed', 'Failed to update assignments'));
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAssignments = async () => {
    const assignmentEntries = Object.entries(editedAssignments);
    if (assignmentEntries.length === 0) {
      setError(t('pages.admin.errors.noChanges', 'No changes to save'));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const batch = writeBatch(db);

      assignmentEntries.forEach(([questionId, topicIds]) => {
        const questionRef = doc(questionsCollectionRef, questionId);
        batch.update(questionRef, { tId: topicIds });
      });

      await batch.commit();
      setEditedAssignments({});
      await fetchData();
    } catch (err) {
      console.error('Error saving assignments:', err);
      setError(t('pages.admin.errors.saveFailed', 'Failed to save assignments'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* View Mode Selector - Compact */}
      <div className="flex gap-2 flex-wrap mb-2">
        <button
          className={`btn btn-xs ${viewMode === 'by-topic' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => {
            setViewMode('by-topic');
            setSelectedYear(null);
          }}
        >
          {t('pages.admin.filters.byTopic', 'By Topic')}
        </button>
        <button
          className={`btn btn-xs ${viewMode === 'by-year' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => {
            setViewMode('by-year');
            setSelectedTopic(null);
          }}
        >
          {t('pages.admin.filters.byYear', 'By Year')}
        </button>
        <button
          className={`btn btn-xs ${viewMode === 'full-table' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => {
            setViewMode('full-table');
            setSelectedTopic(null);
            setSelectedYear(null);
          }}
        >
          {t('pages.admin.filters.allQuestions', 'All')}
        </button>
      </div>

      {/* Error Display */}
      {error && <div className="alert alert-error alert-sm">{error}</div>}

      {/* Filter Controls - Compact */}
      {viewMode === 'by-topic' && (
        <div className="mb-2">
          <div className="form-control">
            <Select
              options={topicOptions}
              value={selectedTopic !== null ? topicOptions.find((o) => o.value === selectedTopic) : null}
              onChange={(option) => setSelectedTopic(option?.value ?? null)}
              isClearable
              isSearchable
              className="react-select-container"
              classNamePrefix="react-select"
            />
          </div>
        </div>
      )}

      {viewMode === 'by-year' && (
        <div className="mb-2">
          <div className="form-control">
            <Select
              options={yearOptions}
              value={selectedYear !== null ? yearOptions.find((o) => o.value === selectedYear) : null}
              onChange={(option) => setSelectedYear(option?.value ?? null)}
              isClearable
              isSearchable
              className="react-select-container"
              classNamePrefix="react-select"
            />
          </div>
        </div>
      )}

      {/* Bulk Assignment Section - Compact */}
      <div className="bg-blue-50 border border-blue-200 p-2 rounded mb-2">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={
                selectedQuestions.size > 0 &&
                filteredQuestions.every((q) => selectedQuestions.has(q.id))
              }
              onChange={handleSelectAllVisible}
              className="checkbox checkbox-sm checkbox-primary"
            />
            <label className="text-sm">
              {t('pages.admin.selectAll', 'Select All')}{' '}
              <span className="text-xs text-base-content/60">
                ({selectedQuestions.size})
              </span>
            </label>
          </div>

          <Select
            isMulti
            options={topicOptions}
            value={topicOptions.filter((o) => bulkTopicIds.includes(o.value))}
            onChange={(options) => setBulkTopicIds(options ? options.map((o) => o.value) : [])}
            className="react-select-container react-select-sm"
            classNamePrefix="react-select"
            maxMenuHeight={150}
          />

          <button
            onClick={handleApplyBulkAssignment}
            disabled={selectedQuestions.size === 0 || bulkTopicIds.length === 0 || saving}
            className="btn btn-primary btn-sm w-full"
          >
            {saving ? (
              <>
                <span className="loading loading-spinner loading-xs" />
                {t('pages.admin.applying', 'Applying...')}
              </>
            ) : (
              t('pages.admin.applyToSelected', 'Apply')
            )}
          </button>
        </div>
      </div>

      {/* Questions Table - Flex Layout - Expanded */}
      <div className="flex-1 card bg-base-100 shadow-lg flex flex-col min-h-0">
        <div className="p-4 flex justify-between items-center border-b sticky top-0 bg-base-100 z-10">
          <h3 className="font-semibold">
            {t('pages.admin.questions', 'Questions')} ({filteredQuestions.length})
          </h3>
          <button onClick={fetchData} className="btn btn-sm btn-ghost">
            <FaSync />
          </button>
        </div>

        {/* Header Row */}
        <div className="flex gap-2 p-2 bg-base-200 font-semibold text-xs sticky top-16 z-10">
          <div className="w-10 flex-shrink-0">
            <input
              type="checkbox"
              checked={
                selectedQuestions.size > 0 &&
                filteredQuestions.slice(0, displayedCount).every((q) => selectedQuestions.has(q.id))
              }
              onChange={handleSelectAllVisible}
              className="checkbox checkbox-sm"
            />
          </div>
          <div className="w-20 flex-shrink-0">{t('pages.admin.qId', 'Q ID')}</div>
          <div className="w-16 flex-shrink-0">{t('pages.admin.image', 'Image')}</div>
          <div className="min-w-64 flex-grow">{t('pages.admin.assignTopics', 'Assign Topics')}</div>
        </div>

        {/* Data Rows - with flex-1 to fill available space */}
        <div className="flex-1 overflow-y-auto">
          {filteredQuestions.slice(0, displayedCount).map((question) => (
            <div key={question.id} className="flex gap-2 p-2 border-b hover:bg-base-200 items-center">
              <div className="w-10 flex-shrink-0">
                <input
                  type="checkbox"
                  checked={selectedQuestions.has(question.id)}
                  onChange={() => handleSelectQuestion(question.id)}
                  className="checkbox checkbox-sm"
                />
              </div>
              <div className="w-20 flex-shrink-0 font-semibold text-xs">
                {question.year}-Q{question.qNum}
              </div>
              <div className="w-16 flex-shrink-0">
                <div className="relative group">
                  <img
                    src={getQuestionImageUrl(question.qId)}
                    alt={`Q${question.qNum}`}
                    className="w-16 h-16 object-cover rounded border cursor-pointer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <img
                    src={getQuestionImageUrl(question.qId)}
                    alt={`Q${question.qNum} - Large`}
                    className="hidden group-hover:block absolute left-0 top-0 w-96 h-auto z-20 border-2 border-primary shadow-lg rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              </div>
              <div className="min-w-64 flex-grow">
                <Select
                  isMulti
                  options={topicOptions}
                  value={topicOptions.filter((o) =>
                    (editedAssignments[question.id] ?? question.tId).includes(o.value),
                  )}
                  onChange={(options) =>
                    handleAssignmentChange(
                      question.id,
                      options || [],
                    )
                  }
                  className="react-select-container react-select-sm"
                  classNamePrefix="react-select"
                  isSearchable
                  maxMenuHeight={150}
                />
              </div>
            </div>
          ))}
          <div ref={tableEndRef} className="p-2 text-center text-xs">
            {displayedCount < filteredQuestions.length && (
              <p className="text-base-content/60">
                Showing {displayedCount} of {filteredQuestions.length}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Save Button */}
      {Object.keys(editedAssignments).length > 0 && (
        <div className="card bg-yellow-50 border-2 border-yellow-200 p-4">
          <div className="flex justify-between items-center">
            <p className="font-semibold">
              {t('pages.admin.unsavedChanges', 'Unsaved Changes')}{' '}
              <span className="text-sm text-base-content/60">
                ({Object.keys(editedAssignments).length} questions)
              </span>
            </p>
            <button
              onClick={handleSaveAssignments}
              disabled={saving}
              className="btn btn-success"
            >
              {saving ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  {t('pages.admin.saving', 'Saving...')}
                </>
              ) : (
                t('pages.admin.saveChanges', 'Save Changes')
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
