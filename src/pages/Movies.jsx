import MovieList from '../components/Movies/MovieList';

const Movies = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Movies</h1>
        <p className="text-gray-600 mt-2">Discover and book the latest movies</p>
      </div>
      <MovieList />
    </div>
  );
};

export default Movies;