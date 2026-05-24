import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Topic } from '~/types';
import { fetchTopics as fetchTopicsFromDB } from '~/utils/fetchData';
import { useTranslation } from 'react-i18next';

interface TopicsContextType {
  topics: Topic[];
  loading: boolean;
  error: string | null;
}

const TopicsContext = createContext<TopicsContextType | undefined>(undefined);

export const TopicsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { t } = useTranslation();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch topics once on app initialization
    fetchTopicsFromDB({
      setLoading,
      setError,
      setTopics,
      t,
    });
  }, [t]);

  return (
    <TopicsContext.Provider value={{ topics, loading, error }}>
      {children}
    </TopicsContext.Provider>
  );
};

export const useTopics = (): TopicsContextType => {
  const context = useContext(TopicsContext);
  if (!context) {
    throw new Error('useTopics must be used within a TopicsProvider');
  }
  return context;
};
