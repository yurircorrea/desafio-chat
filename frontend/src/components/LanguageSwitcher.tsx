'use client';

import { useTranslation } from 'react-i18next';

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  return (
    <div className="flex gap-2 text-xs font-bold">
      <button 
        onClick={() => i18n.changeLanguage('pt')} 
        className={`px-2 py-1 rounded transition-colors ${i18n.language === 'pt' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-300'}`}
      >
        PT
      </button>
      <button 
        onClick={() => i18n.changeLanguage('en')} 
        className={`px-2 py-1 rounded transition-colors ${i18n.language === 'en' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-300'}`}
      >
        EN
      </button>
    </div>
  );
}