import type { Route } from "./+types/home";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  FaCalendarAlt,
  FaTags,
  FaWrench,
  FaChartBar,
  FaProjectDiagram,
} from "react-icons/fa";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Mathematics MCQ - Home" },
    {
      name: "description",
      content: "Practice mathematics with multiple choice questions",
    },
  ];
}

export default function Home() {
  const { t } = useTranslation();

  return (
    <div className="academic-page">
      <section className="mb-6">
        <h1 className="text-3xl md:text-4xl font-semibold serif-headline">
          {t("navbar.title")}
        </h1>
        <p className="text-[var(--on-surface-variant)] mt-2">
          Practice and browse mathematics MCQs with a focused, paper-like
          layout.
        </p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <Link
          to="/by-year"
          className="academic-panel p-6 hover:shadow-[0px_4px_12px_rgba(0,0,0,0.05)] transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[var(--surface-container-low)] text-primary flex items-center justify-center">
              <FaCalendarAlt className="text-xl" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold serif-headline">
                {t("navbar.byYear")}
              </h2>
              <p className="text-sm text-[var(--on-surface-variant)] mt-1">
                Browse by examination year.
              </p>
            </div>
          </div>
        </Link>

        <Link
          to="/by-topic"
          className="academic-panel p-6 hover:shadow-[0px_4px_12px_rgba(0,0,0,0.05)] transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[var(--surface-container-low)] text-secondary flex items-center justify-center">
              <FaTags className="text-xl" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold serif-headline">
                {t("navbar.byTopic")}
              </h2>
              <p className="text-sm text-[var(--on-surface-variant)] mt-1">
                Filter with topic-driven study focus.
              </p>
            </div>
          </div>
        </Link>

        <Link
          to="/exercise-generator"
          className="academic-panel p-6 hover:shadow-[0px_4px_12px_rgba(0,0,0,0.05)] transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[var(--surface-container-low)] text-accent flex items-center justify-center">
              <FaWrench className="text-xl" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold serif-headline">
                {t("navbar.exerciseGenerator")}
              </h2>
              <p className="text-sm text-[var(--on-surface-variant)] mt-1">
                Assemble custom printable worksheets.
              </p>
            </div>
          </div>
        </Link>

        <Link
          to="/analysis"
          className="academic-panel p-6 hover:shadow-[0px_4px_12px_rgba(0,0,0,0.05)] transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[var(--surface-container-low)] text-info flex items-center justify-center">
              <FaChartBar className="text-xl" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold serif-headline">
                {t("navbar.analysis", "Analysis")}
              </h2>
              <p className="text-sm text-[var(--on-surface-variant)] mt-1">
                Explore pivot-based performance insights.
              </p>
            </div>
          </div>
        </Link>

        <Link
          to="/roadmap"
          className="academic-panel p-6 hover:shadow-[0px_4px_12px_rgba(0,0,0,0.05)] transition-shadow"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-[var(--surface-container-low)] text-success flex items-center justify-center">
              <FaProjectDiagram className="text-xl" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold serif-headline">
                {t("navbar.roadmap", "Roadmap")}
              </h2>
              <p className="text-sm text-[var(--on-surface-variant)] mt-1">
                Visualize topic prerequisites as a structured learning path.
              </p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
