import { Link } from 'react-router-dom';
import { Clock, Star } from 'lucide-react';

const MovieCard = ({ movie }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'now_showing': return 'bg-green-100 text-green-800';
      case 'upcoming': return 'bg-blue-100 text-blue-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Link to={`/movies/${movie._id}`} className="card group cursor-pointer hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
      <div className="relative overflow-hidden rounded-lg">
        <img
          src={movie.poster}
          alt={movie.title}
          className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            e.target.src = 'https://via.placeholder.com/300x400?text=No+Image';
          }}
        />
        
        <div className="absolute top-3 right-3 bg-black bg-opacity-70 text-white px-2 py-1 rounded text-sm flex items-center space-x-1">
          <Star size={14} />
          <span>{movie.rating || 'N/A'}</span>
        </div>
        
        <div className="absolute top-3 left-3">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(movie.status)}`}>
            {movie.status?.replace('_', ' ') || 'Unknown'}
          </span>
        </div>
        
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent p-4">
          <h3 className="text-white font-bold text-lg mb-1 truncate">{movie.title}</h3>
          <div className="flex items-center text-blue-100 text-sm space-x-2">
            <Clock size={14} />
            <span>{movie.duration} mins</span>
          </div>
        </div>
      </div>
      
      <div className="mt-4 p-2">
        <p className="text-sm text-gray-600 line-clamp-2 mb-3">{movie.description}</p>
        <div className="flex flex-wrap gap-2">
          {movie.genre?.slice(0, 3).map((genre) => (
            <span key={genre} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
              {genre}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
};

export default MovieCard;