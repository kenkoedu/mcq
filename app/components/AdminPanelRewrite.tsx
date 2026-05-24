import { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { FaCloudUploadAlt, FaBook, FaTags, FaExchangeAlt } from 'react-icons/fa';
import QuestionUploadForm from './QuestionUploadForm';
import QuestionTopicAssignmentTable from './QuestionTopicAssignmentTable';
import TopicManager from './TopicManager';
import SubtopicManager from './SubtopicManager';
import TextbookManager from './TextbookManager';
import ChapterTopicManager from './ChapterTopicManager';
import type { Topic } from '~/types';

const ADMIN_PASSWORD = 'admin123';

type TopicWithId = Topic & { id: string };

type TabType = 'upload' | 'question-assignment' | 'topics' | 'textbooks';

export default function AdminPanelRewrite() {
  const { t } = useTranslation();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('upload');
  const [selectedTopic, setSelectedTopic] = useState<TopicWithId | null>(null);
  const [topicsStep, setTopicsStep] = useState<number>(1); // 1: Topics, 2: Subtopics

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      setError('');
    } else {
      setError(t('error.generic.details', 'Invalid password'));
    }
  };

  const handleSelectTopic = useCallback((topic: TopicWithId) => {
    setSelectedTopic(topic);
    setTopicsStep(2);
  }, []);

  const handleGoBack = () => {
    if (topicsStep === 2) {
      setTopicsStep(1);
      setSelectedTopic(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <div className="w-full max-w-md p-8 space-y-8 bg-white rounded-lg shadow-md">
          <h1 className="text-2xl font-bold text-center">{t('pages.admin.title')}</h1>

          <form onSubmit={handleLogin} className="mt-8 space-y-6">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input input-bordered w-full mt-1"
              />
            </div>

            {error && <p className="text-error text-sm">{error}</p>}

            <div>
              <button type="submit" className="btn btn-primary w-full">
                Login
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Tab styling
  const tabButtonClasses = (tab: TabType) =>
    `px-6 py-3 border-b-2 font-semibold transition-all ${
      activeTab === tab
        ? 'border-primary text-primary'
        : 'border-transparent text-base-content hover:text-primary'
    }`;

  return (
    <div className="min-h-screen bg-base-100">
      <div className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-8">{t('pages.admin.title', 'Admin Panel')}</h1>

        {/* Tabs Navigation */}
        <div className="flex border-b border-base-300 mb-8 gap-2">
          <button
            className={tabButtonClasses('upload')}
            onClick={() => setActiveTab('upload')}
          >
            <span className="flex items-center gap-2">
              <FaCloudUploadAlt />
              {t('pages.admin.tabs.upload', 'Upload Questions')}
            </span>
          </button>
          <button
            className={tabButtonClasses('question-assignment')}
            onClick={() => setActiveTab('question-assignment')}
          >
            <span className="flex items-center gap-2">
              <FaExchangeAlt />
              {t('pages.admin.tabs.questionAssignment', 'Question-Topic Assignment')}
            </span>
          </button>
          <button className={tabButtonClasses('topics')} onClick={() => setActiveTab('topics')}>
            <span className="flex items-center gap-2">
              <FaTags />
              {t('pages.admin.tabs.topics', 'Topics & Subtopics')}
            </span>
          </button>
          <button className={tabButtonClasses('textbooks')} onClick={() => setActiveTab('textbooks')}>
            <span className="flex items-center gap-2">
              <FaBook />
              {t('pages.admin.tabs.textbooks', 'Textbooks & Chapters')}
            </span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="w-full">
          {activeTab === 'upload' && (
            <div>
              <QuestionUploadForm />
            </div>
          )}

          {activeTab === 'question-assignment' && (
            <div>
              <QuestionTopicAssignmentTable t={t} />
            </div>
          )}

          {activeTab === 'topics' && (
            <div>
              <ul className="steps w-full mb-8">
                <li className={`step ${topicsStep >= 1 ? 'step-primary' : ''}`}>
                  {t('pages.admin.steps.topics', 'Manage Topics')}
                </li>
                <li className={`step ${topicsStep >= 2 ? 'step-primary' : ''}`}>
                  {t('pages.admin.steps.subtopics', 'Manage Subtopics')}
                </li>
              </ul>

              {topicsStep === 1 && (
                <TopicManager t={t} onSelectTopic={handleSelectTopic} />
              )}

              {topicsStep === 2 && selectedTopic && (
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <button className="btn btn-sm btn-outline" onClick={handleGoBack}>
                      &larr; {t('pages.admin.backToTopics', 'Back to Topics')}
                    </button>
                  </div>
                  <SubtopicManager t={t} selectedTopic={selectedTopic} />
                </div>
              )}
            </div>
          )}

          {activeTab === 'textbooks' && (
            <div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Textbooks and Chapters */}
                <div>
                  <h2 className="text-2xl font-bold mb-4">
                    {t('pages.admin.manageTextbooksChapters', 'Manage Textbooks & Chapters')}
                  </h2>
                  <TextbookManager />
                </div>

                {/* Chapter to Topic Mapping */}
                <div>
                  <h2 className="text-2xl font-bold mb-4">
                    {t('pages.admin.mapChaptersToTopics', 'Map Chapters to Topics')}
                  </h2>
                  <ChapterTopicManager t={t} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
