import { getTopicsFromSupabase } from "~/utils/topicService";
import { getQuestionsFromSupabase } from "~/utils/questionService";
import {
  getTextbooksFromSupabase,
  getTextbookById,
} from "~/utils/textbookService";
import type { Question, Topic, Textbook, Chapter } from "~/types"; // Add Chapter type
import type { TFunction } from "i18next";

// export const textbooksCollection = collection(db, "textbooks"); // Export textbooks collection

export const getQuestions = async (condition: {
  year?: number;
  tId?: number;
}): Promise<Question[]> => {
  return getQuestionsFromSupabase(condition);
};

export const fetchQuestions = async (param: {
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  setQuestions: React.Dispatch<React.SetStateAction<Question[]>>;
  condition: { year?: number; tId?: number };
  t: (key: string) => string;
}) => {
  param.setLoading(true);
  param.setError(null);
  try {
    const fetchedQuestions = await getQuestions(param.condition); // Fetch questions for the current year
    param.setQuestions(fetchedQuestions.sort((a, b) => a.qNum - b.qNum)); // Sort by qNum
  } catch (err) {
    console.error("Error fetching data from Supabase:", err);
    param.setError(param.t("errors.fetchError")); // Use translation key for error
  } finally {
    param.setLoading(false);
  }
};

export const fetchTopics = async (param: {
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setError: React.Dispatch<React.SetStateAction<string | null>>;
  setTopics: React.Dispatch<React.SetStateAction<Topic[]>>;
  t: (key: string) => string;
}) => {
  param.setLoading(true);
  param.setError(null);
  try {
    const topics = await getTopicsFromSupabase();
    param.setTopics(topics.map(({ id: _id, ...topic }) => topic));
  } catch (err) {
    console.error("Error fetching data from Supabase:", err);
    param.setError(param.t("errors.fetchError")); // Use translation key for error
  } finally {
    param.setLoading(false);
  }
};

interface FetchTextbooksArgs {
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setTextbooks: (textbooks: Textbook[]) => void;
  t: TFunction; // For potential translated error messages
}

export const fetchTextbooks = async ({
  setLoading,
  setError,
  setTextbooks,
  t,
}: FetchTextbooksArgs): Promise<void> => {
  setLoading(true);
  setError(null);
  try {
    const fetchedTextbooks = await getTextbooksFromSupabase();
    // Ensure chapters are sorted
    const sortedTextbooks = fetchedTextbooks.map((tb) => ({
      ...tb,
      chapters: tb.chapters?.sort((a: any, b: any) => a.cNum - b.cNum) || [],
    }));
    setTextbooks(sortedTextbooks);
  } catch (err) {
    console.error("Error fetching textbooks:", err);
    setError(
      t(
        "error.fetchTextbooks",
        "Failed to fetch textbooks. Please try again later.",
      ),
    );
  } finally {
    setLoading(false);
  }
};

interface FetchChaptersArgs {
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setChapters: (chapters: Chapter[]) => void;
  textbookId: string; // ID of the textbook to fetch chapters from
  t: TFunction;
}

export const fetchChaptersByTextbook = async ({
  setLoading,
  setError,
  setChapters,
  textbookId,
  t,
}: FetchChaptersArgs): Promise<void> => {
  setLoading(true);
  setError(null);
  try {
    const textbookData = await getTextbookById(textbookId);

    if (!textbookData) {
      throw new Error(`Textbook with ID ${textbookId} not found.`);
    }

    const fetchedChapters =
      textbookData.chapters?.sort((a, b) => a.cNum - b.cNum) || [];
    setChapters(fetchedChapters);
  } catch (err: any) {
    console.error(`Error fetching chapters for textbook ${textbookId}:`, err);
    setError(
      t(
        "error.fetchChapters",
        "Failed to fetch chapters. Please try again later.",
      ),
    );
  } finally {
    setLoading(false);
  }
};
