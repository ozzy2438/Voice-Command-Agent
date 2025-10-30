
import React, { useState, useEffect } from 'react';
import { CloseIcon, RefreshIcon, HomeIcon } from './icons';

interface ChromeWindowProps {
  initialQuery?: string;
  onClose: () => void;
}

export const ChromeWindow: React.FC<ChromeWindowProps> = ({ initialQuery = '', onClose }) => {
  const [query, setQuery] = useState(initialQuery);
  const [url, setUrl] = useState('');

  const performSearch = (searchQuery: string) => {
    if (searchQuery) {
      const encodedQuery = encodeURIComponent(searchQuery);
      // Using &igu=1 to help with iframe embedding restrictions
      setUrl(`https://www.google.com/search?q=${encodedQuery}&igu=1`);
    } else {
      setUrl('https://www.google.com/webhp?igu=1');
    }
  };
  
  useEffect(() => {
    performSearch(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(query);
  };

  const handleRefresh = () => {
    const iframe = document.getElementById('browser-iframe') as HTMLIFrameElement;
    if (iframe) {
        iframe.src = iframe.src;
    }
  };

  const handleHome = () => {
    setQuery('');
    setUrl('https://www.google.com/webhp?igu=1');
  };

  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[90vw] h-[85vh] max-w-6xl bg-gray-800 rounded-lg shadow-2xl flex flex-col border border-gray-700 z-20 animate-fade-in">
      {/* Window Header */}
      <div className="bg-gray-700 rounded-t-lg px-4 py-2 flex items-center gap-2 cursor-move">
        <div className="flex gap-2">
            <button onClick={onClose} className="w-3.5 h-3.5 bg-red-500 rounded-full hover:bg-red-600"></button>
            <div className="w-3.5 h-3.5 bg-yellow-500 rounded-full"></div>
            <div className="w-3.5 h-3.5 bg-green-500 rounded-full"></div>
        </div>
        <div className="flex-grow text-center text-sm text-gray-300">
            Chrome
        </div>
        <div className="w-16"></div>
      </div>

      {/* Address Bar */}
      <div className="bg-gray-800 p-2 flex items-center gap-2 border-b border-gray-700">
        <button onClick={handleHome} className="p-1.5 rounded-full hover:bg-gray-700 text-gray-300"><HomeIcon /></button>
        <button onClick={handleRefresh} className="p-1.5 rounded-full hover:bg-gray-700 text-gray-300"><RefreshIcon /></button>
        <form onSubmit={handleFormSubmit} className="flex-grow">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-gray-900 text-gray-200 rounded-full px-4 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search Google or type a URL"
          />
        </form>
      </div>

      {/* Content */}
      <div className="flex-grow bg-white rounded-b-lg overflow-hidden">
        <iframe
          id="browser-iframe"
          src={url}
          className="w-full h-full border-0"
          title="Browser"
          sandbox="allow-forms allow-scripts allow-same-origin"
        ></iframe>
      </div>
    </div>
  );
};
