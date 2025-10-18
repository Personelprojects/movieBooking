import { useState, useEffect } from 'react';
import { CreditCard, Lock, Calendar, MapPin } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../Common/LoadingSpinner';

const BookingSummary = ({
  show,
  selectedSeats,
  onLockSeats,
  onConfirmBooking,
  lockId,
  bookingStep = 'select'
}) => {
  const [locking, setLocking] = useState(false);
  const [totalAmount, setTotalAmount] = useState(0);

  useEffect(() => {
    if (show && selectedSeats.length > 0) {
      const amount = selectedSeats.reduce((total, seatNumber) => {
        const seat = show.auditoriumId?.seats?.find(s => s.seatNumber === seatNumber);
        const priceTier = show.priceTiers?.find(t => t.seatType === seat?.type);
        return total + (priceTier?.basePrice || 0);
      }, 0);
      setTotalAmount(amount);
    }
  }, [show, selectedSeats]);

  const handleLockSeats = async () => {
    if (!selectedSeats.length) {
      toast.error('Please select seats first');
      return;
    }

    setLocking(true);
    try {
      const { data } = await api.post(`/shows/${show._id}/lock`, {
        seats: selectedSeats,
        holdForSeconds: 600, // 10 minutes
      });
      
      onLockSeats?.(data);
      toast.success(`Seats locked for ${data.remainingTime} seconds!`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to lock seats');
    } finally {
      setLocking(false);
    }
  };

  const handleConfirm = () => {
    if (!lockId) {
      toast.error('Please lock seats first');
      return;
    }
    onConfirmBooking?.();
  };

  if (!show) return null;

  return (
    <div className="space-y-6">
      {/* Show Details */}
      <div className="card">
        <h3 className="font-semibold text-lg mb-4">Show Details</h3>
        <div className="space-y-3 text-sm">
          <div className="flex items-center space-x-3">
            <Calendar size={16} className="text-gray-500" />
            <span>{new Date(show.showDate).toLocaleDateString()} | {show.startTime}</span>
          </div>
          <div className="flex items-center space-x-3">
            <MapPin size={16} className="text-gray-500" />
            <span>{show.theaterId?.name} - {show.auditoriumId?.name}</span>
          </div>
          <div className="flex items-center space-x-3">
            <img
              src={show.movieId?.poster}
              alt={show.movieId?.title}
              className="w-8 h-10 object-cover rounded"
            />
            <span className="font-medium">{show.movieId?.title}</span>
          </div>
        </div>
      </div>

      {/* Selected Seats */}
      {selectedSeats.length > 0 && (
        <div className="card">
          <h4 className="font-semibold mb-3">Selected Seats</h4>
          <div className="flex flex-wrap gap-2 mb-4">
            {selectedSeats.map(seat => (
              <span key={seat} className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm">
                {seat}
              </span>
            ))}
          </div>
          <div className="text-sm space-y-1">
            <p>Seats: {selectedSeats.length}</p>
            <p>Total: ₹{totalAmount.toFixed(2)}</p>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="card p-0">
        {bookingStep === 'select' && (
          <button
            onClick={handleLockSeats}
            disabled={!selectedSeats.length || locking}
            className="w-full btn-primary flex items-center justify-center space-x-2 py-4"
          >
            {locking ? (
              <LoadingSpinner size="sm" />
            ) : (
              <>
                <Lock size={20} />
                <span>{lockId ? 'Extend Lock' : 'Lock Seats'} ({totalAmount > 0 ? `₹${totalAmount}` : 'Free'})</span>
              </>
            )}
          </button>
        )}

        {lockId && bookingStep === 'confirm' && (
          <button
            onClick={handleConfirm}
            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold py-4 rounded-lg transition-all flex items-center justify-center space-x-2"
          >
            <CreditCard size={20} />
            <span>Confirm Booking & Pay ₹{totalAmount}</span>
          </button>
        )}
      </div>

      {/* Lock Status */}
      {lockId && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 text-sm text-yellow-800">
            <Lock size={16} />
            <span>Seats locked for 10 minutes. Complete booking to confirm.</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingSummary;