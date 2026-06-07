import { supabase } from "~/supabaseClient";
import type { Question } from "~/types";

const QUESTION_COLUMNS =
  "q_id,year,paper,q_num,q_text,is_statements,statements,choices,has_image,ans,hk_percent,tikz,solution_c,solution_e,st_ids";

type QuestionRow = {
  q_id: number;
  year: number;
  paper: number;
  q_num: number;
  q_text: string;
  is_statements: boolean;
  statements: string[] | null;
  choices: string[] | null;
  has_image: boolean;
  ans: string;
  hk_percent: number;
  tikz: string | null;
  solution_c: string | null;
  solution_e: string | null;
  st_ids: number[] | null;
};

type QuestionTopicRow = {
  q_id: number;
  t_id: number;
};

type QuestionTopicWithQuestionRow = QuestionTopicRow & {
  questions: QuestionRow | QuestionRow[] | null;
};

export type QuestionWithId = Question & { id: string };

function normalizeNumberArray(
  values: Array<number | string | null | undefined>,
): number[] {
  return Array.from(
    new Set(values.map((value) => Number(value)).filter(Number.isFinite)),
  ).sort((a, b) => a - b);
}

function rowToQuestion(row: QuestionRow, topicIds: number[] = []): Question {
  return {
    qId: Number(row.q_id),
    year: Number(row.year),
    paper: Number(row.paper),
    qNum: Number(row.q_num),
    qText: row.q_text ?? "",
    isStatements: Boolean(row.is_statements),
    statements: Array.isArray(row.statements) ? row.statements : [],
    choices: Array.isArray(row.choices) ? row.choices : [],
    hasImage: Boolean(row.has_image),
    ans: row.ans ?? "",
    hkPercent: Number(row.hk_percent ?? 0),
    tikz: row.tikz ?? undefined,
    solutionC: row.solution_c ?? undefined,
    solutionE: row.solution_e ?? undefined,
    stIds: Array.isArray(row.st_ids) ? normalizeNumberArray(row.st_ids) : [],
    tId: normalizeNumberArray(topicIds),
  };
}

function questionToRow(question: Question): QuestionRow {
  return {
    q_id: question.qId,
    year: question.year,
    paper: question.paper,
    q_num: question.qNum,
    q_text: question.qText,
    is_statements: question.isStatements,
    statements: question.statements ?? [],
    choices: question.choices ?? [],
    has_image: question.hasImage,
    ans: question.ans,
    hk_percent: question.hkPercent,
    tikz: question.tikz ?? null,
    solution_c: question.solutionC ?? null,
    solution_e: question.solutionE ?? null,
    st_ids: question.stIds ?? [],
  };
}

function toUpdateRow(updates: Partial<Question>): Partial<QuestionRow> {
  const payload: Partial<QuestionRow> = {};

  if (updates.year !== undefined) payload.year = updates.year;
  if (updates.paper !== undefined) payload.paper = updates.paper;
  if (updates.qNum !== undefined) payload.q_num = updates.qNum;
  if (updates.qText !== undefined) payload.q_text = updates.qText;
  if (updates.isStatements !== undefined)
    payload.is_statements = updates.isStatements;
  if (updates.statements !== undefined) payload.statements = updates.statements;
  if (updates.choices !== undefined) payload.choices = updates.choices;
  if (updates.hasImage !== undefined) payload.has_image = updates.hasImage;
  if (updates.ans !== undefined) payload.ans = updates.ans;
  if (updates.hkPercent !== undefined) payload.hk_percent = updates.hkPercent;
  if (updates.tikz !== undefined) payload.tikz = updates.tikz ?? null;
  if (updates.solutionC !== undefined)
    payload.solution_c = updates.solutionC ?? null;
  if (updates.solutionE !== undefined)
    payload.solution_e = updates.solutionE ?? null;
  if (updates.stIds !== undefined) payload.st_ids = updates.stIds;

  return payload;
}

