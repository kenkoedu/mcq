import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { FaProjectDiagram, FaSave, FaUndo } from "react-icons/fa";
import { useTranslation } from "react-i18next";

import { db } from "~/firebaseConfig";

type TopicDoc = {
  id: string;
  tId: number;
  tTitleE: string;
  tTitleC: string;
  isJunior: boolean;
  aristo?: number;
  prereqTIds: number[];
};

type GraphNode = {
  topic: TopicDoc;
  level: number;
  x: number;
  y: number;
};

type GraphEdge = {
  from: number;
  to: number;
};

const NODE_W = 182;
const NODE_H = 62;
const H_GAP = 70;
const V_GAP = 16;
const PAD_X = 28;
const PAD_Y = 20;
const CANVAS_H = 620;

function uniqSorted(arr: number[]): number[] {
  return Array.from(new Set(arr)).sort((a, b) => a - b);
}

function labelOf(topic: TopicDoc, lang: string): string {
  return lang.startsWith("zh")
    ? topic.tTitleC || topic.tTitleE || `Topic ${topic.tId}`
    : topic.tTitleE || topic.tTitleC || `Topic ${topic.tId}`;
}

function splitLabel(text: string, maxChars = 18): string[] {
  if (text.length <= maxChars) return [text];
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) current = candidate;
    else {
      if (current) lines.push(current);
      current = w;
    }
  }

  if (current) lines.push(current);
  return lines.slice(0, 3);
}

