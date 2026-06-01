import React, { useState } from 'react';
import { FiX, FiUserPlus, FiQrCode, FiGlobe } from 'react-icons/fi';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import api from '../services/api';
import toast from 'react-hot-toast';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

function AddContactModal({ onClose, onSuccess }) {
  const [method, setMethod] = useState('phone'); // phone or qr
  const [phoneNumber, setPhoneNumber] = useState('');
  const [contactName, setContactName] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [validating, setValidating] = useState(false);
  const [phoneInfo, setPhoneInfo] = useState(null);
  const [isValid, setIsValid] = useState(false);

  const validatePhoneNumber = async (phone) => {
    if (!phone) {
      setPhoneInfo(null);
      setIsValid(false);
      return;
    }

    try {
      setValidating(true);
      
      // Client-side validation
      const valid = isValidPhoneNumber(phone);
      setIsValid(valid);

      if (valid) {
        const phoneNumberObj = parsePhoneNumber(phone);
        
        // Get country info
        const countryResponse = await fetch(`https://restcountries.com/v3.1/alpha/${phoneNumberObj.country}`);
        const countryData = await countryResponse.json();
        
        setPhoneInfo({
          country: phoneNumberObj.country,
          countryName: countryData[0]?.name?.common || phoneNumberObj.country,
          countryFlag: countryData[0]?.flags?.svg || '',
          nationalNumber: phoneNumberObj.nationalNumber,
          internationalFormat: phoneNumberObj.formatInternational(),
          type: phoneNumberObj.getType() || 'MOBILE',
          carrier: 'Unknown', // Would need carrier lookup API
          timezone: countryData[0]?.timezones?.[0] || 'Unknown'
        });

        // Backend validation
        const response = await api.post('/contacts/validate-phone', {
          phone_number: phone
        });

        if (response.data.exists) {
          setPhoneInfo(prev => ({
            ...prev,
            userExists: true,
            userName: response.data.user?.full_name,
            userAvatar: response.data.user?.avatar_url,
            isRegistered: true
          }));
        }
      }
    } catch (error) {
      console.error('Validation error:', error);
    } finally {
      setValidating(false);
    }
  };

  const handlePhoneChange = (value) => {
    setPhoneNumber(value);
    validatePhoneNumber(value);
  };

  const handleAddByPhone = async (e) => {
    e.preventDefault();
    
    if (!phoneNumber.trim()) {
      toast.error('Phone number is required');
      return;
    }

    if (!isValid) {
      toast.error('Please enter a valid phone number');
      return;
    }

    try {
      setLoading(true);
      
      // Send contact request
      const response = await api.post('/contact-requests/send', {
        phone_number: phoneNumber,
        contact_name: contactName,
        message: message || 'Hi! I would like to add you to my contacts.'
      });

      toast.success('Contact request sent!');
      onSuccess && onSuccess();
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Failed to send request';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white z-10">
          <h3 className="text-lg font-semibold">Add Contact</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <FiX size={24} />
          </button>
        </div>

        {/* Method Selection */}
        <div className="flex border-b">
          <button
            onClick={() => setMethod('phone')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 ${
              method === 'phone'
                ? 'border-b-2 border-green-500 text-green-600 bg-green-50'
                : 'text-gray-600'
            }`}
          >
            <FiUserPlus size={20} />
            <span>Phone Number</span>
          </button>
          <button
            onClick={() => setMethod('qr')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 ${
              method === 'qr'
                ? 'border-b-2 border-green-500 text-green-600 bg-green-50'
                : 'text-gray-600'
            }`}
          >
            <FiQrCode size={20} />
            <span>QR Code</span>
          </button>
        </div>

        <div className="p-4">
          {method === 'phone' ? (
            <form onSubmit={handleAddByPhone} className="space-y-4">
              {/* Phone Number Input with Country Selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Phone Number *
                </label>
                <div className="relative">
                  <PhoneInput
                    international
                    defaultCountry="US"
                    value={phoneNumber}
                    onChange={handlePhoneChange}
                    placeholder="Enter phone number"
                    className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    countryCallingCodeEditable={false}
                    addInternationalOption={true}
                  />
                  {validating && (
                    <div className="absolute right-3 top-3">
                      <div className="animate-spin w-5 h-5 border-2 border-green-500 border-t-transparent rounded-full" />
                    </div>
                  )}
                </div>
                
                {/* Validation Status */}
                {phoneNumber && !validating && (
                  <div className="mt-2">
                    {isValid ? (
                      <div className="flex items-center gap-2 text-green-600 text-sm">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                        <span>Valid phone number</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-red-600 text-sm">
                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                        </svg>
                        <span>Invalid phone number</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Phone Info Display */}
              {phoneInfo && isValid && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    {phoneInfo.countryFlag && (
                      <img src={phoneInfo.countryFlag} alt={phoneInfo.country} className="w-8 h-6 object-cover rounded" />
                    )}
                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">{phoneInfo.countryName}</p>
                      <p className="text-sm text-gray-600">{phoneInfo.internationalFormat}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-gray-500">Type</p>
                      <p className="font-medium">{phoneInfo.type}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Timezone</p>
                      <p className="font-medium">{phoneInfo.timezone}</p>
                    </div>
                  </div>

                  {phoneInfo.userExists && (
                    <div className="pt-3 border-t border-blue-300">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-blue-500 flex items-center justify-center text-white font-bold">
                          {phoneInfo.userAvatar ? (
                            <img src={phoneInfo.userAvatar} alt="" className="w-full h-full rounded-full object-cover" />
                          ) : (
                            phoneInfo.userName?.[0]?.toUpperCase() || '?'
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-green-600">✓ On RedOrrange</p>
                          <p className="text-sm text-gray-600">{phoneInfo.userName}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Contact Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact Name (Optional)
                </label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Message (Optional)
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Hi! I would like to add you to my contacts."
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                />
              </div>

              {/* Info Box */}
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <FiGlobe className="text-blue-500 mt-1" size={20} />
                  <div className="text-sm text-gray-600">
                    <p className="font-medium mb-1">International Support</p>
                    <p>We support phone numbers from 195+ countries worldwide. The number will be validated in real-time.</p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !isValid}
                className="w-full py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed font-medium flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <FiUserPlus size={20} />
                    <span>Send Contact Request</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="text-center py-8">
              <FiQrCode size={64} className="mx-auto mb-4 text-gray-400" />
              <p className="text-gray-600 mb-4">
                Scan someone's QR code to add them instantly
              </p>
              <button
                onClick={() => {
                  onClose();
                  // Open QR scanner
                }}
                className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
              >
                Open QR Scanner
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AddContactModal;
