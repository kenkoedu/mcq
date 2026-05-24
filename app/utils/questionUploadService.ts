import { setDoc, doc } from "firebase/firestore";
import { db, questionsCollection } from "~/firebaseConfig";
import type { Question } from "~/types";

/**
 * Validate question object against Question interface
 */
export const validateQuestionStructure = (question: any): string[] => {
  const errors: string[] = [];

  // Required fields
  const requiredFields = ['qId', 'year', 'qNum', 'paper', 'qText', 'choices', 'ans', 'tId', 'hkPercent'];
  for (const field of requiredFields) {
    if (question[field] === undefined || question[field] === null) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Type validation
  if (typeof question.qId !== 'number') errors.push('qId must be a number');
  if (typeof question.year !== 'number') errors.push('year must be a number');
  if (typeof question.qNum !== 'number') errors.push('qNum must be a number');
  if (typeof question.paper !== 'number') errors.push('paper must be a number');
  if (typeof question.qText !== 'string') errors.push('qText must be a string');
  if (!Array.isArray(question.choices)) errors.push('choices must be an array');
  if (typeof question.ans !== 'string') errors.push('ans must be a string');
  if (!Array.isArray(question.tId)) errors.push('tId must be an array');
  if (typeof question.hkPercent !== 'number') errors.push('hkPercent must be a number');
  if (typeof question.isStatements !== 'boolean') errors.push('isStatements must be a boolean');
  if (question.isStatements && !Array.isArray(question.statements)) {
    errors.push('If isStatements is true, statements must be an array');
  }
  if (typeof question.hasImage !== 'boolean') errors.push('hasImage must be a boolean');
  // Note: tikz and stIds are optional and not validated

  return errors;
};

/**
 * Upload multiple questions from JSON file
 * Uses qId as the document ID
 */
export const uploadQuestionsFromJson = async (
  questions: any[]
): Promise<{ success: number; failed: number; errors: Map<number, string[]> }> => {
  const errors = new Map<number, string[]>();
  let successCount = 0;
  let failedCount = 0;

  for (let i = 0; i < questions.length; i++) {
    const question = questions[i];

    try {
      // Validate structure
      const validationErrors = validateQuestionStructure(question);
      if (validationErrors.length > 0) {
        errors.set(i, validationErrors);
        failedCount++;
        continue;
      }

      // Create document reference using qId as the document ID
      const qId = question.qId;
      const docRef = doc(db, "questions", qId.toString());

      // Prepare the question object, ensuring all fields are present
      const questionData: Question = {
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
        // tikz: question.tikz || undefined,
        // stIds: question.stIds || undefined,
      };

      // Upload to Firebase
      await setDoc(docRef, questionData);
      successCount++;
    } catch (err) {
      errors.set(i, [err instanceof Error ? err.message : String(err)]);
      failedCount++;
    }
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
    } else if (typeof parsed === 'object') {
      return [parsed];
    } else {
      throw new Error('JSON must be an object or array of objects');
    }
  } catch (err) {
    throw new Error(`Invalid JSON: ${err instanceof Error ? err.message : String(err)}`);
  }
};
