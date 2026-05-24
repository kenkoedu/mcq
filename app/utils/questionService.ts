import {
  updateDoc,
  query,
  where,
  getDocs
} from "firebase/firestore";
import { db, questionsCollection } from "~/firebaseConfig";
import type { Question } from "~/types";

/**
 * Find a question document by qId and update it in Firestore
 */
export const updateQuestionByQId = async (
  qId: number,
  updates: Partial<Question>
): Promise<void> => {
  try {
    // Query to find the document with matching qId
    const q = query(questionsCollection, where("qId", "==", qId));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      throw new Error(`Question with qId ${qId} not found`);
    }

    // Update the first matching document
    const docRef = querySnapshot.docs[0].ref;
    await updateDoc(docRef, updates as Record<string, any>);
  } catch (err) {
    console.error(`Error updating question ${qId}:`, err);
    throw new Error(`Failed to update question: ${err instanceof Error ? err.message : String(err)}`);
  }
};

/**
 * Validate question data before saving
 */
export const validateQuestionData = (question: Partial<Question>): string[] => {
  const errors: string[] = [];

  if (question.qText !== undefined && typeof question.qText === 'string' && question.qText.trim() === '') {
    errors.push("Question text cannot be empty");
  }

  if (question.choices && Array.isArray(question.choices)) {
    if (question.choices.length === 0) {
      errors.push("At least one choice is required");
    }
    if (question.choices.some(c => typeof c === 'string' && c.trim() === '')) {
      errors.push("Choice text cannot be empty");
    }
  }

  if (question.statements && Array.isArray(question.statements)) {
    if (question.statements.some(s => typeof s === 'string' && s.trim() === '')) {
      errors.push("Statement text cannot be empty");
    }
  }

  if (question.ans !== undefined && typeof question.ans === 'string' && question.ans.trim() === '') {
    errors.push("Answer cannot be empty");
  }

  return errors;
};
