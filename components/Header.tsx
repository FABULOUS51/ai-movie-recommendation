import React, { useState } from 'react';
import { View } from '../types';

interface HeaderProps {
  currentView: View;
  setCurrentView: (view: View) => void;
  onSearch: (term: string) => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, setCurrentView, onSearch }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      onSearch(searchTerm.trim());
      setSearchTerm('');
    }
  };

  const navItems = [
    { view: View.BROWSE, label: 'Browse' },
    { view: View.AI_RECOMMENDER, label: 'AI Recommender' },
    { view: View.WATCHED, label: 'Watched List' },
  ];

  return (
    <header className="bg-brand-surface/80 backdrop-blur-sm sticky top-0 z-50 shadow-md">
      <div className="container mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-brand-primary cursor-pointer" onClick={() => setCurrentView(View.BROWSE)}>
          CineSuggest AI
        </h1>
        <nav className="flex items-center space-x-2 md:space-x-4 order-last md:order-none w-full md:w-auto justify-center">
          {navItems.map(item => (
            <button
              key={item.view}
              onClick={() => setCurrentView(item.view)}
              className={`text-sm md:text-base px-3 py-2 rounded-md font-medium transition-colors ${
                currentView === item.view
                  ? 'bg-brand-primary text-white'
                  : 'text-brand-secondary hover:text-white hover:bg-brand-surface'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <form onSubmit={handleSearchSubmit} className="w-full sm:w-auto">
          <input
            type="search"
            placeholder="Search movies & series..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-64 bg-brand-bg text-white px-4 py-2 rounded-full focus:outline-none focus:ring-2 focus:ring-brand-primary transition-all"
            aria-label="Search for movies and series"
          />
        </form>
      </div>
    </header>
  );
};

export default Header;
