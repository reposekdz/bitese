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
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500 to-teal-500 flex items-center justify-center text-white text-3xl font-bold mx-auto mb-4">
            RO
          </div>
          <h1 className="text-4xl font-bold text-gray-900">RedOrrange</h1>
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
