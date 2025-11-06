import React, { useState, useEffect } from 'react';
import { Movie } from '../types';
import { generateMoviePoster } from '../services/geminiService';
import useLocalStorage from '../hooks/useLocalStorage';

interface MovieCardProps {
  movie: Movie;
  isWatched: boolean;
  onToggleWatched: (movie: Movie) => void;
  index: number;
}

const MovieCard: React.FC<MovieCardProps> = ({ movie, isWatched, onToggleWatched, index }) => {
  const [posterCache, setPosterCache] = useLocalStorage<Record<string, string>>('posterCache', {});
  const [posterUrl, setPosterUrl] = useState<string | undefined>(posterCache[movie.id] || movie.posterUrl);
  const [isLoadingPoster, setIsLoadingPoster] = useState(false);
  const [posterError, setPosterError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const fetchPoster = async () => {
      if (posterUrl) return; // Already have a poster (from cache or props)

      // Stagger API calls more gently to avoid hitting initial rate limits
      await new Promise(resolve => setTimeout(resolve, index * 500));
      if (!isMounted) return;

      setIsLoadingPoster(true);
      setPosterError(null);
      
      try {
        const url = await generateMoviePoster(movie.title, movie.description);
        if (isMounted) {
          if (url) {
            setPosterUrl(url);
            setPosterCache(prevCache => ({ ...prevCache, [movie.id]: url }));
          } else {
            // This case might happen if the API succeeds but returns no image data
            setPosterError('Poster unavailable.');
          }
        }
      } catch (err) {
        // This catch block now runs after the service has exhausted its retries
        if (isMounted) {
            setPosterError('Poster unavailable.');
        }
        // The service already logs the detailed error
        console.error(`Final attempt to generate poster for "${movie.title}" failed.`);
      } finally {
        if (isMounted) {
          setIsLoadingPoster(false);
        }
      }
    };

    fetchPoster();

    return () => {
      isMounted = false;
    };
  }, [movie.id, movie.title, movie.description, posterUrl, index, setPosterCache]);

  return (
    <div className="bg-brand-surface rounded-lg overflow-hidden shadow-lg transform hover:scale-105 transition-transform duration-300 flex flex-col">
      <div className="relative h-96 bg-brand-bg flex items-center justify-center">
        {isLoadingPoster && (
           <div className="w-8 h-8 border-4 border-brand-primary border-t-transparent border-solid rounded-full animate-spin"></div>
        )}
        {posterUrl && !isLoadingPoster && (
          <img src={posterUrl} alt={`Poster for ${movie.title}`} className="w-full h-full object-cover" />
        )}
        {!posterUrl && !isLoadingPoster && (
            <div className="text-brand-secondary text-center p-4">
              <p className="font-bold text-lg">{movie.title}</p>
              {posterError ? 
                <p className="text-sm text-red-400 mt-1">{posterError}</p> :
                <p className="text-sm text-brand-secondary mt-1">Generating poster...</p>
              }
            </div>
        )}
      </div>
      <div className="p-4 flex flex-col flex-grow">
        <h3 className="text-xl font-bold text-brand-light mb-1">{movie.title} <span className="font-normal text-brand-secondary">({movie.year})</span></h3>
        <p className="text-brand-secondary text-sm mb-1">{movie.genre}</p>
        <p className="text-brand-light text-base flex-grow mb-4">{movie.description}</p>
        <button
          onClick={() => onToggleWatched(movie)}
          className={`w-full py-2 px-4 rounded transition-colors duration-300 ${isWatched ? 'bg-gray-600 text-white' : 'bg-brand-primary text-white hover:bg-red-700'}`}
        >
          {isWatched ? 'Remove from Watched' : 'Add to Watched'}
        </button>
      </div>
    </div>
  );
};

export default MovieCard;