function addTopicToMap(
  topicIdsByQuestionId: Map<number, number[]>,
  qId: number,
  tId: number,
) {
  const current = topicIdsByQuestionId.get(qId) ?? [];
  topicIdsByQuestionId.set(qId, normalizeNumberArray([...current, tId]));
}

async function getAllTopicIdsByQuestionId(): Promise<Map<number, number[]>> {
  const { data, error } = await supabase
    .from("question_topics")
    .select("q_id,t_id");

  if (error) throw error;

  const topicIdsByQuestionId = new Map<number, number[]>();
  for (const row of (data ?? []) as QuestionTopicRow[]) {
    const qId = Number(row.q_id);
    const tId = Number(row.t_id);
    if (Number.isFinite(qId) && Number.isFinite(tId)) {
      addTopicToMap(topicIdsByQuestionId, qId, tId);
    }
  }

  return topicIdsByQuestionId;
}

function nestedQuestion(row: QuestionTopicWithQuestionRow): QuestionRow | null {
  if (Array.isArray(row.questions)) return row.questions[0] ?? null;
  return row.questions ?? null;
}

async function getQuestionsForTopic(condition: {
  tId: number;
  year?: number;
  years?: number[];
}): Promise<Question[]> {
  let query = supabase
    .from("question_topics")
    .select(`q_id,t_id,questions!inner(${QUESTION_COLUMNS})`)
    .eq("t_id", condition.tId);

  if (Array.isArray(condition.years) && condition.years.length > 0) {
    query = query.in("questions.year", condition.years);
  } else if (typeof condition.year === "number") {
    query = query.eq("questions.year", condition.year);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as QuestionTopicWithQuestionRow[];
  const questionsById = new Map<number, QuestionRow>();
  const topicIdsByQuestionId = await getAllTopicIdsByQuestionId();

  for (const row of rows) {
    const question = nestedQuestion(row);
    if (!question) continue;
    questionsById.set(Number(question.q_id), question);
    addTopicToMap(topicIdsByQuestionId, Number(row.q_id), Number(row.t_id));
  }

  return Array.from(questionsById.values())
    .map((question) =>
      rowToQuestion(
        question,
        topicIdsByQuestionId.get(Number(question.q_id)) ?? [condition.tId],
      ),
    )
    .sort((a, b) => a.year - b.year || a.qNum - b.qNum);
}

async function replaceQuestionTopics(
  qId: number,
  topicIds: number[],
): Promise<void> {
  const normalizedTopicIds = normalizeNumberArray(topicIds);

  const { data: existingRows, error: existingError } = await supabase
    .from("question_topics")
    .select("t_id")
    .eq("q_id", qId);

  if (existingError) {
    throw new Error(
      `Failed to fetch topics for question ${qId}: ${existingError.message}`,
    );
  }

  const existingTopicIds = normalizeNumberArray(
    (existingRows ?? []).map((row) =>
      Number((row as Pick<QuestionTopicRow, "t_id">).t_id),
    ),
  );
  const desiredTopicIds = new Set(normalizedTopicIds);
  const existingTopicIdSet = new Set(existingTopicIds);

  const topicIdsToDelete = existingTopicIds.filter(
    (topicId) => !desiredTopicIds.has(topicId),
  );
  const topicIdsToInsert = normalizedTopicIds.filter(
    (topicId) => !existingTopicIdSet.has(topicId),
  );

  if (topicIdsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from("question_topics")
      .delete()
      .eq("q_id", qId)
      .in("t_id", topicIdsToDelete);

    if (deleteError) {
      throw new Error(
        `Failed to remove topics for question ${qId}: ${deleteError.message}`,
      );
    }
  }

  if (topicIdsToInsert.length > 0) {
    const rows = topicIdsToInsert.map((tId) => ({ q_id: qId, t_id: tId }));
    const { error: insertError } = await supabase
      .from("question_topics")
      .insert(rows);

    if (insertError) {
      throw new Error(
        `Failed to add topics for question ${qId}: ${insertError.message}`,
      );
    }
  }
}

export const getQuestionsFromSupabase = async (condition: {
  year?: number;
  years?: number[];
  tId?: number;
}): Promise<Question[]> => {
  if (typeof condition.tId === "number") {
    return getQuestionsForTopic({
      tId: condition.tId,
      year: condition.year,
      years: condition.years,
    });
  }

  let query = supabase.from("questions").select(QUESTION_COLUMNS);

  if (Array.isArray(condition.years) && condition.years.length > 0) {
    query = query.in("year", condition.years);
  } else if (typeof condition.year === "number") {
    query = query.eq("year", condition.year);
  }

  query = query
    .order("year", { ascending: true })
    .order("q_num", { ascending: true });

  const { data, error } = await query;
  if (error) throw error;

  const rows = (data ?? []) as QuestionRow[];
  const topicIdsByQuestionId = await getAllTopicIdsByQuestionId();

  return rows.map((row) =>
    rowToQuestion(row, topicIdsByQuestionId.get(Number(row.q_id)) ?? []),
  );
};

export const getAllQuestionsFromSupabase = async (): Promise<Question[]> => {
  return getQuestionsFromSupabase({});
};

export const updateQuestionByQId = async (
  qId: number,
  updates: Partial<Question>,
): Promise<void> => {
  const { tId, ...baseUpdates } = updates;
  const payload = toUpdateRow(baseUpdates);

  if (Object.keys(payload).length > 0) {
    const { error } = await supabase
      .from("questions")
      .update(payload)
      .eq("q_id", qId);

    if (error) {
      console.error(`Error updating question ${qId}:`, error);
      throw new Error(`Failed to update question: ${error.message}`);
    }
  }

  if (tId !== undefined) {
    await replaceQuestionTopics(qId, tId);
  }
};

export const updateQuestionTopicsByQIds = async (
  updates: Array<{ qId: number; tId: number[] }>,
): Promise<void> => {
  for (const item of updates) {
    await replaceQuestionTopics(item.qId, item.tId);
  }
};

export const updateQuestionSubtopicsByQIds = async (
  updates: Array<{ qId: number; stIds: number[] }>,
): Promise<void> => {
  for (const item of updates) {
    const { error } = await supabase
      .from("questions")
      .update({ st_ids: item.stIds })
      .eq("q_id", item.qId);

    if (error) throw error;
  }
};

export const upsertQuestionsToSupabase = async (
  questions: Question[],
): Promise<void> => {
  if (questions.length === 0) return;

  const rows = questions.map(questionToRow);
  const { error } = await supabase
    .from("questions")
    .upsert(rows, { onConflict: "q_id" });

  if (error) throw error;

  for (const question of questions) {
    await replaceQuestionTopics(question.qId, question.tId ?? []);
  }
};

export const validateQuestionData = (question: Partial<Question>): string[] => {
  const errors: string[] = [];

  if (
    question.qText !== undefined &&
    typeof question.qText === "string" &&
    question.qText.trim() === ""
  ) {
    errors.push("Question text cannot be empty");
  }

  if (question.choices && Array.isArray(question.choices)) {
    if (question.choices.length === 0) {
      errors.push("At least one choice is required");
    }
    if (
      question.choices.some(
        (choice) => typeof choice === "string" && choice.trim() === "",
      )
    ) {
      errors.push("Choice text cannot be empty");
    }
  }

  if (question.statements && Array.isArray(question.statements)) {
    if (
      question.statements.some(
        (statement) => typeof statement === "string" && statement.trim() === "",
      )
    ) {
      errors.push("Statement text cannot be empty");
    }
  }

  if (
    question.ans !== undefined &&
    typeof question.ans === "string" &&
    question.ans.trim() === ""
  ) {
    errors.push("Answer cannot be empty");
  }

  return errors;
};
