import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle } from 'lucide-react'; // Add this import
import api from '../services/api';
import toast from 'react-hot-toast';
import SeatMap from '../components/Booking/SeatMap';
import BookingSummary from '../components/Booking/BookingSummary';
import PaymentForm from '../components/Booking/PaymentForm';
import LoadingSpinner from '../components/Common/LoadingSpinner';
import ErrorMessage from '../components/Common/ErrorMessage';

// ... rest of the component code remains the same

const BookingPage = () => {
  const { showId } = useParams();
  const navigate = useNavigate();
  const [show, setShow] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [lockId, setLockId] = useState(null);
  const [bookingStep, setBookingStep] = useState('select'); // select, confirm, payment, success
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [booking, setBooking] = useState(null);

  const fetchShowDetails = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/shows/${showId}`);
      setShow(data);
    } catch (err) {
      setError('Failed to load show details');
      toast.error('Show not found');
    } finally {
      setLoading(false);
    }
  }, [showId]); // Add showId dependency

  useEffect(() => {
    fetchShowDetails();
  }, [fetchShowDetails]);

  const handleSeatsSelect = (seats) => {
    setSelectedSeats(seats);
  };

  const handleLockSeats = (data) => {
    setLockId(data.lockId);
    setBookingStep('confirm');
  };

  const handleConfirmBooking = async () => {
    try {
      const { data } = await api.post('/bookings', {
        showId,
        seats: selectedSeats,
        lockId,
        paymentMethod: 'card',
      });
      
      setBooking(data);
      setBookingStep('success');
      toast.success('Booking confirmed successfully!');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Booking failed');
    }
  };

  const handlePaymentSuccess = (paymentData) => {
    // Navigate to success page or show confirmation
    setBookingStep('success');
  };

  if (loading) return <LoadingSpinner message="Loading show details..." />;
  if (error) return <ErrorMessage error={error} onRetry={fetchShowDetails} />;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6 flex items-center space-x-4 text-sm text-gray-600">
        <Link to="/movies" className="hover:text-primary-600">Movies</Link>
        <span>/</span>
        <Link to={`/movies/${show?.movieId?._id}`} className="hover:text-primary-600">
          {show?.movieId?.title}
        </Link>
        <span>/</span>
        <span>Booking</span>
      </div>

      {bookingStep === 'success' ? (
        <div className="text-center py-12">
          <div className="bg-green-50 rounded-xl p-8 max-w-md mx-auto">
            <CheckCircle size={64} className="mx-auto text-green-600 mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Booking Confirmed!</h2>
            <p className="text-gray-600 mb-6">Your tickets have been booked successfully.</p>
            <div className="bg-white rounded-lg p-4 mb-6">
              <p className="font-semibold">Booking ID: {booking?.bookingId}</p>
              <p>Total: ₹{booking?.totalAmount}</p>
            </div>
            <button
              onClick={() => navigate('/my-bookings')}
              className="btn-primary w-full"
            >
              View My Bookings
            </button>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Show Details & Seat Map */}
          <div className="lg:col-span-2 space-y-6">
            <div className="card p-6">
              <div className="flex items-start space-x-4">
                <img
                  src={show?.movieId?.poster}
                  alt={show?.movieId?.title}
                  className="w-20 h-28 object-cover rounded-lg flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl font-bold text-gray-900 truncate">
                    {show?.movieId?.title}
                  </h1>
                  <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                    <span>{show?.startTime}</span>
                    <span>•</span>
                    <span>{new Date(show?.showDate).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{show?.theaterId?.name}</span>
                  </div>
                  <div className="mt-2 text-sm text-gray-500">
                    {show?.auditoriumId?.name} | {show?.availableSeats} seats left
                  </div>
                </div>
              </div>
            </div>

            {bookingStep === 'select' && (
              <SeatMap
                showId={showId}
                selectedSeats={selectedSeats}
                onSeatsSelect={handleSeatsSelect}
              />
            )}
          </div>

          {/* Booking Summary */}
          <div className="space-y-6">
            <BookingSummary
              show={show}
              selectedSeats={selectedSeats}
              lockId={lockId}
              bookingStep={bookingStep}
              onLockSeats={handleLockSeats}
              onConfirmBooking={handleConfirmBooking}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingPage;