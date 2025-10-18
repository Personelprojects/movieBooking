import { useState } from 'react';
import { CreditCard, Lock, CheckCircle } from 'lucide-react';
import LoadingSpinner from '../Common/LoadingSpinner';
import { useLocation } from 'react-router-dom'; // Add this import

const PaymentForm = ({ 
  onSuccess, 
  totalAmount, 
  bookingData, 
  selectedSeats = [] // Add default prop
}) => { // Add selectedSeats to props
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [loading, setLoading] = useState(false);
  const [cardDetails, setCardDetails] = useState({
    number: '',
    expiry: '',
    cvv: ''
  });

  const handlePayment = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Simulate payment processing
    setTimeout(() => {
      setLoading(false);
      onSuccess?.({
        transactionId: `TXN${Date.now()}`,
        status: 'success'
      });
    }, 2000);
  };

  const isFormValid = cardDetails.number && cardDetails.expiry && cardDetails.cvv;

  return (
    <div className="card">
      <h3 className="text-xl font-semibold mb-6">Payment Details</h3>
      
      <div className="space-y-6">
        {/* Payment Method Selection */}
        <div className="grid grid-cols-2 gap-4">
          <label className={`flex items-center space-x-3 p-3 border-2 rounded-lg cursor-pointer transition-all ${
            paymentMethod === 'card' 
              ? 'border-primary-500 bg-primary-50' 
              : 'border-gray-200 hover:border-gray-300'
          }`}>
            <input
              type="radio"
              name="paymentMethod"
              value="card"
              checked={paymentMethod === 'card'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="sr-only"
            />
            <CreditCard size={20} />
            <span className="font-medium">Credit/Debit Card</span>
          </label>
          
          <label className={`flex items-center space-x-3 p-3 border-2 rounded-lg cursor-pointer transition-all ${
            paymentMethod === 'upi' 
              ? 'border-primary-500 bg-primary-50' 
              : 'border-gray-200 hover:border-gray-300'
          }`}>
            <input
              type="radio"
              name="paymentMethod"
              value="upi"
              checked={paymentMethod === 'upi'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="sr-only"
            />
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            <span className="font-medium">UPI</span>
          </label>
        </div>

        {/* Card Form */}
        {paymentMethod === 'card' && (
          <form onSubmit={handlePayment} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Card Number</label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="1234 5678 9012 3456"
                  maxLength="19"
                  className="input-field pl-10"
                  value={cardDetails.number.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim()}
                  onChange={(e) => {
                    let value = e.target.value.replace(/\s/g, '');
                    value = value.replace(/[^0-9]/gi, '').replace(/(.{4})/g, '$1 ');
                    setCardDetails({ ...cardDetails, number: value });
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Expiry Date</label>
                <input
                  type="text"
                  placeholder="MM/YY"
                  maxLength="5"
                  className="input-field"
                  value={cardDetails.expiry}
                  onChange={(e) => {
                    let value = e.target.value.replace(/\D/g, '');
                    if (value.length >= 2) {
                      value = value.substring(0, 2) + '/' + value.substring(2, 4);
                    }
                    setCardDetails({ ...cardDetails, expiry: value });
                  }}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">CVV</label>
                <input
                  type="text"
                  placeholder="123"
                  maxLength="3"
                  className="input-field"
                  value={cardDetails.cvv}
                  onChange={(e) => {
                    let value = e.target.value.replace(/\D/g, '');
                    setCardDetails({ ...cardDetails, cvv: value });
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isFormValid}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-4 rounded-lg transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <LoadingSpinner size="sm" />
              ) : (
                <>
                  <Lock size={20} />
                  <span>Pay ₹{totalAmount} Securely</span>
                  <CheckCircle size={20} />
                </>
              )}
            </button>
          </form>
        )}

        {/* Amount Summary */}
        <div className="pt-4 border-t border-gray-200">
          <div className="text-right space-y-2">
            <div className="flex justify-between text-sm text-gray-600">
              <span>Total ({selectedSeats.length} seats):</span>
              <span className="font-semibold text-lg text-gray-900">₹{totalAmount}</span>
            </div>
            <div className="text-xs text-gray-500">
              Secure payment. No hidden fees.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PaymentForm;