export default function PrerequisiteTreeEditor() {
  const { t, i18n } = useTranslation();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);

  const [topics, setTopics] = useState<TopicDoc[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [canvasWidth, setCanvasWidth] = useState<number>(1100);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const initialPrereqRef = useRef<Map<number, number[]>>(new Map());

  useEffect(() => {
    const measure = () => {
      const width = containerRef.current?.clientWidth ?? 1100;
      setCanvasWidth(Math.max(760, width));
    };

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    const fetchTopics = async () => {
      setLoading(true);
      setError(null);
      try {
        const snap = await getDocs(collection(db, "topics"));
        const fetched = snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            tId: Number(data.tId ?? 0),
            tTitleE: String(data.tTitleE ?? ""),
            tTitleC: String(data.tTitleC ?? ""),
            isJunior: Boolean(data.isJunior ?? false),
            aristo:
              typeof data.aristo === "number"
                ? (data.aristo as number)
                : undefined,
            prereqTIds: uniqSorted(
              Array.isArray(data.prereqTIds)
                ? (data.prereqTIds as unknown[])
                    .map((v) => Number(v))
                    .filter((v) => Number.isFinite(v))
                : [],
            ),
          } as TopicDoc;
        });

        fetched.sort((a, b) => {
          const ao =
            typeof a.aristo === "number" ? a.aristo : Number.MAX_SAFE_INTEGER;
          const bo =
            typeof b.aristo === "number" ? b.aristo : Number.MAX_SAFE_INTEGER;
          return ao - bo || a.tId - b.tId;
        });

        const base = new Map<number, number[]>();
        for (const topic of fetched) base.set(topic.tId, [...topic.prereqTIds]);
        initialPrereqRef.current = base;

        setTopics(fetched);
      } catch (err) {
        console.error("Error loading prerequisite editor data:", err);
        setError(
          t(
            "pages.admin.prereqEditor.fetchError",
            "Failed to load topics for prerequisite editing.",
          ),
        );
      } finally {
        setLoading(false);
      }
    };

    fetchTopics();
  }, [t]);

  const topicById = useMemo(() => {
    const m = new Map<number, TopicDoc>();
    topics.forEach((topic) => m.set(topic.tId, topic));
    return m;
  }, [topics]);

  const relationMaps = useMemo(() => {
    const parents = new Map<number, number[]>();
    const children = new Map<number, number[]>();

    for (const topic of topics) {
      parents.set(topic.tId, []);
      children.set(topic.tId, []);
    }

    for (const topic of topics) {
      for (const p of topic.prereqTIds) {
        const ps = parents.get(topic.tId) ?? [];
        ps.push(p);
        parents.set(topic.tId, uniqSorted(ps));

        const cs = children.get(p) ?? [];
        cs.push(topic.tId);
        children.set(p, uniqSorted(cs));
      }
    }

    return { parents, children };
  }, [topics]);

  const graph = useMemo(() => {
    const ids = topics.map((t) => t.tId);
    const idSet = new Set(ids);

    const inDegree = new Map<number, number>();
    const children = new Map<number, number[]>();
    const level = new Map<number, number>();

    for (const topic of topics) {
      inDegree.set(topic.tId, 0);
      children.set(topic.tId, []);
      level.set(topic.tId, 0);
    }

    for (const topic of topics) {
      const prereqs = topic.prereqTIds.filter((p) => idSet.has(p));
      inDegree.set(topic.tId, prereqs.length);
      for (const p of prereqs) {
        const cs = children.get(p) ?? [];
        cs.push(topic.tId);
        children.set(p, cs);
      }
    }

    const q: number[] = ids.filter((id) => (inDegree.get(id) ?? 0) === 0);

    while (q.length > 0) {
      const parent = q.shift()!;
      const lv = level.get(parent) ?? 0;
      for (const child of children.get(parent) ?? []) {
        level.set(child, Math.max(level.get(child) ?? 0, lv + 1));
        inDegree.set(child, (inDegree.get(child) ?? 1) - 1);
        if ((inDegree.get(child) ?? 0) === 0) q.push(child);
      }
    }

    const unresolved = ids.filter((id) => (inDegree.get(id) ?? 0) > 0);
    if (unresolved.length > 0) {
      const maxL = Math.max(...Array.from(level.values()));
      unresolved.forEach((id, i) => level.set(id, maxL + 1 + i));
    }

    const columns = new Map<number, TopicDoc[]>();
    for (const topic of topics) {
      const lv = level.get(topic.tId) ?? 0;
      const col = columns.get(lv) ?? [];
      col.push(topic);
      columns.set(lv, col);
    }

    for (const [lv, col] of columns) {
      col.sort((a, b) => {
        const ao =
          typeof a.aristo === "number" ? a.aristo : Number.MAX_SAFE_INTEGER;
        const bo =
          typeof b.aristo === "number" ? b.aristo : Number.MAX_SAFE_INTEGER;
        return ao - bo || a.tId - b.tId;
      });
      columns.set(lv, col);
    }

    const levels = Array.from(columns.keys()).sort((a, b) => a - b);
    const maxRows = Math.max(
      1,
      ...levels.map((lv) => columns.get(lv)?.length ?? 0),
    );

    const width =
      PAD_X * 2 +
      levels.length * NODE_W +
      Math.max(0, levels.length - 1) * H_GAP;
    const height =
      PAD_Y * 2 + maxRows * NODE_H + Math.max(0, maxRows - 1) * V_GAP;

    const nodes = new Map<number, GraphNode>();

    levels.forEach((lv, colIdx) => {
      const col = columns.get(lv) ?? [];
      const colH = col.length * NODE_H + Math.max(0, col.length - 1) * V_GAP;
      const startY = PAD_Y + (height - PAD_Y * 2 - colH) / 2;

      col.forEach((topic, rowIdx) => {
        nodes.set(topic.tId, {
          topic,
          level: lv,
          x: PAD_X + colIdx * (NODE_W + H_GAP),
          y: startY + rowIdx * (NODE_H + V_GAP),
        });
      });
    });

    const edges: GraphEdge[] = [];
    for (const topic of topics) {
      for (const p of topic.prereqTIds) {
        if (nodes.has(p) && nodes.has(topic.tId))
          edges.push({ from: p, to: topic.tId });
      }
    }

    return { nodes, edges, width, height };
  }, [topics]);

  const selectedTopic =
    selectedTopicId != null ? (topicById.get(selectedTopicId) ?? null) : null;

  const directParents = useMemo(
    () =>
      new Set(
        selectedTopicId != null
          ? (relationMaps.parents.get(selectedTopicId) ?? [])
          : [],
      ),
    [selectedTopicId, relationMaps],
  );

  const directChildren = useMemo(
    () =>
      new Set(
        selectedTopicId != null
          ? (relationMaps.children.get(selectedTopicId) ?? [])
          : [],
      ),
    [selectedTopicId, relationMaps],
  );

  const changedCount = useMemo(() => {
    let n = 0;
    for (const topic of topics) {
      const original = initialPrereqRef.current.get(topic.tId) ?? [];
      if (JSON.stringify(original) !== JSON.stringify(topic.prereqTIds)) n += 1;
    }
    return n;
  }, [topics]);

  const wouldCreateCycle = useCallback(
    (allTopics: TopicDoc[], from: number, to: number) => {
      const children = new Map<number, number[]>();

      for (const topic of allTopics) {
        for (const p of topic.prereqTIds) {
          const list = children.get(p) ?? [];
          list.push(topic.tId);
          children.set(p, list);
        }
      }

      const stack = [...(children.get(to) ?? [])];
      const seen = new Set<number>();

      while (stack.length > 0) {
        const id = stack.pop()!;
        if (id === from) return true;
        if (seen.has(id)) continue;
        seen.add(id);
        for (const c of children.get(id) ?? []) stack.push(c);
      }

      return false;
    },
    [],
  );

  const toggleEdge = useCallback(
    (from: number, to: number) => {
      if (from === to) return;

      setTopics((prev) => {
        const target = prev.find((topic) => topic.tId === to);
        if (!target) return prev;

        const has = target.prereqTIds.includes(from);
        if (!has && wouldCreateCycle(prev, from, to)) {
          setError(
            t(
              "pages.admin.prereqEditor.cycleError",
              "This link would create a cycle and was blocked.",
            ),
          );
          return prev;
        }

        return prev.map((topic) => {
          if (topic.tId !== to) return topic;
          return {
            ...topic,
            prereqTIds: has
              ? topic.prereqTIds.filter((id) => id !== from)
              : uniqSorted([...topic.prereqTIds, from]),
          };
        });
      });
    },
    [t, wouldCreateCycle],
  );

  const handleNodeClick = useCallback((nodeId: number) => {
    setSelectedTopicId(nodeId);
  }, []);

  const resetUnsaved = useCallback(() => {
    setTopics((prev) =>
      prev.map((topic) => ({
        ...topic,
        prereqTIds: [...(initialPrereqRef.current.get(topic.tId) ?? [])],
      })),
    );
  }, []);

  const saveChanges = useCallback(async () => {
    setSaving(true);
    setError(null);

    try {
      const changed = topics.filter((topic) => {
        const original = initialPrereqRef.current.get(topic.tId) ?? [];
        return JSON.stringify(original) !== JSON.stringify(topic.prereqTIds);
      });

      if (changed.length === 0) {
        setSaving(false);
        return;
      }

      const batch = writeBatch(db);
      for (const topic of changed) {
        batch.update(doc(db, "topics", topic.id), {
          prereqTIds: uniqSorted(topic.prereqTIds),
          prereqUpdatedAt: serverTimestamp(),
        });
      }

      await batch.commit();

      const next = new Map<number, number[]>();
      topics.forEach((topic) => next.set(topic.tId, [...topic.prereqTIds]));
      initialPrereqRef.current = next;
    } catch (err) {
      console.error("Error saving prerequisite graph edits:", err);
      setError(
        t(
          "pages.admin.prereqEditor.saveError",
          "Failed to save prerequisite changes.",
        ),
      );
    } finally {
      setSaving(false);
    }
  }, [topics, t]);

  useEffect(() => {
    if (!svgRef.current || topics.length === 0) return;

    const svg = d3
      .select(svgRef.current)
      .attr("width", canvasWidth)
      .attr("height", CANVAS_H)
      .attr("viewBox", `0 0 ${canvasWidth} ${CANVAS_H}`)
      .style("touch-action", "none");

    svg.on("click", (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      const isNode = target.closest("g.node") != null;
      if (!isNode) setSelectedTopicId(null);
    });

    const defs = svg.selectAll("defs").data([null]).join("defs");
    defs
      .selectAll("marker#admin-prereq-arrow")
      .data([null])
      .join("marker")
      .attr("id", "admin-prereq-arrow")
      .attr("viewBox", "0 -5 10 10")
      .attr("refX", 9)
      .attr("refY", 0)
      .attr("markerWidth", 6)
      .attr("markerHeight", 6)
      .attr("orient", "auto")
      .call((m) => {
        m.selectAll("path")
          .data([null])
          .join("path")
          .attr("d", "M0,-5L10,0L0,5")
          .attr("fill", "#94a3b8");
      });

    const viewport = svg
      .selectAll<SVGGElement, null>("g.viewport")
      .data([null])
      .join("g")
      .attr("class", "viewport");

    if (!zoomRef.current) {
      zoomRef.current = d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.4, 2.1])
        .on("zoom", (event) => {
          viewport.attr("transform", event.transform.toString());
        });
    }
    svg.call(zoomRef.current as any);

    const transition = d3.transition().duration(380).ease(d3.easeCubicOut);

    const tempLink = viewport
      .selectAll<SVGPathElement, null>("path.temp-link")
      .data([null])
      .join("path")
      .attr("class", "temp-link")
      .attr("fill", "none")
      .attr("stroke", "#0f766e")
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", "6 4")
      .style("opacity", 0)
      .attr("pointer-events", "none");

    const edgeSel = viewport
      .selectAll<SVGPathElement, GraphEdge>("path.edge")
      .data(graph.edges, (d) => `${d.from}-${d.to}`);

    edgeSel.exit().transition(transition).style("opacity", 0).remove();

    const edgeEnter = edgeSel
      .enter()
      .append("path")
      .attr("class", "edge")
      .attr("fill", "none")
      .attr("marker-end", "url(#admin-prereq-arrow)")
      .style("opacity", 0);

    edgeEnter
      .merge(edgeSel)
      .transition(transition)
      .attr("d", (e) => {
        const from = graph.nodes.get(e.from)!;
        const to = graph.nodes.get(e.to)!;
        const x1 = from.x + NODE_W;
        const y1 = from.y + NODE_H / 2;
        const x2 = to.x;
        const y2 = to.y + NODE_H / 2;
        const c = Math.max(24, (x2 - x1) * 0.5);
        return `M ${x1} ${y1} C ${x1 + c} ${y1}, ${x2 - c} ${y2}, ${x2} ${y2}`;
      })
      .attr("stroke", (e) => {
        if (selectedTopicId == null) return "#9ca3af";
        if (e.from === selectedTopicId) return "#15803d";
        if (e.to === selectedTopicId) return "#c2410c";
        return "#cbd5e1";
      })
      .attr("stroke-width", (e) => {
        if (selectedTopicId == null) return 1.2;
        return e.from === selectedTopicId || e.to === selectedTopicId
          ? 2.4
          : 1.1;
      })
      .style("opacity", (e) => {
        if (selectedTopicId == null) return 0.75;
        return e.from === selectedTopicId || e.to === selectedTopicId
          ? 0.98
          : 0.25;
      });

    const nodeSel = viewport
      .selectAll<SVGGElement, GraphNode>("g.node")
      .data(Array.from(graph.nodes.values()), (d) => String(d.topic.tId));

    nodeSel.exit().transition(transition).style("opacity", 0).remove();

    const nodeEnter = nodeSel
      .enter()
      .append("g")
      .attr("class", "node")
      .attr("transform", (d) => `translate(${d.x},${d.y})`)
      .style("cursor", "pointer")
      .style("opacity", 0)
      .on("click", (event: MouseEvent, d: GraphNode) => {
        event.stopPropagation();
        handleNodeClick(d.topic.tId);
      });

    nodeEnter.append("rect").attr("rx", 10).attr("ry", 10);
    nodeEnter.append("text").attr("class", "node-title");

    const merged = nodeEnter.merge(nodeSel);

    const dragSource = { id: null as number | null };

    const dragBehavior = d3
      .drag<SVGGElement, GraphNode>()
      .on("start", (event, d) => {
        event.sourceEvent?.stopPropagation?.();
        dragSource.id = d.topic.tId;

        const sx = d.x + NODE_W / 2;
        const sy = d.y + NODE_H / 2;
        tempLink
          .style("opacity", 0.95)
          .attr("d", `M ${sx} ${sy} L ${sx} ${sy}`);
      })
      .on("drag", (event, d) => {
        if (dragSource.id == null) return;

        const svgNode = svg.node();
        if (!svgNode) return;
        const p = d3.pointer(event.sourceEvent, svgNode);
        const zoomT = d3.zoomTransform(svgNode);
        const gx = zoomT.invertX(p[0]);
        const gy = zoomT.invertY(p[1]);

        const sx = d.x + NODE_W / 2;
        const sy = d.y + NODE_H / 2;
        tempLink.attr("d", `M ${sx} ${sy} L ${gx} ${gy}`);
      })
      .on("end", (event, d) => {
        tempLink.style("opacity", 0);

        const sourceId = dragSource.id;
        dragSource.id = null;
        if (sourceId == null) return;

        const svgNode = svg.node();
        if (!svgNode) return;
        const p = d3.pointer(event.sourceEvent, svgNode);
        const zoomT = d3.zoomTransform(svgNode);
        const gx = zoomT.invertX(p[0]);
        const gy = zoomT.invertY(p[1]);

        const targetNode = Array.from(graph.nodes.values()).find((node) => {
          return (
            gx >= node.x &&
            gx <= node.x + NODE_W &&
            gy >= node.y &&
            gy <= node.y + NODE_H
          );
        });

        if (!targetNode) return;

        const targetId = targetNode.topic.tId;
        if (targetId === sourceId) return;

        toggleEdge(sourceId, targetId);
        setSelectedTopicId(sourceId);
      });

    merged.call(dragBehavior);

    merged
      .transition(transition)
      .style("opacity", 1)
      .attr("transform", (d) => `translate(${d.x},${d.y})`);

    merged
      .select<SVGRectElement>("rect")
      .transition(transition)
      .attr("width", NODE_W)
      .attr("height", NODE_H)
      .attr("fill", (d) => {
        if (d.topic.tId === selectedTopicId) return "#0f766e";
        if (directParents.has(d.topic.tId)) return "#c2410c";
        if (directChildren.has(d.topic.tId)) return "#15803d";
        return d.topic.isJunior ? "#2563eb" : "#7c3aed";
      })
      .attr("stroke", (d) => {
        if (d.topic.tId === selectedTopicId) return "#111827";
        if (directParents.has(d.topic.tId) || directChildren.has(d.topic.tId))
          return "#111827";
        return "#e5e7eb";
      })
      .attr("stroke-width", (d) => {
        if (d.topic.tId === selectedTopicId) return 2.6;
        if (directParents.has(d.topic.tId) || directChildren.has(d.topic.tId))
          return 1.8;
        return 1;
      })
      .attr("opacity", (d) => {
        if (selectedTopicId == null) return 1;
        if (
          d.topic.tId === selectedTopicId ||
          directParents.has(d.topic.tId) ||
          directChildren.has(d.topic.tId)
        )
          return 1;
        return 0.42;
      });

    merged.each(function (d) {
      const group = d3.select(this);
      const lines = splitLabel(labelOf(d.topic, i18n.language), 18);
      const lineH = 15;
      const firstY = NODE_H / 2 - ((lines.length - 1) * lineH) / 2;

      const title = group
        .select<SVGTextElement>("text.node-title")
        .attr("x", 12)
        .attr("y", firstY)
        .attr("fill", "white")
        .attr("font-size", 13)
        .attr("font-weight", 600)
        .attr("dominant-baseline", "middle");

      title
        .selectAll<SVGTSpanElement, string>("tspan")
        .data(lines)
        .join("tspan")
        .attr("x", 12)
        .attr("dy", (_line, i) => (i === 0 ? 0 : lineH))
        .text((line) => line);
    });

    if (zoomRef.current) {
      const fitX = (canvasWidth - 60) / Math.max(1, graph.width);
      const fitY = (CANVAS_H - 60) / Math.max(1, graph.height);
      const scale = Math.max(0.55, Math.min(1, Math.min(fitX, fitY)));

      const tx = canvasWidth / 2 - (scale * graph.width) / 2;
      const ty = CANVAS_H / 2 - (scale * graph.height) / 2;

      svg
        .transition()
        .duration(380)
        .ease(d3.easeCubicOut)
        .call(
          zoomRef.current.transform as any,
          d3.zoomIdentity.translate(tx, ty).scale(scale),
        );
    }
  }, [
    canvasWidth,
    directChildren,
    directParents,
    graph,
    handleNodeClick,
    i18n.language,
    selectedTopicId,
    topics.length,
    toggleEdge,
  ]);

  if (loading) {
    return (
      <div className="text-center p-8">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-2xl font-semibold flex items-center gap-2">
          <FaProjectDiagram />
          {t("pages.admin.prereqEditor.title", "Prerequisite Tree Editor")}
        </h3>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            className="btn btn-outline btn-sm"
            onClick={resetUnsaved}
            disabled={saving || changedCount === 0}
            type="button"
          >
            <FaUndo className="mr-1" />
            {t("pages.admin.prereqEditor.reset", "Discard Unsaved")}
          </button>
          <button
            className={`btn btn-primary btn-sm ${saving ? "loading" : ""}`}
            onClick={saveChanges}
            disabled={saving || changedCount === 0}
            type="button"
          >
            <FaSave className="mr-1" />
            {t("common.save", "Save")}
          </button>
        </div>
      </div>

      <p className="text-sm text-[var(--on-surface-variant)]">
        {t(
          "pages.admin.prereqEditor.d3Hint",
          "D3 drag editing: drag from a parent topic and drop onto a child topic to add/remove prerequisite links.",
        )}
      </p>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <div className="badge badge-outline">
          {t("pages.admin.prereqEditor.selected", "Selected")}:
          {selectedTopic
            ? ` ${labelOf(selectedTopic, i18n.language)}`
            : ` ${t("common.none", "None")}`}
        </div>
        <div className="badge badge-outline">
          {t("pages.admin.prereqEditor.currentMode", "Mode")}:{" "}
          {t("pages.admin.prereqEditor.dragDrop", "Drag & Drop")}
        </div>
        <div className="badge badge-outline">
          {t("pages.admin.prereqEditor.pending", "Pending topic updates")}:{" "}
          {changedCount}
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div
        ref={containerRef}
        className="overflow-hidden border border-[var(--outline-variant)] rounded-lg bg-base-100"
      >
        <svg
          ref={svgRef}
          role="img"
          aria-label={t(
            "pages.admin.prereqEditor.aria",
            "Prerequisite graph editor",
          )}
        />
      </div>
    </div>
  );
}
