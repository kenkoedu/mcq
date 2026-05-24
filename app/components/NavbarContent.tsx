import React from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { FaCalendarAlt, FaTags, FaWrench, FaEye, FaUserShield, FaBars } from 'react-icons/fa';
import { TbMath } from 'react-icons/tb';
import { useDisplaySettings } from '~/contexts/DisplaySettingsContext';
import LoginButton from './LoginButton';

const NavbarContent = () => {
  const { t } = useTranslation();
  const { showMetadata, showPercent, showAnswer, language, toggleMetadata, togglePercent, toggleAnswer, toggleLanguage } = useDisplaySettings();
  // State for drawer checkbox - needed to close it programmatically
  const drawerCheckboxRef = React.useRef<HTMLInputElement>(null);

  const closeDrawer = () => {
    if (drawerCheckboxRef.current) {
      drawerCheckboxRef.current.checked = false;
    }
  };

  return (
    // Wrap the navbar content in drawer structure
    <div className="drawer">
      {/* Hidden checkbox to control drawer state */}
      <input id="my-drawer" type="checkbox" className="drawer-toggle" ref={drawerCheckboxRef} />

      {/* Page content (includes the navbar itself) */}
      <div className="drawer-content flex flex-col">
        <div className="navbar bg-sky-200 py-4 w-full">
          <div className="navbar-start">
            {/* Hamburger button for drawer */}
            <div className="flex-none md:hidden">
              <label htmlFor="my-drawer" className="btn btn-square btn-ghost">
                <FaBars className="h-5 w-5" />
              </label>
            </div>
            {/* Title */}
            <Link to="/" className="btn btn-ghost text-xl flex items-center place-content-start">
              <TbMath className="mr-2" />
              {t('navbar.title')}
            </Link>
          </div>
          <div className="navbar-center hidden md:flex">
            {/* Horizontal Menu for medium and larger screens */}
            <ul className="menu menu-horizontal px-1 items-center text-xl">
              <li><Link to="/by-year" className="flex items-center"><FaCalendarAlt className="mr-2" />{t('navbar.byYear')}</Link></li>
              <li><Link to="/by-topic" className="flex items-center"><FaTags className="mr-2" />{t('navbar.byTopic')}</Link></li>
              <li><Link to="/exercise-generator" className="flex items-center"><FaWrench className="mr-2" />{t('navbar.exerciseGenerator')}</Link></li>
              <li><Link to="/admin" className="flex items-center"><FaUserShield className="mr-2" />{t('navbar.admin', 'Admin')}</Link></li>
            </ul>
          </div>
          <div className="navbar-end gap-2">
            {/* Settings and Language - Keep these visible */}
            <ul className="menu menu-horizontal px-1 items-center text-xl">
              {/* Display Settings Dropdown */}
              <li>
                <div className="dropdown dropdown-end">
                  <button tabIndex={0} className="btn btn-ghost btn-circle">
                    <FaEye className="h-5 w-5" /> {/* Eye icon for visibility settings */}
                  </button>
                  <ul tabIndex={0} className="menu menu-sm dropdown-content mt-3 z-[20] bg-base-100 rounded-box w-52 p-2 shadow">
                    {/* ... existing settings items ... */}
                    <li>
                      <label className="label cursor-pointer">
                        <span className="label-text">{t('navbar.settings.showMetadata')}</span>
                        <input type="checkbox" className="toggle toggle-lg" checked={showMetadata} onChange={toggleMetadata} />
                      </label>
                    </li>
                    <li>
                      <label className={`label cursor-pointer ${!showMetadata ? 'opacity-50' : ''}`}>
                        <span className="label-text">{t('navbar.settings.showPercent')}</span>
                        <input type="checkbox" className="toggle toggle-lg toggle-secondary" checked={showPercent} onChange={togglePercent} disabled={!showMetadata} />
                      </label>
                    </li>
                    <li>
                      <label className={`label cursor-pointer ${!showMetadata ? 'opacity-50' : ''}`}>
                        <span className="label-text">{t('navbar.settings.showAnswer')}</span>
                        <input type="checkbox" className="toggle toggle-lg toggle-accent" checked={showAnswer} onChange={toggleAnswer} disabled={!showMetadata} />
                      </label>
                    </li>
                  </ul>
                </div>
              </li>

              {/* Language Swap */}
              <li>
                <label className="swap swap-rotate btn btn-ghost text-5xl">
                  {/* ... existing language swap ... */}
                  <input
                    type="checkbox"
                    onChange={toggleLanguage}
                    checked={language === 'en'}
                  />
                  <div className="swap-off">🇭🇰</div>
                  <div className="swap-on">🇬🇧</div>
                </label>
              </li>
            </ul>
            
            {/* Login Button */}
            <LoginButton />
          </div>
        </div>
        {/* The rest of your page content would go here if Layout wasn't handling it */}
      </div>

      {/* Drawer side content */}
      <div className="drawer-side z-20"> {/* Ensure drawer is above content */}
        <label htmlFor="my-drawer" aria-label="close sidebar" className="drawer-overlay"></label>
        <ul className="menu p-4 w-80 min-h-full bg-base-200 text-base-content">
          {/* Sidebar content here */}
          {/* Add onClick to close drawer */}
          <li><Link to="/by-year" onClick={closeDrawer}><FaCalendarAlt className="mr-2" />{t('navbar.byYear')}</Link></li>
          <li><Link to="/by-topic" onClick={closeDrawer}><FaTags className="mr-2" />{t('navbar.byTopic')}</Link></li>
          <li><Link to="/exercise-generator" onClick={closeDrawer}><FaWrench className="mr-2" />{t('navbar.exerciseGenerator')}</Link></li>
          <li><Link to="/admin" onClick={closeDrawer}><FaUserShield className="mr-2" />{t('navbar.admin', 'Admin')}</Link></li>
          {/* You could potentially add settings toggles here too if desired */}
        </ul>
      </div>
    </div>
  );
};

export default NavbarContent;
