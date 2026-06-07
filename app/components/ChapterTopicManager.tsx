import React, { useState, useEffect } from "react";
import { db } from "~/firebaseConfig";
import { getTopicsFromSupabase } from "~/utils/topicService";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  orderBy,
} from "firebase/firestore";
import Select from "react-select";
import type { Topic, Textbook, Chapter } from "~/types";
import { FaSpinner, FaSave, FaExclamationTriangle } from "react-icons/fa";

type TopicWithId = Topic & { id: string };
type SelectOption = { value: number; label: string };

interface ChapterTopicManagerProps {
  t: (key: string, fallback?: string) => string;
}

interface ChapterWithTopics extends Chapter {
  tIds?: number[];
  textbookId?: string;
}

export default function ChapterTopicManager({ t }: ChapterTopicManagerProps) {
  const [textbooks, setTextbooks] = useState<Textbook[]>([]);
  const [topics, setTopics] = useState<TopicWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTextbook, setSelectedTextbook] = useState<string | null>(null);

  // Store edited chapter-topic mappings
  const [editedMappings, setEditedMappings] = useState<{
    [key: string]: number[]; // key: `${tbId}##${cNum}`
  }>({});

  const textbooksCollectionRef = collection(db, "textbooks");

  // Fetch initial data
  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch topics from Supabase
        const topicsData = await getTopicsFromSupabase();
        setTopics(topicsData);

        // Fetch textbooks
        const textbooksQuery = query(textbooksCollectionRef, orderBy("tbId"));
        const textbooksSnapshot = await getDocs(textbooksQuery);
        const textbooksData = textbooksSnapshot.docs.map(
          (doc) =>
            ({
              ...doc.data(),
            }) as Textbook,
        );
        setTextbooks(textbooksData);
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(t("pages.admin.errors.fetchData", "Failed to fetch data"));
      } finally {
        setLoading(false);
      }
    };

    fetchAllData();
  }, [t]);

  const handleChapterTopicChange = (
    textbookId: string,
    chapterNum: number,
    selectedOptions: readonly SelectOption[],
  ) => {
    const mappingKey = `${textbookId}##${chapterNum}`;
    const selectedTopicIds = selectedOptions.map((o) => o.value);

    setEditedMappings((prev) => ({
      ...prev,
      [mappingKey]: selectedTopicIds,
    }));
  };

  const handleSaveMappings = async () => {
    const mappingEntries = Object.entries(editedMappings);
    if (mappingEntries.length === 0) {
      setError(t("pages.admin.errors.noChanges", "No changes to save"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      for (const [mappingKey, topicIds] of mappingEntries) {
        const [textbookId, chapterNumStr] = mappingKey.split("##");
        const chapterNum = parseInt(chapterNumStr, 10);

        // Find the textbook in local state
        const textbook = textbooks.find((tb) => tb.tbId === textbookId);
        console.log(textbookId);
        if (!textbook) {
          console.warn(`Textbook ${textbookId} not found`);
          continue;
        }

        // Get the textbook document from Firestore
        const textbookQueryResult = query(
          textbooksCollectionRef,
          where("tbId", "==", textbookId),
        );
        const textbookSnapshot = await getDocs(textbookQueryResult);

        if (textbookSnapshot.empty) {
          console.warn(`Textbook ${textbookId} not found in Firestore`);
          continue;
        }

        const textbookDocId = textbookSnapshot.docs[0].id;
        const textbookRef = doc(db, "textbooks", textbookDocId);

        // Update the chapter's tIds in the textbook document
        if (textbook.chapters) {
          const updatedChapters = textbook.chapters.map((ch) => {
            if (ch.cNum === chapterNum) {
              return { ...ch, tIds: topicIds };
            }
            return ch;
          });

          await updateDoc(textbookRef, { chapters: updatedChapters });
        }
      }

      // Refresh textbooks data after save
      const textbooksQuery = query(textbooksCollectionRef, orderBy("tbId"));
      const textbooksSnapshot = await getDocs(textbooksQuery);
      const textbooksData = textbooksSnapshot.docs.map(
        (doc) =>
          ({
            ...doc.data(),
          }) as Textbook,
      );
      setTextbooks(textbooksData);

      setEditedMappings({});
      setSaving(false);
    } catch (err) {
      console.error("Error saving chapter-topic mappings:", err);
      setError(t("pages.admin.errors.saveFailed", "Failed to save mappings"));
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

  const topicOptions: SelectOption[] = topics.map((topic) => ({
    value: topic.tId,
    label: `${topic.tId} - ${topic.tTitleE} / ${topic.tTitleC}`,
  }));

  const textbookOptions = textbooks.map((tb) => ({
    value: tb.tbId,
    label: `${tb.tbTitleE} / ${tb.tbTitleC}`,
  }));

  const currentTextbook = textbooks.find((tb) => tb.tbId === selectedTextbook);

  return (
    <div className="space-y-6">
      {error && (
        <div className="alert alert-error flex items-center gap-2">
          <FaExclamationTriangle />
          <span>{error}</span>
        </div>
      )}

      {/* Textbook Selector */}
      <div className="card bg-base-200 p-4">
        <label className="form-control">
          <div className="label">
            <span className="label-text font-semibold">
              {t("pages.admin.selectTextbook", "Select Textbook")}
            </span>
          </div>
          <Select
            options={textbookOptions}
            value={
              selectedTextbook
                ? textbookOptions.find((o) => o.value === selectedTextbook)
                : null
            }
            onChange={(option) => setSelectedTextbook(option?.value ?? null)}
            isClearable
            isSearchable
            className="react-select-container"
            classNamePrefix="react-select"
          />
        </label>
      </div>

      {/* Chapters and Topics Mapping */}
      {currentTextbook &&
        currentTextbook.chapters &&
        currentTextbook.chapters.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">
              {t("pages.admin.mapChapters", "Map Chapters to Topics")}
            </h3>

            {currentTextbook.chapters.map((chapter) => {
              const mappingKey = `${currentTextbook.tbId}##${chapter.cNum}`;
              const currentTopicIds =
                editedMappings[mappingKey] ??
                (chapter as ChapterWithTopics).tIds ??
                [];

              return (
                <div
                  key={`ch-${chapter.cNum}`}
                  className="card bg-base-200 p-4 border-l-4 border-primary"
                >
                  {currentTextbook.tbId}
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold">
                        {t("pages.admin.chapter", "Chapter")} {chapter.cNum}
                      </h4>
                      <p className="text-sm text-base-content/70">
                        {chapter.chTitleE} / {chapter.chTitleC}
                      </p>
                    </div>

                    <div>
                      <label className="label">
                        <span className="label-text text-sm">
                          {t("pages.admin.assignedTopics", "Assign Topics")}
                        </span>
                      </label>
                      <Select
                        isMulti
                        options={topicOptions}
                        value={topicOptions.filter((o) =>
                          currentTopicIds.includes(o.value),
                        )}
                        onChange={(options) =>
                          handleChapterTopicChange(
                            currentTextbook.tbId,
                            chapter.cNum,
                            options || [],
                          )
                        }
                        className="react-select-container"
                        classNamePrefix="react-select"
                        isSearchable
                        placeholder={t(
                          "pages.admin.selectTopics",
                          "Select topics...",
                        )}
                      />
                    </div>

                    {currentTopicIds.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {currentTopicIds.map((topicId) => {
                          const topic = topics.find((t) => t.tId === topicId);
                          return (
                            <div key={topicId} className="badge badge-primary">
                              {topic
                                ? `${topicId} - ${topic.tTitleE}`
                                : topicId}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      {!currentTextbook && selectedTextbook && (
        <div className="alert alert-info">
          {t("pages.admin.noChapters", "No chapters found for this textbook")}
        </div>
      )}

      {currentTextbook &&
        (!currentTextbook.chapters ||
          currentTextbook.chapters.length === 0) && (
          <div className="alert alert-info">
            {t("pages.admin.noChapters", "No chapters found for this textbook")}
          </div>
        )}

      {/* Save Button */}
      {Object.keys(editedMappings).length > 0 && (
        <div className="card bg-yellow-50 border-2 border-yellow-200 p-4">
          <div className="flex justify-between items-center">
            <p className="font-semibold">
              {t("pages.admin.unsavedChanges", "Unsaved Changes")}{" "}
              <span className="text-sm text-base-content/60">
                ({Object.keys(editedMappings).length} chapters)
              </span>
            </p>
            <button
              onClick={handleSaveMappings}
              disabled={saving}
              className="btn btn-success"
            >
              {saving ? (
                <>
                  <FaSpinner className="animate-spin" />
                  {t("pages.admin.saving", "Saving...")}
                </>
              ) : (
                <>
                  <FaSave />
                  {t("pages.admin.saveChanges", "Save Changes")}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
