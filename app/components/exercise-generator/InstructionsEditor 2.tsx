import React from "react";
import MDEditor from "@uiw/react-md-editor";
import MarkdownRenderer from "~/components/MarkdownRenderer";
import type { TFunction } from "i18next";

interface InstructionsEditorProps {
  title: string;
  setTitle: (value: string) => void;
  instructions: string;
  setInstructions: (value: string) => void;
  instructionsFieldVisible: boolean;
  handleInstructionFieldVisible: (checked: boolean) => void;
  t: TFunction;
}

const InstructionsEditor: React.FC<InstructionsEditorProps> = ({
  title,
  setTitle,
  instructions,
  setInstructions,
  instructionsFieldVisible,
  handleInstructionFieldVisible,
  t,
}) => {
  return (
    <fieldset className="rounded-lg border border-default-300 bg-default-100 p-4 text-base-content">
      <legend className="px-1 text-sm font-semibold">
        {t("pages.exerciseGenerator.form.instructionsLabel")}
      </legend>

      <input
        type="text"
        id="title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t("pages.exerciseGenerator.form.titleLabel")}
        className="w-full rounded-lg border border-default-300 bg-background px-3 py-2"
      />

      <label className="mt-3 inline-flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={instructionsFieldVisible}
          onChange={(e) => handleInstructionFieldVisible(e.target.checked)}
        />
        {t(
          "pages.exerciseGenerator.form.instructionsLabel",
          "Edit Instructions",
        )}
      </label>

      {instructionsFieldVisible && (
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
          <MDEditor
            data-color-mode="light"
            value={instructions}
            onChange={(val) => setInstructions(val || "")}
            className="mt-1 p-2 block w-full rounded-md border-gray-300 shadow-sm"
            preview="edit"
            height={500}
          />
          <div className="prose *:my-1 m-3">
            <MarkdownRenderer>{instructions}</MarkdownRenderer>
          </div>
        </div>
      )}
    </fieldset>
  );
};

export default InstructionsEditor;
