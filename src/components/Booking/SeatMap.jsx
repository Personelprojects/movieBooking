import { useState, useEffect, useCallback } from 'react';
import { Seat, MapPin, Lock, TicketCheck } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../Common/LoadingSpinner'; // Add import
import ErrorMessage from '../Common/ErrorMessage'; // Add import

// ... rest of the component code remains the same

const SeatMap = ({ showId, onSeatsSelect, selectedSeats: propSelectedSeats }) => {
  const [seatsData, setSeatsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  useEffect(() => {
    if (propSelectedSeats) {
      setSelectedSeats(propSelectedSeats);
      onSeatsSelect?.(propSelectedSeats);
    }
  }, [propSelectedSeats, onSeatsSelect]);

  useEffect(() => {
    fetchSeats();
    const interval = setInterval(fetchSeats, 30000);
    return () => clearInterval(interval);
  }, [fetchSeats]);

  const fetchSeats = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/shows/${showId}/seats`);
      setSeatsData(data);
    } catch (err) {
      setError('Failed to load seat map');
      toast.error('Failed to load seats');
    } finally {
      setLoading(false);
    }
  }, [showId]);

  const getSeatStyle = (status, type) => {
    const baseStyle = 'w-10 h-10 rounded-lg border-2 mx-1 flex items-center justify-center text-xs font-medium transition-all duration-200';
    
    const statusStyles = {
      available: 'bg-green-400 border-green-500 hover:bg-green-500 cursor-pointer hover:scale-110',
      selected: 'bg-primary-600 border-primary-700 scale-110 ring-2 ring-primary-400 ring-offset-2',
      locked: 'bg-yellow-400 border-yellow-500 cursor-not-allowed',
      booked: 'bg-gray-400 border-gray-500 cursor-not-allowed',
    };

    const typeStyles = {
      regular: '',
      premium: 'bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-300',
      vip: 'bg-gradient-to-br from-purple-50 to-pink-50 border-purple-300',
      recliner: 'bg-gradient-to-br from-red-50 to-orange-50 border-red-300',
    };

    return `${baseStyle} ${statusStyles[status] || statusStyles.booked} ${typeStyles[type] || ''}`;
  };

  const toggleSeat = (seatNumber, status) => {
    if (status !== 'available') return;

    const newSelected = selectedSeats.includes(seatNumber)
      ? selectedSeats.filter(s => s !== seatNumber)
      : [...selectedSeats, seatNumber].sort();

    setSelectedSeats(newSelected);
    onSeatsSelect?.(newSelected);
  };

  if (loading) {
    return (
      <div className="card">
        <LoadingSpinner message="Loading seat map..." />
      </div>
    );
  }

  if (error || !seatsData) {
    return (
      <div className="card">
        <ErrorMessage error={error} onRetry={fetchSeats} />
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <MapPin size={20} className="text-primary-600" />
          <h3 className="text-xl font-semibold text-gray-900">Select Your Seats</h3>
        </div>
        <div className="text-sm text-gray-600">
          {seatsData.availableSeats} seats available
        </div>
      </div>

      {/* Legend */}
      <div className="grid grid-cols-4 gap-4 mb-6 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 bg-green-400 rounded border border-green-500"></div>
          <span className="text-gray-700">Available</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 bg-primary-600 rounded border-2 border-primary-700"></div>
          <span className="text-gray-700">Selected</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 bg-yellow-400 rounded border border-yellow-500"></div>
          <span className="text-gray-700">Locked</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-5 h-5 bg-gray-400 rounded border border-gray-500"></div>
          <span className="text-gray-700">Booked</span>
        </div>
      </div>

      {/* Screen */}
      <div className="bg-gradient-to-b from-gray-300 to-gray-400 h-6 rounded-t-xl mb-6 relative mx-auto w-3/4">
        <div className="absolute inset-0 bg-gradient-to-b from-white via-white to-transparent rounded-t-xl"></div>
        <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 text-xs font-medium text-gray-700">
          SCREEN THIS WAY
        </div>
      </div>

      {/* Seat Layout */}
      <div className="max-h-96 overflow-y-auto space-y-3">
        {Object.entries(seatsData.seatMap).map(([row, rowSeats]) => (
          <div key={row} className="flex items-center justify-center">
            <span className="w-12 text-right font-semibold text-gray-700 mr-4">{row}</span>
            <div className="flex space-x-1">
              {rowSeats.map((seat) => (
                <button
                  key={seat.seatNumber}
                  onClick={() => toggleSeat(seat.seatNumber, seat.status)}
                  className={getSeatStyle(seat.status, seat.type)}
                  disabled={seat.status !== 'available'}
                  title={`${seat.seatNumber} - ${seat.type} (₹${seat.price})`}
                >
                  <span className="text-xs">{seat.seatNumber.slice(-2)}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Seats Summary */}
      {selectedSeats.length > 0 && (
        <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
            <TicketCheck size={20} className="text-primary-600 mr-2" />
            Selected Seats ({selectedSeats.length})
          </h4>
          <div className="flex flex-wrap gap-2 mb-3">
            {selectedSeats.map(seat => (
              <span
                key={seat}
                className="bg-primary-100 text-primary-800 px-3 py-1 rounded-full text-sm font-medium"
              >
                {seat}
              </span>
            ))}
          </div>
          <p className="text-sm text-gray-600">
            Click seats to select/deselect. Seats are locked for 10 minutes during booking.
          </p>
        </div>
      )}
    </div>
  );
};

export default SeatMap;