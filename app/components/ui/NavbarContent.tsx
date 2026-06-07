import React from "react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import {
  FaCalendarAlt,
  FaTags,
  FaWrench,
  FaEye,
  FaUserShield,
  FaBars,
  FaChartBar,
  FaProjectDiagram,
} from "react-icons/fa";
import { TbMath } from "react-icons/tb";
import { useDisplaySettings } from "~/contexts/DisplaySettingsContext";
import LoginButton from "./LoginButton";

const NavbarContent = () => {
  const { t } = useTranslation();
  const {
    showMetadata,
    showPercent,
    showAnswer,
    printTwoColumns,
    language,
    toggleMetadata,
    togglePercent,
    toggleAnswer,
    togglePrintTwoColumns,
    toggleLanguage,
  } = useDisplaySettings();
  const drawerCheckboxRef = React.useRef<HTMLInputElement>(null);

  const closeDrawer = () => {
    if (drawerCheckboxRef.current) {
      drawerCheckboxRef.current.checked = false;
    }
  };

  return (
    <div className="drawer border-b border-(--outline-variant) bg-primary text-primary-content">
      <input
        id="my-drawer"
        type="checkbox"
        className="drawer-toggle"
        ref={drawerCheckboxRef}
      />

      <div className="drawer-content flex flex-col">
        <div className="navbar w-full max-w-7xl mx-auto px-4 md:px-12 py-3">
          <div className="navbar-start">
            <div className="flex-none md:hidden">
              <label
                htmlFor="my-drawer"
                className="btn btn-square btn-ghost text-primary-content"
              >
                <FaBars className="h-5 w-5" />
              </label>
            </div>
            <Link
              to="/"
              className="btn btn-ghost text-lg md:text-xl flex items-center place-content-start font-semibold text-primary-content"
            >
              <TbMath className="mr-2" />
              {t("navbar.title")}
            </Link>
          </div>

          <div className="navbar-center hidden md:flex">
            <ul className="menu menu-horizontal px-1 items-center text-base">
              <li>
                <Link
                  to="/by-year"
                  className="flex items-center text-primary-content"
                >
                  <FaCalendarAlt className="mr-2" />
                  {t("navbar.byYear")}
                </Link>
              </li>
              <li>
                <Link
                  to="/by-topic"
                  className="flex items-center text-primary-content"
                >
                  <FaTags className="mr-2" />
                  {t("navbar.byTopic")}
                </Link>
              </li>
              <li>
                <Link
                  to="/exercise-generator"
                  className="flex items-center text-primary-content"
                >
                  <FaWrench className="mr-2" />
                  {t("navbar.exerciseGenerator")}
                </Link>
              </li>
              <li>
                <Link
                  to="/analysis"
                  className="flex items-center text-primary-content"
                >
                  <FaChartBar className="mr-2" />
                  {t("navbar.analysis", "Analysis")}
                </Link>
              </li>
              <li>
                <Link
                  to="/roadmap"
                  className="flex items-center text-primary-content"
                >
                  <FaProjectDiagram className="mr-2" />
                  {t("navbar.roadmap", "Roadmap")}
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="flex items-center text-primary-content"
                >
                  <FaUserShield className="mr-2" />
                  {t("navbar.admin", "Admin")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="navbar-end gap-1 md:gap-2">
            <ul className="menu menu-horizontal px-1 items-center text-base">
              <li>
                <div className="dropdown dropdown-end">
                  <button
                    tabIndex={0}
                    className="btn btn-ghost btn-circle text-primary-content"
                  >
                    <FaEye className="h-5 w-5" />
                  </button>
                  <ul
                    tabIndex={0}
                    className="menu menu-sm dropdown-content mt-3 z-20 bg-base-100 text-base-content rounded-box w-56 p-2 border border-(--outline-variant) shadow-sm"
                  >
                    <li>
                      <label className="label cursor-pointer">
                        <span className="label-text">
                          {t("navbar.settings.showMetadata")}
                        </span>
                        <input
                          type="checkbox"
                          className="toggle toggle-primary"
                          checked={showMetadata}
                          onChange={toggleMetadata}
                        />
                      </label>
                    </li>
                    <li>
                      <label
                        className={`label cursor-pointer ${!showMetadata ? "opacity-50" : ""}`}
                      >
                        <span className="label-text">
                          {t("navbar.settings.showPercent")}
                        </span>
                        <input
                          type="checkbox"
                          className="toggle toggle-primary"
                          checked={showPercent}
                          onChange={togglePercent}
                          disabled={!showMetadata}
                        />
                      </label>
                    </li>
                    <li>
                      <label
                        className={`label cursor-pointer ${!showMetadata ? "opacity-50" : ""}`}
                      >
                        <span className="label-text">
                          {t("navbar.settings.showAnswer")}
                        </span>
                        <input
                          type="checkbox"
                          className="toggle toggle-primary"
                          checked={showAnswer}
                          onChange={toggleAnswer}
                          disabled={!showMetadata}
                        />
                      </label>
                    </li>
                    <li>
                      <label className="label cursor-pointer">
                        <span className="label-text">
                          {t("navbar.settings.printTwoColumns")}
                        </span>
                        <input
                          type="checkbox"
                          className="toggle toggle-primary"
                          checked={printTwoColumns}
                          onChange={togglePrintTwoColumns}
                        />
                      </label>
                    </li>
                  </ul>
                </div>
              </li>

              <li>
                <label className="swap swap-rotate btn btn-ghost text-3xl text-primary-content">
                  <input
                    type="checkbox"
                    onChange={toggleLanguage}
                    checked={language === "en"}
                  />
                  <div className="swap-off">🇭🇰</div>
                  <div className="swap-on">🇬🇧</div>
                </label>
              </li>
            </ul>

            <LoginButton />
          </div>
        </div>
      </div>

      <div className="drawer-side z-20">
        <label
          htmlFor="my-drawer"
          aria-label="close sidebar"
          className="drawer-overlay"
        ></label>
        <ul className="menu p-4 w-80 min-h-full bg-base-100 text-base-content border-r border-(--outline-variant)">
          <li>
            <Link to="/by-year" onClick={closeDrawer}>
              <FaCalendarAlt className="mr-2" />
              {t("navbar.byYear")}
            </Link>
          </li>
          <li>
            <Link to="/by-topic" onClick={closeDrawer}>
              <FaTags className="mr-2" />
              {t("navbar.byTopic")}
            </Link>
          </li>
          <li>
            <Link to="/exercise-generator" onClick={closeDrawer}>
              <FaWrench className="mr-2" />
              {t("navbar.exerciseGenerator")}
            </Link>
          </li>
          <li>
            <Link to="/analysis" onClick={closeDrawer}>
              <FaChartBar className="mr-2" />
              {t("navbar.analysis", "Analysis")}
            </Link>
          </li>
          <li>
            <Link to="/roadmap" onClick={closeDrawer}>
              <FaProjectDiagram className="mr-2" />
              {t("navbar.roadmap", "Roadmap")}
            </Link>
          </li>
          <li>
            <Link to="/admin" onClick={closeDrawer}>
              <FaUserShield className="mr-2" />
              {t("navbar.admin", "Admin")}
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default NavbarContent;
