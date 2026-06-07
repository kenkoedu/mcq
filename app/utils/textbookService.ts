import { supabase } from "~/supabaseClient";
import type { Textbook, Chapter } from "~/types";

export async function getTextbooksFromSupabase(): Promise<Textbook[]> {
  const { data, error } = await supabase
    .from("textbooks")
    .select(
      `
      tb_id,
      tb_title_c,
      tb_title_e,
      publisher,
      is_junior,
      year,
      chapters (
        id,
        ch_title_c,
        ch_title_e,
        ch_num,
        chapters_topics (
          t_id
        )
      )
    `,
    )
    .order("tb_id", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((row: any) => {
    const rawChapters = Array.isArray(row.chapters) ? row.chapters : [];

    const sortedChapters = rawChapters
      .sort((a: any, b: any) => a.ch_num - b.ch_num)
      .map((ch: any) => {
        const associatedTopicIds = Array.isArray(ch.chapters_topics)
          ? ch.chapters_topics.map((ct: any) => ct.t_id)
          : [];

        return {
          cNum: ch.ch_num,
          chTitleC: ch.ch_title_c ?? "",
          chTitleE: ch.ch_title_e ?? "",
          tIds: associatedTopicIds,
        };
      });

    return {
      tbId: String(row.tb_id),
      tbTitleC: row.tb_title_c ?? "",
      tbTitleE: row.tb_title_e ?? "",
      publisher: row.publisher ?? "",
      isJunior: Boolean(row.is_junior),
      chapters: sortedChapters,
    };
  });
}

export async function upsertTextbookToSupabase(
  textbook: Textbook,
): Promise<void> {
  const tbIdNum = Number(textbook.tbId);
  if (isNaN(tbIdNum)) {
    throw new Error(
      `Textbook ID must be a valid integer, got: ${textbook.tbId}`,
    );
  }

  // 1. Upsert Textbook Metadata
  const tbPayload = {
    tb_id: tbIdNum,
    tb_title_c: textbook.tbTitleC,
    tb_title_e: textbook.tbTitleE,
    publisher: textbook.publisher,
    is_junior: textbook.isJunior,
  };

  const { error: tbError } = await supabase
    .from("textbooks")
    .upsert([tbPayload], { onConflict: "tb_id" });

  if (tbError) throw tbError;

  // 2. Delete all existing chapters for this textbook
  const { error: delError } = await supabase
    .from("chapters")
    .delete()
    .eq("tb_id", tbIdNum);

  if (delError) throw delError;

  // 3. Insert fresh chapters (relational mapping)
  if (textbook.chapters.length > 0) {
    const chPayloads = textbook.chapters.map((ch) => ({
      tb_id: tbIdNum,
      ch_num: ch.cNum,
      ch_title_c: ch.chTitleC,
      ch_title_e: ch.chTitleE,
    }));

    const { data: insertedChapters, error: insError } = await supabase
      .from("chapters")
      .insert(chPayloads)
      .select("id, ch_num");

    if (insError) throw insError;

    // 4. Insert Chapter-Topic Relations into join table
    if (insertedChapters && insertedChapters.length > 0) {
      const relationPayloads: Array<{ chapter_id: number; t_id: number }> = [];

      for (const ch of textbook.chapters) {
        const insertedCh = insertedChapters.find((ic) => ic.ch_num === ch.cNum);
        if (insertedCh && ch.tIds && ch.tIds.length > 0) {
          for (const tId of ch.tIds) {
            relationPayloads.push({
              chapter_id: insertedCh.id,
              t_id: tId,
            });
          }
        }
      }

      if (relationPayloads.length > 0) {
        const { error: relError } = await supabase
          .from("chapters_topics")
          .insert(relationPayloads);

        if (relError) throw relError;
      }
    }
  }
}

export async function deleteTextbookFromSupabase(tbId: string): Promise<void> {
  const tbIdNum = Number(tbId);
  if (isNaN(tbIdNum)) return;

  // Since Postgres tables may have cascade delete, we can try to delete textbooks.
  // We'll also manually delete chapters just in case cascade delete is not set up.
  await supabase.from("chapters").delete().eq("tb_id", tbIdNum);

  const { error } = await supabase
    .from("textbooks")
    .delete()
    .eq("tb_id", tbIdNum);
  if (error) throw error;
}

export async function getTextbookById(tbId: string): Promise<Textbook | null> {
  const tbIdNum = Number(tbId);
  if (isNaN(tbIdNum)) return null;

  const { data, error } = await supabase
    .from("textbooks")
    .select(
      `
      tb_id,
      tb_title_c,
      tb_title_e,
      publisher,
      is_junior,
      year,
      chapters (
        id,
        ch_title_c,
        ch_title_e,
        ch_num,
        chapters_topics (
          t_id
        )
      )
    `,
    )
    .eq("tb_id", tbIdNum)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null; // Not found
    throw error;
  }

  const rawChapters = Array.isArray(data.chapters) ? data.chapters : [];

  const sortedChapters = rawChapters
    .sort((a: any, b: any) => a.ch_num - b.ch_num)
    .map((ch: any) => {
      const associatedTopicIds = Array.isArray(ch.chapters_topics)
        ? ch.chapters_topics.map((ct: any) => ct.t_id)
        : [];

      return {
        cNum: ch.ch_num,
        chTitleC: ch.ch_title_c ?? "",
        chTitleE: ch.ch_title_e ?? "",
        tIds: associatedTopicIds,
      };
    });

  return {
    tbId: String(data.tb_id),
    tbTitleC: data.tb_title_c ?? "",
    tbTitleE: data.tb_title_e ?? "",
    publisher: data.publisher ?? "",
    isJunior: Boolean(data.is_junior),
    chapters: sortedChapters,
  };
}
