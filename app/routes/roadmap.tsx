import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { getDocs } from "firebase/firestore";
import * as d3 from "d3";

import { useAuth } from "~/contexts/AuthContext";
import QuestionSet from "~/components/QuestionSet";
import { topicsCollection } from "~/firebaseConfig";
import { getQuestions } from "~/utils/fetchData";
import type { Question, Topic } from "~/types";

export function meta() {
  return [
    { title: "Mathematics MCQ - Roadmap" },
    {
      name: "description",
      content:
        "Visual roadmap of topic prerequisites with clickable skill-tree nodes.",
    },
  ];
}

type TopicWithPrereq = Topic & {
  prereqTIds?: number[];
};

type GraphNode = {
  topic: TopicWithPrereq;
  x: number;
  y: number;
  level: number;
};

type GraphEdge = {
  from: number;
  to: number;
};

const NODE_WIDTH = 188;
const NODE_HEIGHT = 68;
const H_GAP = 90;
const V_GAP = 18;
const PADDING_X = 48;
const PADDING_Y = 28;
const CANVAS_HEIGHT = 620;
const FOCUS_LEVEL_GAP = 20;
const FOCUS_SIBLING_GAP = 24;

function toTopicLabel(topic: TopicWithPrereq, language: string): string {
  if (language.startsWith("zh")) {
    return topic.tTitleC || topic.tTitleE || `Topic ${topic.tId}`;
  }
  return topic.tTitleE || topic.tTitleC || `Topic ${topic.tId}`;
}

