import { supabase } from "~/supabaseClient";
import type { Topic } from "~/types";

export type TopicWithId = Topic & { id: string };

const TOPIC_COLUMNS = "t_id,t_title_e,t_title_c,is_junior,prereq_t_ids";

type TopicRow = {
  t_id: number;
  t_title_e: string | null;
  t_title_c: string | null;
  is_junior: boolean | null;
  prereq_t_ids: number[] | null;
};

function normalizeNumberArray(values: number[] | null | undefined): number[] {
  if (!Array.isArray(values)) return [];
  return Array.from(
    new Set(values.map((value) => Number(value)).filter(Number.isFinite)),
  ).sort((a, b) => a - b);
}

function rowToTopic(row: TopicRow): TopicWithId {
  return {
    id: String(row.t_id),
    tId: Number(row.t_id),
    tTitleE: row.t_title_e ?? "",
    tTitleC: row.t_title_c ?? "",
    isJunior: Boolean(row.is_junior ?? false),
    prereqTIds: normalizeNumberArray(row.prereq_t_ids),
  };
}

function topicToUpsertRow(topic: Topic): Partial<TopicRow> & { t_id: number } {
  return {
    t_id: topic.tId,
    t_title_e: topic.tTitleE,
    t_title_c: topic.tTitleC,
    is_junior: topic.isJunior,
    prereq_t_ids: normalizeNumberArray(topic.prereqTIds),
  };
}

export async function getTopicsFromSupabase(): Promise<TopicWithId[]> {
  const { data, error } = await supabase
    .from("topics")
    .select(TOPIC_COLUMNS)
    .order("aristo", { ascending: true, nullsFirst: false })
    .order("t_id", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row) => rowToTopic(row as TopicRow));
}

export async function upsertTopicsToSupabase(topics: Topic[]): Promise<void> {
  if (topics.length === 0) return;

  const rows = topics.map(topicToUpsertRow);
  const { error } = await supabase.from("topics").upsert(rows, {
    onConflict: "t_id",
  });

  if (error) throw error;
}

export async function addTopicToSupabase(newTId: number): Promise<TopicWithId> {
  const payload: TopicRow = {
    t_id: newTId,
    t_title_e: "",
    t_title_c: "",
    is_junior: false,
    prereq_t_ids: [],
  };

  const { data, error } = await supabase
    .from("topics")
    .insert(payload)
    .select(TOPIC_COLUMNS)
    .single();

  if (error) throw error;

  return rowToTopic(data as TopicRow);
}

export async function updateTopicPrereqsInSupabase(
  updates: Array<{ tId: number; prereqTIds: number[] }>,
): Promise<void> {
  for (const item of updates) {
    const { error } = await supabase
      .from("topics")
      .update({
        prereq_t_ids: normalizeNumberArray(item.prereqTIds),
        prereq_updated_at: new Date().toISOString(),
      })
      .eq("t_id", item.tId);

    if (error) throw error;
  }
}
