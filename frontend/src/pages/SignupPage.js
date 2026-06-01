import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../services/store';
import api from '../services/api';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { FiPhone, FiLock, FiUser, FiCheck, FiArrowRight } from 'react-icons/fi';

function SignupPage() {
  const navigate = useNavigate();
  const { setUser } = useAuthStore();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    phone_number: '',
    code: '',
    full_name: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    let interval;
    if (countdown > 0) {
      interval = setInterval(() => setCountdown((c) => c - 1), 1000);
    }
    return () => clearInterval(interval);
  }, [countdown]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const sendVerificationCode = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/auth/send-verification-sms', {
        phone_number: formData.phone_number,
      });

      toast.success('Verification code sent!');
      setStep(2);
      setCountdown(60);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to send verification code');
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/auth/verify-code', {
        phone_number: formData.phone_number,
        code: formData.code,
      });

      toast.success('Code verified!');
      setStep(3);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to verify code');
    } finally {
      setLoading(false);
    }
  };

  const completeSignup = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);

    try {
      const response = await api.post('/auth/signup', {
        phone_number: formData.phone_number,
        full_name: formData.full_name,
        password: formData.password,
        code: formData.code,
      });

      const { access_token, refresh_token, user } = response.data;

      localStorage.setItem('access_token', access_token);
      localStorage.setItem('refresh_token', refresh_token);
      setUser(user);

      toast.success('Account created successfully!');
      navigate('/chat');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-600 via-emerald-500 to-teal-500">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-lg"
      >
        {/* Header */}
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          className="text-center mb-8"
        >
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-teal-500 flex items-center justify-center mx-auto mb-4">
            <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2C6.48 2 2 6.48 2 12c0 1.54.36 3 .97 4.29L2 22l5.71-.97C9 21.64 10.46 22 12 22c5.52 0 10-4.48 10-10S17.52 2 12 2zm0 18c-1.38 0-2.67-.33-3.82-.91l-.27-.16-2.84.48.48-2.84-.16-.27C4.33 14.67 4 13.38 4 12c0-4.41 3.59-8 8-8s8 3.59 8 8-3.59 8-8 8z"/>
              <path d="M17.25 14.77c-.27-.14-1.59-.78-1.84-.87-.25-.09-.43-.14-.61.14-.18.27-.7.87-.86 1.05-.16.18-.32.2-.59.07-.27-.14-1.13-.42-2.16-1.33-.8-.71-1.34-1.59-1.5-1.86-.16-.27-.02-.42.12-.56.13-.12.27-.32.41-.48.14-.16.18-.27.27-.45.09-.18.05-.34-.02-.48-.07-.14-.61-1.46-.84-2-.22-.52-.45-.45-.61-.46h-.52c-.18 0-.48.07-.73.34-.25.27-.96.94-.96 2.3s.98 2.66 1.12 2.84c.14.18 1.94 2.96 4.7 4.15.66.28 1.17.45 1.57.58.66.21 1.26.18 1.74.11.53-.08 1.59-.65 1.82-1.28.23-.63.23-1.17.16-1.28-.07-.11-.25-.18-.52-.32z"/>
            </svg>
          </div>
          <h1 className="text-4xl font-bold text-gray-900">Bitese</h1>
          <p className="text-gray-500 mt-2">Create your account</p>
        </motion.div>

        {/* Progress Steps */}
        <div className="flex justify-between items-center mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex flex-col items-center flex-1">
              <motion.div
                animate={{
                  backgroundColor: step >= s ? '#10b981' : '#e5e7eb',
                  scale: step === s ? 1.1 : 1,
                }}
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold mb-2"
              >
                {step > s ? <FiCheck /> : s}
              </motion.div>
              <span className="text-xs text-gray-600">
                {s === 1 ? 'Phone' : s === 2 ? 'Verify' : 'Profile'}
              </span>
            </div>
          ))}
        </div>

        {/* Step 1: Phone */}
        {step === 1 && (
          <motion.form
            key="step1"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            onSubmit={sendVerificationCode}
            className="space-y-4"
          >
            <div className="relative">
              <FiPhone className="absolute left-4 top-4 text-gray-400 text-xl" />
              <input
                type="tel"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                placeholder="+256 701 234 567"
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 transition text-lg"
                required
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold py-3 px-4 rounded-2xl hover:shadow-xl transition duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? 'Sending...' : 'Send Code'} <FiArrowRight />
            </motion.button>
          </motion.form>
        )}

        {/* Step 2: Verification */}
        {step === 2 && (
          <motion.form
            key="step2"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            onSubmit={verifyCode}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                Enter 6-digit code
              </label>
              <input
                type="text"
                name="code"
                value={formData.code}
                onChange={handleChange}
                placeholder="000000"
                maxLength="6"
                className="w-full px-4 py-4 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 text-center text-4xl tracking-widest font-bold"
                required
              />
            </div>

            <p className="text-center text-sm font-semibold text-gray-500">
              {countdown > 0 ? (
                <span>Resend in <span className="text-green-500">{countdown}s</span></span>
              ) : (
                <button
                  type="button"
                  onClick={() => setCountdown(60)}
                  className="text-green-500 hover:underline"
                >
                  Resend code
                </button>
              )}
            </p>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading || formData.code.length !== 6}
              className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold py-3 px-4 rounded-2xl hover:shadow-xl transition duration-200 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? 'Verifying...' : 'Verify Code'} <FiCheck />
            </motion.button>
          </motion.form>
        )}

        {/* Step 3: Profile */}
        {step === 3 && (
          <motion.form
            key="step3"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            onSubmit={completeSignup}
            className="space-y-4"
          >
            <div className="relative">
              <FiUser className="absolute left-4 top-4 text-gray-400 text-xl" />
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                placeholder="Your Full Name"
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 transition"
                required
              />
            </div>

            <div className="relative">
              <FiLock className="absolute left-4 top-4 text-gray-400 text-xl" />
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create password"
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 transition"
                required
              />
            </div>

            <div className="relative">
              <FiLock className="absolute left-4 top-4 text-gray-400 text-xl" />
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm password"
                className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-green-500 focus:ring-4 focus:ring-green-100 transition"
                required
              />
            </div>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold py-3 px-4 rounded-2xl hover:shadow-xl transition duration-200 disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Complete Signup'}
            </motion.button>
          </motion.form>
        )}

        {/* Footer */}
        <p className="text-center mt-6 text-gray-600">
          Already have an account?{' '}
          <button
            onClick={() => navigate('/login')}
            className="text-green-600 font-bold hover:text-green-700"
          >
            Login here
          </button>
        </p>
      </motion.div>
    </div>
  );
}

export default SignupPage;
