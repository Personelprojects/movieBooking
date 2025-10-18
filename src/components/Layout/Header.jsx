import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bell, User, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
// import { useNavigate, useLocation } from 'react-router-dom'; // Add useLocation


const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path ? 'text-primary-600 border-b-2 border-primary-600' : 'text-gray-700 hover:text-primary-600';

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="text-2xl font-bold text-primary-600 flex items-center">
            🎬 MovieBooking
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/" className={`pb-2 ${isActive('/')}`}>Home</Link>
            <Link to="/movies" className={`pb-2 ${isActive('/movies')}`}>Movies</Link>
            {user && (
              <>
                <Link to="/my-bookings" className={`pb-2 ${isActive('/my-bookings')}`}>Bookings</Link>
                <Link to="/profile" className={`pb-2 ${isActive('/profile')}`}>Profile</Link>
              </>
            )}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                <button className="relative p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors">
                  <Bell size={20} />
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                    3
                  </span>
                </button>
                
                <div className="flex items-center space-x-3 p-2 hover:bg-gray-100 rounded-full cursor-pointer" onClick={() => navigate('/profile')}>
                  <img
                    src={user.avatar || 'https://ui-avatars.com/api/?name=' + user.name}
                    alt="Profile"
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <span className="hidden lg:block font-medium">{user.name}</span>
                </div>
                
                <button
                  onClick={logout}
                  className="btn-danger px-4 py-2 text-sm flex items-center space-x-2"
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="btn-primary px-4 py-2 text-sm"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-transparent border-2 border-primary-600 text-primary-600 hover:bg-primary-600 hover:text-white px-6 py-2 rounded-lg transition-all font-medium"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100"
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile menu */}
        {isMenuOpen && (
          <div className="md:hidden pb-4 border-t border-gray-200">
            <nav className="flex flex-col space-y-4 pt-4">
              <Link to="/" className={`py-2 ${isActive('/')}`}>Home</Link>
              <Link to="/movies" className={`py-2 ${isActive('/movies')}`}>Movies</Link>
              {user && (
                <>
                  <Link to="/my-bookings" className={`py-2 ${isActive('/my-bookings')}`}>Bookings</Link>
                  <Link to="/profile" className={`py-2 ${isActive('/profile')}`}>Profile</Link>
                  <button onClick={logout} className="text-left py-2 text-red-600 hover:text-red-700">Logout</button>
                </>
              )}
              {!user && (
                <>
                  <Link to="/login" className="py-2 text-primary-600 hover:text-primary-700">Login</Link>
                  <Link to="/register" className="py-2 text-primary-600 hover:text-primary-700">Register</Link>
                </>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;