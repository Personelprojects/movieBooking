import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import api from '../services/api';
import { Calendar, MapPin, Ticket, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import ErrorMessage from '../components/Common/ErrorMessage';
import { QRCodeCanvas } from 'qrcode.react'; // Fixed import

const MyBookings = () => {
  // const { user } = useAuth(); // Remove if not used
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/bookings/me/bookings?page=1&limit=10');
      setBookings(data.bookings || []);
    } catch (err) {
      setError('Failed to load bookings');
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    
    try {
      await api.post(`/bookings/${bookingId}/cancel`, {
        reason: 'User cancelled via web'
      });
      toast.success('Booking cancelled successfully');
      fetchBookings();
    } catch (error) {
      toast.error('Failed to cancel booking');
    }
  };

  const openBookingDetails = (booking) => {
    setSelectedBooking(booking);
  };

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} onRetry={fetchBookings} />;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">My Bookings</h1>
      
      {bookings.length === 0 ? (
        <div className="text-center py-12">
          <Ticket className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No bookings found</h3>
          <p className="text-gray-500">Book your first movie ticket today!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => (
            <div key={booking._id} className="card">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-4 mb-2">
                    <img
                      src={booking.showId?.movieId?.poster || '/placeholder.jpg'}
                      alt={booking.showId?.movieId?.title}
                      className="w-12 h-16 object-cover rounded"
                      onError={(e) => {
                        e.target.src = '/placeholder.jpg';
                      }}
                    />
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {booking.showId?.movieId?.title || 'Movie Title'}
                      </h3>
                      <div className="flex items-center space-x-4 text-sm text-gray-600 mt-1">
                        <span>
                          <Calendar size={14} className="inline mr-1" />
                          {new Date(booking.showId?.showDate || Date.now()).toLocaleDateString()}
                        </span>
                        <span>
                          <Clock size={14} className="inline mr-1" />
                          {booking.showId?.startTime || 'Time'}
                        </span>
                        <span>
                          <MapPin size={14} className="inline mr-1" />
                          {booking.showId?.theaterId?.name || 'Theater'}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4">
                    <div>
                      <p className="text-sm text-gray-600">Booking ID: {booking.bookingId}</p>
                      <p className="text-sm font-semibold text-green-600">
                        ₹{booking.totalAmount || 0} • {booking.tickets?.length || 0} seats
                      </p>
                      {booking.status === 'cancelled' && (
                        <span className="inline-block px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                          Cancelled
                        </span>
                      )}
                    </div>
                    
                    <div className="text-right space-y-2">
                      <button
                        onClick={() => openBookingDetails(booking)}
                        className="text-blue-600 hover:text-blue-700 text-sm"
                      >
                        View Details
                      </button>
                      
                      {booking.status === 'confirmed' && (
                        <button
                          onClick={() => handleCancelBooking(booking.bookingId)}
                          className="bg-red-600 hover:bg-red-700 text-white text-sm px-3 py-1 rounded"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Booking Details Modal */}
      {selectedBooking && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full max-h-screen overflow-y-auto">
            <div className="p-6">
              <h3 className="text-lg font-semibold mb-4">Booking Details</h3>
              
              <div className="space-y-4 mb-6">
                <div>
                  <p className="font-semibold">{selectedBooking.showId?.movieId?.title || 'Movie'}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(selectedBooking.showId?.showDate || Date.now()).toLocaleDateString()} | {selectedBooking.showId?.startTime || 'Time'}
                  </p>
                </div>
                
                <div>
                  <p className="font-mono text-sm">ID: {selectedBooking.bookingId}</p>
                  <p className="text-sm">Total: ₹{selectedBooking.totalAmount || 0}</p>
                </div>
                
                <div>
                  <h4 className="font-medium mb-2">Seats:</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedBooking.tickets?.map(ticket => (
                      <span key={ticket.seatNumber} className="px-2 py-1 bg-gray-100 rounded text-sm">
                        {ticket.seatNumber}
                      </span>
                    )) || <span>No seats</span>}
                  </div>
                </div>
                
                <QRCodeCanvas
                  value={selectedBooking.bookingId}
                  size={128}
                  style={{ display: 'block', margin: 'auto' }}
                />
              </div>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setSelectedBooking(null)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 rounded"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookings;