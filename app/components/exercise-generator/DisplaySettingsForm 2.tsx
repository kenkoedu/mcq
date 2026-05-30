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
  t,
}) => {
  return (
    <fieldset className="rounded-lg border border-default-300 bg-default-100 p-4 text-base-content">
      <legend className="px-1 text-sm font-semibold">
        {t("pages.exerciseGenerator.form.settingsLabel", "Display Settings")}
      </legend>

      <label className="mb-2 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={showMetadata}
          onChange={toggleMetadata}
        />
        <FaHashtag />
        <span>{t("navbar.settings.showMetadata")}</span>
      </label>

      <label
        className={`mb-2 flex items-center gap-2 text-sm ${!showMetadata ? "opacity-50" : ""}`}
      >
        <input
          type="checkbox"
          checked={showPercent}
          onChange={togglePercent}
          disabled={!showMetadata}
        />
        <FaPercent />
        <span>{t("navbar.settings.showPercent")}</span>
      </label>

      <label
        className={`mb-3 flex items-center gap-2 text-sm ${!showMetadata ? "opacity-50" : ""}`}
      >
        <input
          type="checkbox"
          checked={showAnswer}
          onChange={toggleAnswer}
          disabled={!showMetadata}
        />
        <FaCheck />
        <span>{t("navbar.settings.showAnswer")}</span>
      </label>

      <hr className="my-3" />

      <label htmlFor="sort-select" className="mb-1 block text-sm font-medium">
        {t("pages.exerciseGenerator.form.sortByLabel", "Sort By")}
      </label>
      <select
        id="sort-select"
        className="w-full rounded-lg border border-default-300 bg-background px-3 py-2"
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
    </fieldset>
  );
};

export default DisplaySettingsForm;
