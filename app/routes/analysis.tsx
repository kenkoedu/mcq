import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { getDocs } from "firebase/firestore";
import * as d3 from "d3";
import PivotTableUIModule from "react-pivottable/PivotTableUI";
import TableRenderers from "react-pivottable/TableRenderers";
import "react-pivottable/pivottable.css";

import { useAuth } from "~/contexts/AuthContext";
import { questionsCollection, topicsCollection } from "~/firebaseConfig";
import type { Question, Topic } from "~/types";

export function meta() {
  return [
    { title: "Mathematics MCQ - Analysis" },
    {
      name: "description",
      content: "Analyze mathematics MCQ data with a configurable pivot table.",
    },
  ];
}

type PivotQuestionRecord = {
  qId: number;
  year: number;
  paper: number;
  qNum: number;
  topicId: number;
  tId: string;
  hkPercent: number;
};

const PivotTableUI = (PivotTableUIModule as any).default ?? PivotTableUIModule;

const DEFAULT_PIVOT_CONFIG = {
  rows: ["tId"],
  cols: [],
  vals: ["hkPercent"],
  aggregatorName: "Average",
  rendererName: "Table",
};

type TopicAvgDatum = {
  topic: string;
  avgHkPercent: number;
  count: number;
};

function TopicAverageBarChart({ data }: { data: TopicAvgDatum[] }) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const margin = { top: 16, right: 16, bottom: 180, left: 64 };
    const width = Math.max(960, data.length * 64);
    const height = 460;

    const svg = d3
      .select(svgRef.current)
      .attr("viewBox", `0 0 ${width} ${height}`)
      .attr("width", width)
      .attr("height", height);

    svg.selectAll("*").remove();

    const x = d3
      .scaleBand<string>()
      .domain(data.map((d) => d.topic))
      .range([margin.left, width - margin.right])
      .padding(0.2);

    const maxAvg = d3.max(data, (d) => d.avgHkPercent) ?? 0;
    const y = d3
      .scaleLinear()
      .domain([0, Math.max(100, maxAvg)])
      .nice()
      .range([height - margin.bottom, margin.top]);

    const xAxisGroup = svg
      .append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x));

    xAxisGroup.select(".domain").attr("stroke", "currentColor");
    xAxisGroup
      .selectAll<SVGTextElement, string>("text")
      .attr("text-anchor", "end")
      .attr("dx", "-0.6em")
      .attr("dy", "0.15em")
      .attr("transform", "rotate(-45)")
      .attr("font-size", 11);

    const yAxisGroup = svg
      .append("g")
      .attr("transform", `translate(${margin.left},0)`)
      .call(
        d3
          .axisLeft(y)
          .ticks(8)
          .tickFormat((v: d3.NumberValue) => `${Number(v)}%`),
      );

    yAxisGroup.select(".domain").attr("stroke", "currentColor");

    svg
      .append("g")
      .attr("fill", "#4f46e5")
      .selectAll("rect")
      .data<TopicAvgDatum>(data)
      .join("rect")
      .attr("x", (d) => x(d.topic) ?? 0)
      .attr("y", (d) => y(d.avgHkPercent))
      .attr("height", (d) => y(0) - y(d.avgHkPercent))
      .attr("width", x.bandwidth())
      .append("title")
      .text(
        (d) =>
          `${d.topic}\nAverage hkPercent: ${d.avgHkPercent.toFixed(2)}%\nQuestions: ${d.count}`,
      );

    svg
      .append("text")
      .attr("x", margin.left)
      .attr("y", margin.top)
      .attr("fill", "currentColor")
      .attr("font-size", 12)
      .text("Average hkPercent");
  }, [data]);

  return (
    <div className="overflow-x-auto">
      <svg ref={svgRef} role="img" aria-label="Average hkPercent by topic" />
    </div>
  );
}

