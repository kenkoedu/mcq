import React from "react";
import type { TFunction } from "i18next";
import { FaCheck, FaHashtag, FaPercent } from "react-icons/fa";

interface DisplaySettingsFormProps {
  showMetadata: boolean;
  showPercent: boolean;
  showAnswer: boolean;
  toggleMetadata: () => void;
  togglePercent: () => void;
  toggleAnswer: () => void;
  sortBy: "year-qnum" | "hkPercent";
  handleSortChange: (event: React.ChangeEvent<HTMLSelectElement>) => void;
  printColumns: number;
  handleColumnsChange: (columns: number) => void;
  t: TFunction;
}

const DisplaySettingsForm: React.FC<DisplaySettingsFormProps> = ({
  showMetadata,
  showPercent,
  showAnswer,
  toggleMetadata,
  togglePercent,
  toggleAnswer,
  sortBy,
  handleSortChange,
  printColumns,
  handleColumnsChange,
  t,
}) => {
  return (
    <fieldset className="fieldset bg-(--surface-container-low)] border border-[var(--outline-variant) rounded-box p-4 text-base-content">
      <legend className="fieldset-legend text-xs tracking-wide uppercase">
        {t("pages.exerciseGenerator.form.settingsLabel", "Display Settings")}
      </legend>
      <label className="label cursor-pointer text-sm">
        <input
          type="checkbox"
          className="toggle toggle-primary"
          checked={showMetadata}
          onChange={toggleMetadata}
        />
        <FaHashtag />
        <span className="label-text">{t("navbar.settings.showMetadata")}</span>
      </label>
      <label
        className={`label cursor-pointer text-sm ${!showMetadata ? "opacity-50" : ""}`}
      >
        <input
          type="checkbox"
          className="toggle toggle-primary"
          checked={showPercent}
          onChange={togglePercent}
          disabled={!showMetadata}
        />
        <FaPercent />
        <span className="label-text">{t("navbar.settings.showPercent")}</span>
      </label>
      <label
        className={`label cursor-pointer text-sm ${!showMetadata ? "opacity-50" : ""}`}
      >
        <input
          type="checkbox"
          className="toggle toggle-primary"
          checked={showAnswer}
          onChange={toggleAnswer}
          disabled={!showMetadata}
        />
        <FaCheck />
        <span className="label-text">{t("navbar.settings.showAnswer")}</span>
      </label>
      <div className="h-px bg-(--outline-variant) my-3"></div>
      {/* Sort Selector */}
      <label
        htmlFor="sort-select"
        className="label text-xs font-medium uppercase tracking-wide text-(--on-surface-variant)"
      >
        {t("pages.exerciseGenerator.form.sortByLabel", "Sort By")}
      </label>
      <select
        id="sort-select"
        className="select select-bordered"
        value={sortBy}
        onChange={handleSortChange}
      >
        <option value="year-qnum">
          {t("pages.exerciseGenerator.form.sortByYearQnum")}
        </option>
        <option value="hkPercent">
          {t("pages.exerciseGenerator.form.sortByHkPercent")}
        </option>
      </select>
      <div className="h-px bg-(--outline-variant) my-3"></div>
      {/* Layout Columns Selector */}
      <label
        htmlFor="columns-select"
        className="label text-xs font-medium uppercase tracking-wide text-(--on-surface-variant)"
      >
        {t("pages.exerciseGenerator.form.columnsLabel", "Layout Columns")}
      </label>
      <select
        id="columns-select"
        className="select select-bordered"
        value={printColumns}
        onChange={(e) => handleColumnsChange(Number(e.target.value))}
      >
        <option value={1}>
          {t("pages.exerciseGenerator.form.columnsOne", "1 Column")}
        </option>
        <option value={2}>
          {t("pages.exerciseGenerator.form.columnsTwo", "2 Columns")}
        </option>
      </select>
    </fieldset>
  );
};

export default DisplaySettingsForm;
