import { supabase } from "~/supabaseClient";
import type { Subtopic } from "~/types";

type SubtopicRow = {
  id?: string;
  t_id: number;
  st_seq: number;
  st_id: number;
  st_title_c: string | null;
  st_title_e: string | null;
};

export async function getSubtopicsFromSupabase(tId?: number): Promise<Subtopic[]> {
  let query = supabase.from("subtopics").select("*").order("st_id", { ascending: true });

  if (tId !== undefined) {
    query = query.eq("t_id", tId);
  }

  const { data, error } = await query;
  if (error) throw error;

  return (data ?? []).map((row: SubtopicRow) => ({
    id: row.id,
    tId: row.t_id,
    stSeq: row.st_seq,
    stId: row.st_id,
    stTitleC: row.st_title_c,
    stTitleE: row.st_title_e,
  }));
}

export async function addSubtopicToSupabase(
  subtopic: Omit<Subtopic, "id" | "stId" | "stSeq">
): Promise<Subtopic> {
  // Fetch the latest sequence to determine the next one
  const { data: latestData, error: fetchError } = await supabase
    .from("subtopics")
    .select("st_seq")
    .eq("t_id", subtopic.tId)
    .order("st_seq", { ascending: false })
    .limit(1);

  if (fetchError) throw fetchError;

  const nextSeq = latestData && latestData.length > 0 ? latestData[0].st_seq + 1 : 1;
  const newStId = subtopic.tId * 100 + nextSeq;

  const payload: SubtopicRow = {
    t_id: subtopic.tId,
    st_seq: nextSeq,
    st_id: newStId,
    st_title_c: subtopic.stTitleC,
    st_title_e: subtopic.stTitleE,
  };

  const { data, error } = await supabase
    .from("subtopics")
    .insert([payload])
    .select("*")
    .single();

  if (error) throw error;

  const row = data as SubtopicRow;
  return {
    id: row.id,
    tId: row.t_id,
    stSeq: row.st_seq,
    stId: row.st_id,
    stTitleC: row.st_title_c,
    stTitleE: row.st_title_e,
  };
}

export async function updateSubtopicInSupabase(
  id: string,
  updates: Partial<Subtopic>
): Promise<void> {
  const payload: Partial<SubtopicRow> = {};
  if (updates.stTitleC !== undefined) payload.st_title_c = updates.stTitleC;
  if (updates.stTitleE !== undefined) payload.st_title_e = updates.stTitleE;
  if (updates.stSeq !== undefined) payload.st_seq = updates.stSeq;
  if (updates.stId !== undefined) payload.st_id = updates.stId;
  if (updates.tId !== undefined) payload.t_id = updates.tId;

  const { error } = await supabase.from("subtopics").update(payload).eq("id", id);
  if (error) throw error;
}

export async function deleteSubtopicFromSupabase(id: string): Promise<void> {
  const { error } = await supabase.from("subtopics").delete().eq("id", id);
  if (error) throw error;
}
