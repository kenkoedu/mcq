import React from "react";
import Select from "react-select";
import type { TFunction } from "i18next";
import type { Topic, Chapter, Textbook } from "~/types";

type SelectOption = { value: number; label: string };

interface TopicSelectorProps {
  topics: Topic[];
  textbooks: Textbook[];
  selectedTextbook: string;
  handleTextbookChange: (tbId: string) => void;
  chapters: Chapter[];
  selectedChapterOptions: readonly SelectOption[];
  selectedTopicOptions: readonly SelectOption[];
  handleChapterChange: (options: readonly SelectOption[]) => void;
  handleTopicChange: (options: readonly SelectOption[]) => void;
  loadingTopics: boolean;
  loadingChapters: boolean;
  showTopicWarning: boolean;
  t: TFunction;
}

const TopicSelector: React.FC<TopicSelectorProps> = ({
  topics,
  textbooks,
  selectedTextbook,
  handleTextbookChange,
  chapters,
  selectedChapterOptions,
  selectedTopicOptions,
  handleChapterChange,
  handleTopicChange,
  loadingTopics,
  loadingChapters,
  showTopicWarning,
  t,
}) => {
  const textbookOptions = React.useMemo(
    () =>
      textbooks.map((tb) => ({
        value: tb.tbId,
        label: `${tb.tbTitleE} (${tb.tbTitleC})`,
      })),
    [textbooks],
  );

  const chapterOptions: SelectOption[] = React.useMemo(
    () =>
      chapters.map((chapter) => ({
        value: chapter.cNum,
        label: `${chapter.cNum}. ${chapter.chTitleE} (${chapter.chTitleC})`,
      })),
    [chapters],
  );

  const filteredTopicOptions: SelectOption[] = React.useMemo(() => {
    const selectedChapterNumbers = selectedChapterOptions.map(
      (option) => option.value,
    );

    // Get all topic IDs associated with the selected chapters
    const associatedTopicIds = new Set(
      chapters
        .filter((chapter) => selectedChapterNumbers.includes(chapter.cNum))
        .flatMap((chapter) => chapter.tIds || []),
    );

    const chapterFilteredTopics = topics.filter(
      (topic) =>
        selectedChapterNumbers.length === 0 ||
        associatedTopicIds.has(topic.tId),
    );
    return chapterFilteredTopics.map((topic) => ({
      value: topic.tId,
      label: `${topic.tTitleC} (${topic.tTitleE})`,
    }));
  }, [topics, chapters, selectedChapterOptions]);

  const isLoading = loadingTopics || loadingChapters;

  return (
    <fieldset className="fieldset bg-[var(--surface-container-low)] border border-[var(--outline-variant)] rounded-box p-4 text-base-content">
      <legend className="fieldset-legend text-xs tracking-wide uppercase">
        {t("pages.exerciseGenerator.form.topicsLabel", "Select Topics")}
      </legend>

      {/* Textbook Selector */}
      <label
        htmlFor="textbook"
        className="label text-xs font-medium uppercase tracking-wide text-[var(--on-surface-variant)]"
      >
        {t("pages.exerciseGenerator.form.textbookLabel", "Textbook")}
      </label>
      <Select<{ value: string; label: string }, false>
        id="textbook"
        instanceId="textbook-select"
        options={textbookOptions}
        value={
          textbookOptions.find((o) => o.value === selectedTextbook) || null
        }
        onChange={(option) => handleTextbookChange(option?.value ?? "")}
        isLoading={loadingChapters}
        className="mt-1 text-lg mb-4"
        classNamePrefix="react-select"
        placeholder={t(
          "pages.exerciseGenerator.form.selectTextbook",
          "Select Textbook",
        )}
      />

      {/* Chapter Selector */}
      <label
        htmlFor="chapters"
        className="label text-xs font-medium uppercase tracking-wide text-[var(--on-surface-variant)]"
      >
        {t("pages.exerciseGenerator.form.chaptersLabel", "Chapters")}
      </label>
      <Select<SelectOption, true>
        id="chapters"
        instanceId="chapters-select"
        isMulti
        options={chapterOptions}
        value={selectedChapterOptions}
        onChange={handleChapterChange}
        isLoading={loadingChapters}
        className="mt-1 text-lg"
        classNamePrefix="react-select"
        placeholder={t(
          "pages.exerciseGenerator.form.selectChapters",
          "Select chapter(s) to filter topics",
        )}
      />

      {/* Topic Selector */}
      <div
        className={`${showTopicWarning ? "tooltip tooltip-warning tooltip-open" : ""}`}
        data-tip={
          showTopicWarning
            ? t("pages.exerciseGenerator.warnings.noTopicSelected")
            : ""
        }
      >
        <div
          className={`${showTopicWarning ? "border-2 border-warning rounded-md p-1" : ""}`}
        >
          <label
            htmlFor="topics"
            className="label text-xs font-medium uppercase tracking-wide text-[var(--on-surface-variant)]"
          >
            {t("pages.exerciseGenerator.form.topicsLabel")}
          </label>
          <Select<SelectOption, true>
            id="topics"
            instanceId="topics-select"
            isMulti
            options={filteredTopicOptions}
            value={selectedTopicOptions}
            onChange={handleTopicChange}
            isLoading={isLoading}
            placeholder={
              selectedChapterOptions.length > 0 &&
              filteredTopicOptions.length === 0 &&
              !isLoading
                ? t("pages.exerciseGenerator.warnings.noTopicsForChapters")
                : t(
                    "pages.exerciseGenerator.form.selectTopics",
                    "Select topic(s)",
                  )
            }
            className="mt-1 text-lg"
            classNamePrefix="react-select"
            isDisabled={
              filteredTopicOptions.length === 0 &&
              selectedChapterOptions.length > 0 &&
              !isLoading
            }
          />
        </div>
      </div>
    </fieldset>
  );
};

export default TopicSelector;
