import React, { useState, useEffect, useCallback } from 'react';
import { Movie, View } from './types';
import { CATEGORIES } from './constants';
import * as geminiService from './services/geminiService';
import useLocalStorage from './hooks/useLocalStorage';

import Header from './components/Header';
import MovieCard from './components/MovieCard';
import LoadingSpinner from './components/LoadingSpinner';

const AI_QUESTIONS = [
    { key: 'mood', question: 'What kind of mood are you in for a movie?' },
    { key: 'genre', question: 'Any favorite genres? (e.g., sci-fi, comedy, thriller)' },
    { key: 'era', question: 'Do you prefer modern films or classics from a specific decade?' },
    { key: 'actor', question: 'Is there a particular actor or director you enjoy?' },
];

const App: React.FC = () => {
    const [currentView, setCurrentView] = useState<View>(View.BROWSE);
    const [movies, setMovies] = useState<Movie[]>([]);
    const [watchedMovies, setWatchedMovies] = useLocalStorage<Movie[]>('watchedMovies', []);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string>(CATEGORIES[0]);
    const [searchTerm, setSearchTerm] = useState<string>('');
    
    const [aiAnswers, setAiAnswers] = useState<Record<string, string>>({});
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

    const fetchData = useCallback(async (action: () => Promise<Movie[]>, view: View) => {
        setIsLoading(true);
        setError(null);
        setMovies([]);
        setCurrentView(view);
        try {
            const results = await action();
            setMovies(results);
        } catch (e) {
            setError('Failed to fetch recommendations. Please try again.');
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        if (currentView === View.BROWSE) {
            fetchData(() => geminiService.getMoviesByCategory(selectedCategory), View.BROWSE);
        }
    }, [selectedCategory, currentView, fetchData]);

    const handleSearch = (term: string) => {
        setSearchTerm(term);
        fetchData(() => geminiService.getMoviesBySearch(term), View.SEARCH);
    };

    const handleCategorySelect = (category: string) => {
        setSelectedCategory(category);
        setCurrentView(View.BROWSE);
    };
    
    const handleAiAnswerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setAiAnswers({ ...aiAnswers, [AI_QUESTIONS[currentQuestionIndex].key]: e.target.value });
    };

    const handleAiQuestionSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (currentQuestionIndex < AI_QUESTIONS.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
        } else {
            fetchData(() => geminiService.getAIRecommendations(aiAnswers), View.AI_RECOMMENDER);
        }
    };
    
    const resetAIRecommender = () => {
        setAiAnswers({});
        setCurrentQuestionIndex(0);
        setMovies([]);
    }

    const toggleWatched = (movie: Movie) => {
        const isWatched = watchedMovies.some(m => m.id === movie.id);
        if (isWatched) {
            setWatchedMovies(watchedMovies.filter(m => m.id !== movie.id));
        } else {
            setWatchedMovies([...watchedMovies, movie]);
        }
    };
    
    const isMovieWatched = (movieId: string) => watchedMovies.some(m => m.id === movieId);

    const renderContent = () => {
        if (isLoading) return <LoadingSpinner />;
        if (error) return <p className="text-center text-red-500">{error}</p>;

        const moviesToShow = currentView === View.WATCHED ? watchedMovies : movies;

        switch (currentView) {
            case View.AI_RECOMMENDER:
                return (
                    <div>
                        {movies.length === 0 ? (
                            <div className="max-w-xl mx-auto bg-brand-surface p-8 rounded-lg shadow-lg">
                                <h2 className="text-2xl font-bold text-white mb-4">{AI_QUESTIONS[currentQuestionIndex].question}</h2>
                                <form onSubmit={handleAiQuestionSubmit}>
                                    <input
                                        type="text"
                                        value={aiAnswers[AI_QUESTIONS[currentQuestionIndex].key] || ''}
                                        onChange={handleAiAnswerChange}
                                        className="w-full bg-brand-bg text-white px-4 py-2 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-primary mb-4"
                                        placeholder="Your answer..."
                                        autoFocus
                                    />
                                    <button type="submit" className="bg-brand-primary text-white px-6 py-2 rounded-md hover:bg-red-700 transition-colors">
                                        {currentQuestionIndex < AI_QUESTIONS.length - 1 ? 'Next Question' : 'Get Recommendations'}
                                    </button>
                                </form>
                            </div>
                        ) : (
                           <div>
                                <div className="text-center mb-6">
                                    <h2 className="text-3xl font-bold text-white">Here are your personalized recommendations!</h2>
                                    <button onClick={resetAIRecommender} className="mt-2 text-brand-primary hover:underline">Start Over</button>
                                </div>
                                {renderMovieList(movies)}
                           </div>
                        )}
                    </div>
                );

            case View.BROWSE:
                return (
                    <div>
                        <div className="flex flex-wrap justify-center gap-2 mb-8">
                            {CATEGORIES.map(cat => (
                                <button
                                    key={cat}
                                    onClick={() => handleCategorySelect(cat)}
                                    className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${selectedCategory === cat ? 'bg-brand-primary text-white' : 'bg-brand-surface text-brand-secondary hover:bg-gray-700'}`}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                        {movies.length > 0 ? renderMovieList(movies) : <p className="text-center text-brand-secondary">No movies found for this category.</p>}
                    </div>
                );
            case View.SEARCH:
                 return (
                    <div>
                        <h2 className="text-3xl font-bold text-white text-center mb-6">Search Results for "{searchTerm}"</h2>
                         {moviesToShow.length > 0 ? renderMovieList(moviesToShow) : <p className="text-center text-brand-secondary">No movies found for your search.</p>}
                    </div>
                );
            case View.WATCHED:
                return (
                    <div>
                        <h2 className="text-3xl font-bold text-white text-center mb-6">Your Watched List</h2>
                        {watchedMovies.length > 0 ? renderMovieList(watchedMovies) : <p className="text-center text-brand-secondary">You haven't added any movies to your watched list yet.</p>}
                    </div>
                );
            default:
                return null;
        }
    };
    
    const renderMovieList = (movieList: Movie[]) => (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {movieList.map((movie, index) => (
                <MovieCard key={movie.id} movie={movie} index={index} isWatched={isMovieWatched(movie.id)} onToggleWatched={toggleWatched} />
            ))}
        </div>
    );

    return (
        <div className="min-h-screen bg-brand-bg text-brand-light font-sans">
            <Header currentView={currentView} setCurrentView={setCurrentView} onSearch={handleSearch} />
            <main className="container mx-auto px-4 py-8">
                {renderContent()}
            </main>
        </div>
    );
};

export default App;