export default function Analysis() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [records, setRecords] = useState<PivotQuestionRecord[]>([]);
  const [pivotConfig, setPivotConfig] = useState<any>(DEFAULT_PIVOT_CONFIG);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!user) return;

    const fetchAllQuestions = async () => {
      setLoading(true);
      setError(null);

      try {
        const [questionsSnapshot, topicsSnapshot] = await Promise.all([
          getDocs(questionsCollection),
          getDocs(topicsCollection),
        ]);

        const questions = questionsSnapshot.docs.map(
          (doc) => doc.data() as Question,
        );

        const topics = topicsSnapshot.docs.map((doc) => doc.data() as Topic);
        const topicTitleById = new Map<number, string>(
          topics.map((topic) => [
            topic.tId,
            `${topic.tTitleC} / ${topic.tTitleE}`,
          ]),
        );

        const flattened = questions.flatMap((question) => {
          const topicIds = Array.isArray(question.tId) ? question.tId : [];

          return topicIds.map((topicId) => ({
            qId: question.qId,
            year: question.year,
            paper: question.paper,
            qNum: question.qNum,
            topicId,
            tId: topicTitleById.get(topicId) ?? `Topic ${topicId}`,
            hkPercent: Number(question.hkPercent) || 0,
          }));
        });

        setRecords(flattened);
      } catch (err) {
        console.error("Error fetching analysis data:", err);
        setError(
          t(
            "error.generic.details",
            "An error occurred while loading analysis data.",
          ),
        );
      } finally {
        setLoading(false);
      }
    };

    fetchAllQuestions();
  }, [user, t]);

  const sorters = useMemo(
    () => ({
      tId: (a: string, b: string) =>
        a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }),
      year: (a: string, b: string) => Number(a) - Number(b),
      paper: (a: string, b: string) => Number(a) - Number(b),
      qNum: (a: string, b: string) => Number(a) - Number(b),
    }),
    [],
  );

  const topicAverages = useMemo<TopicAvgDatum[]>(() => {
    const grouped = new Map<string, { sum: number; count: number }>();

    for (const record of records) {
      const current = grouped.get(record.tId) ?? { sum: 0, count: 0 };
      current.sum += record.hkPercent;
      current.count += 1;
      grouped.set(record.tId, current);
    }

    return Array.from(grouped.entries())
      .map(([topic, metrics]) => ({
        topic,
        avgHkPercent: metrics.count > 0 ? metrics.sum / metrics.count : 0,
        count: metrics.count,
      }))
      .sort((a, b) => b.avgHkPercent - a.avgHkPercent);
  }, [records]);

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
        <h1 className="text-3xl font-semibold serif-headline no-print mb-2">
          {t("pages.analysis.title", "Analysis")}
        </h1>
        <p className="text-[var(--on-surface-variant)] no-print">
          {t(
            "pages.analysis.description",
            "Default view: Average hkPercent by tId. Drag fields to rows/columns/values for deeper analysis.",
          )}
        </p>
      </section>

      <div className="academic-panel p-4 mb-4">
        <h2 className="text-xl font-semibold mb-2">
          {t(
            "pages.analysis.chartTitle",
            "D3 Chart: Average hkPercent by Topic",
          )}
        </h2>
        <p className="text-[var(--on-surface-variant)] mb-3">
          {t(
            "pages.analysis.chartDescription",
            "Bar chart generated with D3, summarizing average hkPercent per topic.",
          )}
        </p>

        {loading ? (
          <div className="text-center p-6">
            <span className="loading loading-spinner" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-[var(--on-surface-variant)]">
            {t("common.noResultsFound")}
          </p>
        ) : (
          <TopicAverageBarChart data={topicAverages} />
        )}
      </div>

      <div className="academic-panel p-4 overflow-auto">
        {loading ? (
          <div className="text-center p-6">
            <span className="loading loading-spinner" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-[var(--on-surface-variant)]">
            {t("common.noResultsFound")}
          </p>
        ) : (
          <PivotTableUI
            data={records}
            onChange={(nextConfig: any) => setPivotConfig(nextConfig)}
            renderers={TableRenderers}
            sorters={sorters}
            unusedOrientationCutoff={Infinity}
            {...pivotConfig}
          />
        )}
      </div>
    </div>
  );
}
