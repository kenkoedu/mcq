import type { Question } from "~/types";
import { upsertQuestionsToSupabase } from "~/utils/questionService";

/**
 * Validate question object against Question interface
 */
export const validateQuestionStructure = (question: any): string[] => {
  const errors: string[] = [];

  // Required fields
  const requiredFields = [
    "qId",
    "year",
    "qNum",
    "paper",
    "qText",
    "choices",
    "ans",
    "tId",
    "hkPercent",
  ];
  for (const field of requiredFields) {
    if (question[field] === undefined || question[field] === null) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Type validation
  if (typeof question.qId !== "number") errors.push("qId must be a number");
  if (typeof question.year !== "number") errors.push("year must be a number");
  if (typeof question.qNum !== "number") errors.push("qNum must be a number");
  if (typeof question.paper !== "number") errors.push("paper must be a number");
  if (typeof question.qText !== "string") errors.push("qText must be a string");
  if (!Array.isArray(question.choices)) errors.push("choices must be an array");
  if (typeof question.ans !== "string") errors.push("ans must be a string");
  if (!Array.isArray(question.tId)) errors.push("tId must be an array");
  if (typeof question.hkPercent !== "number")
    errors.push("hkPercent must be a number");
  if (typeof question.isStatements !== "boolean")
    errors.push("isStatements must be a boolean");
  if (question.isStatements && !Array.isArray(question.statements)) {
    errors.push("If isStatements is true, statements must be an array");
  }
  if (typeof question.hasImage !== "boolean")
    errors.push("hasImage must be a boolean");
  // Note: tikz and stIds are optional and not validated

  return errors;
};

/**
 * Upload multiple questions from JSON file
 * Uses qId as the document ID
 */
export const uploadQuestionsFromJson = async (
  questions: any[],
): Promise<{
  success: number;
  failed: number;
  errors: Map<number, string[]>;
}> => {
  const errors = new Map<number, string[]>();
  let successCount = 0;
  let failedCount = 0;

  const validated: Question[] = [];
  const sourceIndexes: number[] = [];

  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];

    const validationErrors = validateQuestionStructure(question);
    if (validationErrors.length > 0) {
      errors.set(i, validationErrors);
      failedCount++;
      continue;
    }

    sourceIndexes.push(i);
    validated.push({
      qId: question.qId,
      year: question.year,
      qNum: question.qNum,
      paper: question.paper,
      qText: question.qText,
      choices: question.choices,
      ans: question.ans,
      tId: question.tId,
      hkPercent: question.hkPercent,
      isStatements: question.isStatements || false,
      statements: question.statements || [],
      hasImage: question.hasImage || false,
      tikz: question.tikz || undefined,
      stIds: question.stIds || [],
      solutionC: question.solutionC || undefined,
      solutionE: question.solutionE || undefined,
    });
  }

  try {
    await upsertQuestionsToSupabase(validated);
    successCount = validated.length;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    for (let i = 0; i < validated.length; i++) {
      const originalIndex = sourceIndexes[i];
      if (!errors.has(originalIndex)) {
        errors.set(originalIndex, [message]);
        failedCount++;
      }
    }
    successCount = 0;
  }

  return { success: successCount, failed: failedCount, errors };
};

/**
 * Parse JSON file content
 */
export const parseJsonFile = (content: string): any[] => {
  try {
    const parsed = JSON.parse(content);

    // Handle both array and single object
    if (Array.isArray(parsed)) {
      return parsed;
    } else if (typeof parsed === "object") {
      return [parsed];
    } else {
      throw new Error("JSON must be an object or array of objects");
    }
  } catch (err) {
    throw new Error(
      `Invalid JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
};