function splitLabel(text: string, maxChars = 18): string[] {
  if (text.length <= maxChars) return [text];
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function collectAncestors(
  topicId: number,
  parentsById: Map<number, number[]>,
): Set<number> {
  const visited = new Set<number>();
  const stack = [...(parentsById.get(topicId) ?? [])];

  while (stack.length > 0) {
    const id = stack.pop()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const parents = parentsById.get(id) ?? [];
    for (const parent of parents) stack.push(parent);
  }

  return visited;
}

function collectDescendants(
  topicId: number,
  childrenById: Map<number, number[]>,
): Set<number> {
  const visited = new Set<number>();
  const stack = [...(childrenById.get(topicId) ?? [])];

  while (stack.length > 0) {
    const id = stack.pop()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const children = childrenById.get(id) ?? [];
    for (const child of children) stack.push(child);
  }

  return visited;
}

export default function Roadmap() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<
    SVGSVGElement,
    unknown
  > | null>(null);

  const [canvasWidth, setCanvasWidth] = useState<number>(1100);
  const [topics, setTopics] = useState<TopicWithPrereq[]>([]);
  const [loadingTopics, setLoadingTopics] = useState<boolean>(true);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [focusHistory, setFocusHistory] = useState<Array<number | null>>([]);
  const [topicQuestions, setTopicQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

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
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [authLoading, navigate, user]);

  useEffect(() => {
    if (!user) return;

    const fetchTopics = async () => {
      setLoadingTopics(true);
      setError(null);

      try {
        const snapshot = await getDocs(topicsCollection);
        const fetched = snapshot.docs.map(
          (doc) => doc.data() as TopicWithPrereq,
        );

        fetched.sort((a, b) => {
          const aOrder =
            typeof a.aristo === "number" ? a.aristo : Number.MAX_SAFE_INTEGER;
          const bOrder =
            typeof b.aristo === "number" ? b.aristo : Number.MAX_SAFE_INTEGER;
          return aOrder - bOrder || a.tId - b.tId;
        });

        setTopics(fetched);
      } catch (err) {
        console.error("Error fetching roadmap topics:", err);
        setError(
          t(
            "error.generic.details",
            "An error occurred while loading roadmap data.",
          ),
        );
      } finally {
        setLoadingTopics(false);
      }
    };

    fetchTopics();
  }, [user, t]);

  const handleSelectTopic = useCallback((nextTopicId: number) => {
    setSelectedTopicId((prev) => {
      if (prev === nextTopicId) return prev;
      setFocusHistory((history) => [...history, prev]);
      return nextTopicId;
    });
  }, []);

  const handleResetFocus = useCallback(() => {
    setSelectedTopicId((prev) => {
      if (prev == null) return prev;
      setFocusHistory((history) => [...history, prev]);
      return null;
    });
  }, []);

  const handleGoBackFocus = useCallback(() => {
    setFocusHistory((history) => {
      if (history.length === 0) return history;
      const previous = history[history.length - 1];
      setSelectedTopicId(previous);
      return history.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    if (!user || selectedTopicId == null) return;

    const fetchTopicQuestions = async () => {
      setLoadingQuestions(true);
      try {
        const questions = await getQuestions({ tId: selectedTopicId });
        setTopicQuestions(questions);
      } catch (err) {
        console.error("Error fetching topic questions:", err);
        setError(
          t(
            "error.generic.details",
            "An error occurred while loading questions.",
          ),
        );
      } finally {
        setLoadingQuestions(false);
      }
    };

    fetchTopicQuestions();
  }, [selectedTopicId, user, t]);

  const topicById = useMemo(() => {
    const map = new Map<number, TopicWithPrereq>();
    for (const topic of topics) map.set(topic.tId, topic);
    return map;
  }, [topics]);

  const relationMaps = useMemo(() => {
    const parentById = new Map<number, number[]>();
    const childById = new Map<number, number[]>();

    for (const topic of topics) {
      if (!parentById.has(topic.tId)) parentById.set(topic.tId, []);
      if (!childById.has(topic.tId)) childById.set(topic.tId, []);
    }

    for (const topic of topics) {
      for (const prereq of topic.prereqTIds ?? []) {
        const parents = parentById.get(topic.tId) ?? [];
        parents.push(prereq);
        parentById.set(topic.tId, parents);

        const children = childById.get(prereq) ?? [];
        children.push(topic.tId);
        childById.set(prereq, children);
      }
    }

    return { parentById, childById };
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
      const prereqs = (topic.prereqTIds ?? []).filter((id) => idSet.has(id));
      inDegree.set(topic.tId, prereqs.length);
      for (const prereqId of prereqs) {
        const list = children.get(prereqId) ?? [];
        list.push(topic.tId);
        children.set(prereqId, list);
      }
    }

    const queue: number[] = [];
    for (const id of ids) {
      if ((inDegree.get(id) ?? 0) === 0) queue.push(id);
    }

    while (queue.length > 0) {
      const parent = queue.shift()!;
      const parentLevel = level.get(parent) ?? 0;

      for (const child of children.get(parent) ?? []) {
        level.set(child, Math.max(level.get(child) ?? 0, parentLevel + 1));
        inDegree.set(child, (inDegree.get(child) ?? 1) - 1);

        if ((inDegree.get(child) ?? 0) === 0) {
          queue.push(child);
        }
      }
    }

    const unresolved = ids.filter((id) => (inDegree.get(id) ?? 0) > 0);
    if (unresolved.length > 0) {
      const maxLevel = Math.max(...Array.from(level.values()));
      unresolved.forEach((id, index) => level.set(id, maxLevel + 1 + index));
    }

    const buckets = new Map<number, TopicWithPrereq[]>();
    for (const topic of topics) {
      const l = level.get(topic.tId) ?? 0;
      const list = buckets.get(l) ?? [];
      list.push(topic);
      buckets.set(l, list);
    }

    for (const [k, list] of buckets) {
      list.sort((a, b) => {
        const aOrder =
          typeof a.aristo === "number" ? a.aristo : Number.MAX_SAFE_INTEGER;
        const bOrder =
          typeof b.aristo === "number" ? b.aristo : Number.MAX_SAFE_INTEGER;
        return aOrder - bOrder || a.tId - b.tId;
      });
      buckets.set(k, list);
    }

    const levels = Array.from(buckets.keys()).sort((a, b) => a - b);
    const maxRows = Math.max(
      1,
      ...levels.map((l) => buckets.get(l)?.length ?? 0),
    );

    const width =
      PADDING_X * 2 +
      levels.length * NODE_WIDTH +
      Math.max(0, levels.length - 1) * H_GAP;
    const height =
      PADDING_Y * 2 + maxRows * NODE_HEIGHT + Math.max(0, maxRows - 1) * V_GAP;

    const nodes = new Map<number, GraphNode>();

    levels.forEach((l, colIndex) => {
      const col = buckets.get(l) ?? [];
      const colHeight =
        col.length * NODE_HEIGHT + Math.max(0, col.length - 1) * V_GAP;
      const startY = PADDING_Y + (height - PADDING_Y * 2 - colHeight) / 2;

      col.forEach((topic, rowIndex) => {
        nodes.set(topic.tId, {
          topic,
          level: l,
          x: PADDING_X + colIndex * (NODE_WIDTH + H_GAP),
          y: startY + rowIndex * (NODE_HEIGHT + V_GAP),
        });
      });
    });

    const edges: GraphEdge[] = [];
    for (const topic of topics) {
      for (const prereq of topic.prereqTIds ?? []) {
        if (nodes.has(prereq) && nodes.has(topic.tId)) {
          edges.push({ from: prereq, to: topic.tId });
        }
      }
    }

    return { nodes, edges, width, height };
  }, [topics]);

  const selectedTopic =
    selectedTopicId != null ? (topicById.get(selectedTopicId) ?? null) : null;

  const highlight = useMemo(() => {
    if (selectedTopicId == null) {
      return {
        directParents: new Set<number>(),
        directChildren: new Set<number>(),
        allAncestors: new Set<number>(),
        allDescendants: new Set<number>(),
        branchNodeIds: new Set<number>(),
      };
    }

    const directParents = new Set<number>(
      relationMaps.parentById.get(selectedTopicId) ?? [],
    );
    const directChildren = new Set<number>(
      relationMaps.childById.get(selectedTopicId) ?? [],
    );

    const allAncestors = collectAncestors(
      selectedTopicId,
      relationMaps.parentById,
    );
    const allDescendants = collectDescendants(
      selectedTopicId,
      relationMaps.childById,
    );

    const branchNodeIds = new Set<number>([
      selectedTopicId,
      ...Array.from(allAncestors),
      ...Array.from(allDescendants),
    ]);

    return {
      directParents,
      directChildren,
      allAncestors,
      allDescendants,
      branchNodeIds,
    };
  }, [selectedTopicId, relationMaps]);

  useEffect(() => {
    if (!svgRef.current || topics.length === 0) return;

    const svg = d3
      .select(svgRef.current)
      .attr("width", canvasWidth)
      .attr("height", CANVAS_HEIGHT)
      .attr("viewBox", `0 0 ${canvasWidth} ${CANVAS_HEIGHT}`)
      .style("touch-action", "none");

    const defs = svg.selectAll("defs").data([null]).join("defs");

    svg.on("click", (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;

      const isNodeOrEdge =
        target.closest("g.node") != null || target.closest("path.edge") != null;

      if (!isNodeOrEdge) {
        handleResetFocus();
      }
    });

    defs
      .selectAll("marker#roadmap-arrow")
      .data([null])
      .join("marker")
      .attr("id", "roadmap-arrow")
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

    if (!zoomBehaviorRef.current) {
      zoomBehaviorRef.current = d3
        .zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.45, 2.2])
        .on("zoom", (event) => {
          viewport.attr("transform", event.transform.toString());
        });
    }

    svg.call(zoomBehaviorRef.current as any);

    const visibleNodeIds =
      selectedTopicId == null
        ? new Set<number>(Array.from(graph.nodes.keys()))
        : highlight.branchNodeIds;

    const displayNodes = Array.from(graph.nodes.values()).filter((n) =>
      visibleNodeIds.has(n.topic.tId),
    );

    const displayEdges = graph.edges.filter(
      (e) => visibleNodeIds.has(e.from) && visibleNodeIds.has(e.to),
    );

    const positioned = new Map<number, { x: number; y: number }>();

    if (selectedTopicId != null) {
      const selectedNode = graph.nodes.get(selectedTopicId) ?? null;
      const selectedLevel = selectedNode?.level ?? 0;

      const buckets = new Map<number, GraphNode[]>();
      for (const node of displayNodes) {
        const relativeLevel = node.level - selectedLevel;
        const list = buckets.get(relativeLevel) ?? [];
        list.push(node);
        buckets.set(relativeLevel, list);
      }

      const sortedLevels = Array.from(buckets.keys()).sort((a, b) => a - b);
      const startY = 20;
      const centerX = canvasWidth / 2;

      sortedLevels.forEach((lvl, idx) => {
        const levelNodes = buckets.get(lvl) ?? [];
        levelNodes.sort((a, b) => {
          const aOrder =
            typeof a.topic.aristo === "number"
              ? a.topic.aristo
              : Number.MAX_SAFE_INTEGER;
          const bOrder =
            typeof b.topic.aristo === "number"
              ? b.topic.aristo
              : Number.MAX_SAFE_INTEGER;
          return aOrder - bOrder || a.topic.tId - b.topic.tId;
        });

        const totalWidth =
          levelNodes.length * NODE_WIDTH +
          Math.max(0, levelNodes.length - 1) * FOCUS_SIBLING_GAP;
        const startX = centerX - totalWidth / 2;
        const y = startY + idx * (NODE_HEIGHT + FOCUS_LEVEL_GAP);

        levelNodes.forEach((node, col) => {
          const x = startX + col * (NODE_WIDTH + FOCUS_SIBLING_GAP);
          positioned.set(node.topic.tId, { x, y });
        });
      });
    } else {
      for (const node of displayNodes) {
        positioned.set(node.topic.tId, { x: node.x, y: node.y });
      }
    }

    const transition = d3.transition().duration(650).ease(d3.easeCubicInOut);

    const edgeSel = viewport
      .selectAll<SVGPathElement, GraphEdge>("path.edge")
      .data(displayEdges, (d) => `${d.from}-${d.to}`);

    edgeSel.exit().transition(transition).style("opacity", 0).remove();

    const edgeEnter = edgeSel
      .enter()
      .append("path")
      .attr("class", "edge")
      .attr("fill", "none")
      .attr("stroke-opacity", 0)
      .attr("stroke-width", 1.4)
      .attr("marker-end", "url(#roadmap-arrow)");

    edgeEnter
      .merge(edgeSel)
      .transition(transition)
      .attr("d", (edge) => {
        const from = positioned.get(edge.from);
        const to = positioned.get(edge.to);
        if (!from || !to) return "";

        if (selectedTopicId != null) {
          const x1 = from.x + NODE_WIDTH / 2;
          const y1 = from.y + NODE_HEIGHT;
          const x2 = to.x + NODE_WIDTH / 2;
          const y2 = to.y;
          const control = Math.max(28, Math.abs(y2 - y1) * 0.45);
          return `M ${x1} ${y1} C ${x1} ${y1 + control}, ${x2} ${y2 - control}, ${x2} ${y2}`;
        }

        const x1 = from.x + NODE_WIDTH;
        const y1 = from.y + NODE_HEIGHT / 2;
        const x2 = to.x;
        const y2 = to.y + NODE_HEIGHT / 2;
        const control = Math.max(24, Math.abs(x2 - x1) * 0.5);
        return `M ${x1} ${y1} C ${x1 + control} ${y1}, ${x2 - control} ${y2}, ${x2} ${y2}`;
      })
      .attr("stroke", (edge) => {
        if (selectedTopicId == null) return "#9ca3af";
        if (edge.from === selectedTopicId || edge.to === selectedTopicId)
          return "#0f766e";
        if (
          highlight.allAncestors.has(edge.from) &&
          highlight.allAncestors.has(edge.to)
        )
          return "#c2410c";
        if (
          highlight.allDescendants.has(edge.from) &&
          highlight.allDescendants.has(edge.to)
        )
          return "#15803d";
        return "#cbd5e1";
      })
      .attr("stroke-width", (edge) =>
        selectedTopicId != null &&
        (edge.from === selectedTopicId || edge.to === selectedTopicId)
          ? 2.8
          : 1.5,
      )
      .attr("stroke-opacity", (edge) => {
        if (selectedTopicId == null) return 0.78;
        if (edge.from === selectedTopicId || edge.to === selectedTopicId)
          return 1;
        return 0.9;
      });

    const nodeSel = viewport
      .selectAll<SVGGElement, GraphNode>("g.node")
      .data(displayNodes, (d) => String(d.topic.tId));

    nodeSel.exit().transition(transition).style("opacity", 0).remove();

    const nodeEnter = nodeSel
      .enter()
      .append("g")
      .attr("class", "node")
      .attr("transform", (d) => {
        const p = positioned.get(d.topic.tId) ?? { x: d.x, y: d.y };
        return `translate(${p.x},${p.y})`;
      })
      .style("cursor", "pointer")
      .style("opacity", 0)
      .on("click", (_event: MouseEvent, d: GraphNode) => {
        handleSelectTopic(d.topic.tId);
      });

    nodeEnter.append("rect").attr("rx", 10).attr("ry", 10);
    nodeEnter.append("text").attr("class", "node-title");

    const mergedNodes = nodeEnter.merge(nodeSel);

    mergedNodes
      .transition(transition)
      .style("opacity", 1)
      .attr("transform", (d) => {
        const p = positioned.get(d.topic.tId) ?? { x: d.x, y: d.y };
        return `translate(${p.x},${p.y})`;
      });

    mergedNodes
      .select<SVGRectElement>("rect")
      .transition(transition)
      .attr("width", NODE_WIDTH)
      .attr("height", NODE_HEIGHT)
      .attr("fill", (d) => {
        if (d.topic.tId === selectedTopicId) return "#0f766e";
        if (highlight.directParents.has(d.topic.tId)) return "#c2410c";
        if (highlight.directChildren.has(d.topic.tId)) return "#15803d";
        if (highlight.allAncestors.has(d.topic.tId)) return "#ea580c";
        if (highlight.allDescendants.has(d.topic.tId)) return "#16a34a";
        return d.topic.isJunior ? "#2563eb" : "#7c3aed";
      })
      .attr("stroke", (d) => {
        if (d.topic.tId === selectedTopicId) return "#0f172a";
        if (
          highlight.directParents.has(d.topic.tId) ||
          highlight.directChildren.has(d.topic.tId)
        ) {
          return "#0f172a";
        }
        return "#e5e7eb";
      })
      .attr("stroke-width", (d) => {
        if (d.topic.tId === selectedTopicId) return 2.8;
        if (
          highlight.directParents.has(d.topic.tId) ||
          highlight.directChildren.has(d.topic.tId)
        ) {
          return 2;
        }
        return 1;
      });

    mergedNodes.each(function (d) {
      const group = d3.select(this);
      const lines = splitLabel(toTopicLabel(d.topic, i18n.language), 18);
      const lineHeight = 16;
      const firstLineY =
        NODE_HEIGHT / 2 - ((lines.length - 1) * lineHeight) / 2;

      const title = group
        .select<SVGTextElement>("text.node-title")
        .attr("x", 12)
        .attr("y", firstLineY)
        .attr("fill", "white")
        .attr("font-size", 14)
        .attr("font-weight", 600)
        .attr("dominant-baseline", "middle");

      title
        .selectAll<SVGTSpanElement, string>("tspan")
        .data(lines)
        .join("tspan")
        .attr("x", 12)
        .attr("dy", (_line, idx) => (idx === 0 ? 0 : lineHeight))
        .text((line) => line);
    });

    if (zoomBehaviorRef.current) {
      let targetTransform = d3.zoomIdentity;

      if (selectedTopicId != null && displayNodes.length > 0) {
        const placed = displayNodes.map(
          (n) => positioned.get(n.topic.tId) ?? { x: n.x, y: n.y },
        );
        const minX = d3.min(placed, (n) => n.x) ?? 0;
        const maxX = d3.max(placed, (n) => n.x + NODE_WIDTH) ?? graph.width;
        const minY = d3.min(placed, (n) => n.y) ?? 0;

        const branchWidth = Math.max(1, maxX - minX);
        const fitX = (canvasWidth - 80) / branchWidth;
        const scale = Math.max(0.85, Math.min(1.25, fitX));

        const tx = canvasWidth / 2 - scale * (minX + branchWidth / 2);
        const ty = 12 - scale * minY;

        targetTransform = d3.zoomIdentity.translate(tx, ty).scale(scale);
      }

      svg
        .transition()
        .duration(650)
        .ease(d3.easeCubicInOut)
        .call(zoomBehaviorRef.current.transform as any, targetTransform);
    }
  }, [
    canvasWidth,
    graph,
    highlight.allAncestors,
    highlight.allDescendants,
    highlight.branchNodeIds,
    highlight.directChildren,
    highlight.directParents,
    i18n.language,
    selectedTopicId,
    topics,
    handleSelectTopic,
    handleResetFocus,
  ]);

  if (authLoading) {
    return (
      <div className="academic-page text-center">
        <span className="loading loading-spinner" />
      </div>
    );
  }

  if (error) {
    return <div className="academic-page text-center text-error">{error}</div>;
  }

  return (
    <div className="academic-page">
      <section className="mb-4">
        <h1 className="text-3xl font-semibold serif-headline mb-2">
          {t("pages.roadmap.title", "Topic Roadmap")}
        </h1>
        <p className="text-[var(--on-surface-variant)]">
          {t(
            "pages.roadmap.description",
            "Professional prerequisite map of topics. Click a topic node to view its questions.",
          )}
        </p>
      </section>

      <div className="academic-panel p-4 mb-4">
        <div className="flex flex-wrap items-center gap-4 text-sm mb-3">
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#2563eb]" />
            {t("pages.roadmap.legendJunior", "Junior topic")}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#7c3aed]" />
            {t("pages.roadmap.legendSenior", "Senior topic")}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#0f766e]" />
            {t("pages.roadmap.legendSelected", "Selected topic")}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#c2410c]" />
            {t("pages.roadmap.legendParent", "Parent topics")}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm bg-[#15803d]" />
            {t("pages.roadmap.legendChild", "Daughter topics")}
          </span>
        </div>

        <div className="flex items-center gap-2 mb-3">
          <button
            className="btn btn-sm btn-outline"
            onClick={handleGoBackFocus}
            disabled={focusHistory.length === 0}
            type="button"
          >
            {t("pages.roadmap.backFocus", "Back to previous focus")}
          </button>
          <button
            className="btn btn-sm btn-outline"
            onClick={handleResetFocus}
            disabled={selectedTopicId == null}
            type="button"
          >
            {t("pages.roadmap.resetFocus", "Reset full map")}
          </button>
        </div>

        {loadingTopics ? (
          <div className="text-center p-6">
            <span className="loading loading-spinner" />
          </div>
        ) : topics.length === 0 ? (
          <p className="text-[var(--on-surface-variant)]">
            {t("common.noResultsFound")}
          </p>
        ) : (
          <div
            ref={containerRef}
            className="overflow-hidden border border-[var(--outline-variant)] rounded-lg bg-base-100"
          >
            <svg
              ref={svgRef}
              role="img"
              aria-label={t("pages.roadmap.aria", "Topic prerequisite roadmap")}
            />
          </div>
        )}
      </div>

      <div className="academic-panel p-4">
        {selectedTopic ? (
          <>
            <h2 className="text-xl mb-1">
              {t("pages.roadmap.selectedTopic", "Selected Topic")}:{" "}
              {toTopicLabel(selectedTopic, i18n.language)}
            </h2>
            <p className="text-sm text-[var(--on-surface-variant)] mb-4">
              {t(
                "pages.roadmap.showingQuestions",
                "Showing questions tagged with this topic.",
              )}
            </p>
          </>
        ) : (
          <p className="text-sm text-[var(--on-surface-variant)] mb-4">
            {t(
              "pages.roadmap.selectPrompt",
              "Select a topic node to view its questions.",
            )}
          </p>
        )}

        {loadingQuestions ? (
          <div className="text-center p-6">
            <span className="loading loading-spinner" />
          </div>
        ) : selectedTopic ? (
          <QuestionSet
            title={toTopicLabel(selectedTopic, i18n.language)}
            questions={topicQuestions}
            sortBy="year-qnum"
          />
        ) : null}
      </div>
    </div>
  );
}
