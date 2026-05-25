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
    <div className="space-y-6">
      {/* View Mode Selector */}
      <div className="card bg-base-200 p-4">
        <div className="flex gap-4 flex-wrap">
          <button
            className={`btn btn-sm ${viewMode === 'by-topic' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              setViewMode('by-topic');
              setSelectedYear(null);
            }}
          >
            {t('pages.admin.filters.byTopic', 'Filter by Topic')}
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'by-year' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              setViewMode('by-year');
              setSelectedTopic(null);
            }}
          >
            {t('pages.admin.filters.byYear', 'Filter by Year')}
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'full-table' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => {
              setViewMode('full-table');
              setSelectedTopic(null);
              setSelectedYear(null);
            }}
          >
            {t('pages.admin.filters.allQuestions', 'All Questions')}
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && <div className="alert alert-error">{error}</div>}

      {/* Filter Controls */}
      {viewMode === 'by-topic' && (
        <div className="card bg-base-200 p-4">
          <label className="form-control">
            <div className="label">
              <span className="label-text font-semibold">
                <FaFilter className="inline mr-2" />
                {t('pages.admin.selectTopic', 'Select Topic')}
              </span>
            </div>
            <Select
              options={topicOptions}
              value={selectedTopic !== null ? topicOptions.find((o) => o.value === selectedTopic) : null}
              onChange={(option) => setSelectedTopic(option?.value ?? null)}
              isClearable
              isSearchable
              className="react-select-container"
              classNamePrefix="react-select"
            />
          </label>
        </div>
      )}

      {viewMode === 'by-year' && (
        <div className="card bg-base-200 p-4">
          <label className="form-control">
            <div className="label">
              <span className="label-text font-semibold">
                <FaFilter className="inline mr-2" />
                {t('pages.admin.selectYear', 'Select Year')}
              </span>
            </div>
            <Select
              options={yearOptions}
              value={selectedYear !== null ? yearOptions.find((o) => o.value === selectedYear) : null}
              onChange={(option) => setSelectedYear(option?.value ?? null)}
              isClearable
              isSearchable
              className="react-select-container"
              classNamePrefix="react-select"
            />
          </label>
        </div>
      )}

      {/* Bulk Assignment Section */}
      <div className="card bg-blue-50 border-2 border-blue-200 p-4">
        <h3 className="font-semibold mb-4">
          {t('pages.admin.bulkAssignment', 'Bulk Assignment')}
        </h3>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <input
              type="checkbox"
              checked={
                selectedQuestions.size > 0 &&
                filteredQuestions.every((q) => selectedQuestions.has(q.id))
              }
              onChange={handleSelectAllVisible}
              className="checkbox checkbox-primary"
            />
            <label className="font-semibold">
              {t('pages.admin.selectAll', 'Select All Visible')}{' '}
              <span className="text-sm text-base-content/60">
                ({selectedQuestions.size} selected)
              </span>
            </label>
          </div>

          <div>
            <label className="label">
              <span className="label-text">{t('pages.admin.assignTopics', 'Assign Topics')}</span>
            </label>
            <Select
              isMulti
              options={topicOptions}
              value={topicOptions.filter((o) => bulkTopicIds.includes(o.value))}
              onChange={(options) => setBulkTopicIds(options ? options.map((o) => o.value) : [])}
              className="react-select-container"
              classNamePrefix="react-select"
            />
          </div>

          <button
            onClick={handleApplyBulkAssignment}
            disabled={selectedQuestions.size === 0 || bulkTopicIds.length === 0 || saving}
            className="btn btn-primary w-full"
          >
            {saving ? (
              <>
                <span className="loading loading-spinner loading-sm" />
                {t('pages.admin.applying', 'Applying...')}
              </>
            ) : (
              t('pages.admin.applyToSelected', 'Apply to Selected')
            )}
          </button>
        </div>
      </div>

      {/* Questions Table - Flex Layout */}
      <div className="card bg-base-100 shadow-lg">
        <div className="p-4 flex justify-between items-center border-b sticky top-0 bg-base-100 z-10">
          <h3 className="font-semibold">
            {t('pages.admin.questions', 'Questions')} ({filteredQuestions.length})
          </h3>
          <button onClick={fetchData} className="btn btn-sm btn-ghost">
            <FaSync />
          </button>
        </div>

        {/* Header Row */}
        <div className="flex gap-3 p-3 bg-base-200 font-semibold text-sm sticky top-16 z-10">
          <div className="w-12 flex-shrink-0">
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
          <div className="w-24 flex-shrink-0">{t('pages.admin.image', 'Image')}</div>
          <div className="w-32 flex-shrink-0">{t('pages.admin.currentTopics', 'Current Topics')}</div>
          <div className="min-w-80 flex-grow">{t('pages.admin.assignTopics', 'Assign Topics')}</div>
        </div>

        {/* Data Rows */}
        <div className="overflow-y-auto max-h-96">
          {filteredQuestions.slice(0, displayedCount).map((question) => (
            <div key={question.id} className="flex gap-3 p-3 border-b hover:bg-base-200 items-start">
              <div className="w-12 flex-shrink-0 pt-1">
                <input
                  type="checkbox"
                  checked={selectedQuestions.has(question.id)}
                  onChange={() => handleSelectQuestion(question.id)}
                  className="checkbox checkbox-sm"
                />
              </div>
              <div className="w-20 flex-shrink-0 font-semibold text-sm">
                {question.year}-P{question.paper}Q{question.qNum}
              </div>
              <div className="w-24 flex-shrink-0">
                <div className="relative group">
                  <img
                    src={getQuestionImageUrl(question.qId)}
                    alt={`Q${question.qNum}`}
                    className="w-20 h-20 object-cover rounded border cursor-pointer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                  <img
                    src={getQuestionImageUrl(question.qId)}
                    alt={`Q${question.qNum} - Large`}
                    className="hidden group-hover:block absolute left-0 top-0 w-80 h-auto z-20 border-2 border-primary shadow-lg rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              </div>
              <div className="w-32 flex-shrink-0 text-sm">
                {question.tId && question.tId.length > 0
                  ? question.tId
                    .map((tId) => {
                      const topic = topics.find((t) => t.tId === tId);
                      return topic ? `${tId}` : tId;
                    })
                    .join(', ')
                  : '-'}
              </div>
              <div className="min-w-80 flex-grow">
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
                  className="react-select-container react-select-small"
                  classNamePrefix="react-select"
                  isSearchable
                  maxMenuHeight={200}
                />
              </div>
            </div>
          ))}
          <div ref={tableEndRef} className="p-4 text-center">
            {displayedCount < filteredQuestions.length && (
              <p className="text-sm text-base-content/60">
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
