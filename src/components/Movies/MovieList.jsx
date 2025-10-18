import { useState, useEffect,useCallback } from 'react';
import { Search, Filter } from 'lucide-react';
import MovieCard from './MovieCard';
import api from '../../services/api';
import LoadingSpinner from '../Common/LoadingSpinner';
import ErrorMessage from '../Common/ErrorMessage';

const MovieList = () => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    genre: '',
    status: '',
    page: 1
  });
  const [hasMore, setHasMore] = useState(true);

  const fetchMovies = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await api.get('/movies', { params: filters });
      setMovies(data);
      setHasMore(data.length === 10);
    } catch (err) {
      setError('Failed to load movies');
    } finally {
      setLoading(false);
    }
  }, [filters]); // Add filters dependency

  useEffect(() => {
    fetchMovies();
  }, [fetchMovies]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters({ ...filters, search: e.target.search.value, page: 1 });
  };

  const loadMore = () => {
    setFilters(prev => ({ ...prev, page: prev.page + 1 }));
  };

  if (error) {
    return <ErrorMessage error={error} onRetry={fetchMovies} />;
  }

  return (
    <div className="space-y-8">
      {/* Search and Filters */}
      <div className="card">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              name="search"
              placeholder="Search movies..."
              className="input-field pl-10"
            />
          </div>
          <button type="submit" className="btn-primary whitespace-nowrap">
            Search
          </button>
        </form>
      </div>

      {/* Movies Grid */}
      {loading ? (
        <LoadingSpinner message="Loading movies..." />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {movies.map((movie) => (
              <MovieCard key={movie._id} movie={movie} />
            ))}
          </div>
          
          {hasMore && (
            <div className="text-center">
              <button
                onClick={loadMore}
                className="btn-primary"
                disabled={loading}
              >
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MovieList;