import React, { useState } from 'react';
import {
  GraduationCap,
  Star,
  Send,
  MessageSquare,
  Building,
  Calendar,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  Mail,
  MapPin,
  HeartPulse,
  Copy,
  Check
} from 'lucide-react';
import { submitFeedback } from '../services/api';
import { useToast } from '../components/Toast';

const ContactPage = () => {
  const { addToast } = useToast();

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState('Usability & Design');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim() || message.trim().length < 5) {
      addToast('Please enter your feedback message (at least 5 characters).', 'error');
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedback({
        rating,
        category,
        message: message.trim(),
      });
      setSubmitted(true);
      setMessage('');
      addToast('Feedback submitted successfully! Thank you for your review.', 'success');
    } catch (err) {
      console.error('Feedback submission error', err);
      addToast('Failed to submit feedback. Ensure backend is running.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('cse.gechassan@edu.in');
    setCopiedEmail(true);
    addToast('Department email copied to clipboard!', 'info');
    setTimeout(() => setCopiedEmail(false), 2500);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-2">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-purple-100 text-purple-800 text-xs font-semibold">
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Project Team & User Feedback</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Contact & Project Feedback
        </h1>
        <p className="text-slate-600 text-sm">
          We welcome your questions, evaluations, and suggestions for improving our academic screening system.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left: Feedback Form */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-10 rounded-3xl border border-purple-100 shadow-soft-lg space-y-6">
          <div className="border-b border-purple-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900">Share Your Experience</h2>
            <p className="text-xs text-slate-500">Your feedback helps refine the machine learning screening model.</p>
          </div>

          {submitted ? (
            <div className="p-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-4 animate-in fade-in">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-emerald-950">Thank You For Your Feedback!</h3>
                <p className="text-xs text-emerald-800 leading-relaxed max-w-sm mx-auto">
                  Your review has been securely saved in the system database. We deeply appreciate your time and support!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
              >
                Submit Another Feedback
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Star Rating */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Rate Your Experience (1 to 5 Stars)
                </label>
                <div className="flex items-center space-x-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className="p-1 focus:outline-none transition-transform hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          (hoverRating || rating) >= star
                            ? 'text-amber-400 fill-amber-400'
                            : 'text-slate-200'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-slate-600 ml-2">
                    {rating} of 5 Stars
                  </span>
                </div>
              </div>

              {/* Feedback Category */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Feedback Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-purple-100 bg-slate-50/50 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs font-medium"
                >
                  <option value="General Feedback">General Feedback</option>
                  <option value="Suggestions">Feature Suggestion / Enhancement</option>
                  <option value="Technical Problem">Report a Technical Problem</option>
                  <option value="Food Recommendations">Food Recommendations Helpfulness</option>
                  <option value="Yoga Recommendations">Yoga Recommendations Helpfulness</option>
                  <option value="Usability & Design">UI / UX Design & Accessibility</option>
                </select>
              </div>

              {/* Message */}
              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Your Suggestions / Comments <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="4"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us what you found helpful, or what features/questions you would like to see added..."
                  className="w-full px-4 py-3 rounded-2xl border border-purple-100 bg-slate-50/50 text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs leading-relaxed"
                ></textarea>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center space-x-2 px-6 py-3.5 rounded-xl font-bold text-white bg-gradient-to-r from-purple-600 to-rose-500 hover:from-purple-700 hover:to-rose-600 shadow-md shadow-purple-200 transition-all disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting Feedback...' : 'Submit Feedback'}</span>
              </button>

            </form>
          )}

        </div>

        {/* Right: Academic Project Team Card & Contact */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Academic Info Card */}
          <div className="bg-gradient-to-br from-purple-900 via-purple-800 to-indigo-950 rounded-3xl p-7 text-white shadow-xl space-y-5">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-white backdrop-blur-md">
                <GraduationCap className="w-6 h-6 text-purple-300" />
              </div>
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300">
                  College Mini-Project
                </span>
                <h3 className="text-base font-bold text-white">Academic Details</h3>
              </div>
            </div>

            <div className="space-y-3 text-xs border-t border-purple-700/60 pt-4">
              <div>
                <span className="text-purple-300 block text-[10px] uppercase font-semibold">Project Title</span>
                <p className="font-bold text-sm text-white mt-0.5">
                  AI-Based PCOS Symptoms Risk Screening and Analysis
                </p>
              </div>

              <div>
                <span className="text-purple-300 block text-[10px] uppercase font-semibold">Academic Year</span>
                <p className="font-semibold text-white">2026–27</p>
              </div>

              <div>
                <span className="text-purple-300 block text-[10px] uppercase font-semibold">Institution</span>
                <p className="font-semibold text-white">Government Engineering College, Hassan</p>
              </div>

              <div>
                <span className="text-purple-300 block text-[10px] uppercase font-semibold">Department</span>
                <p className="font-semibold text-white">Department of Computer Science and Engineering</p>
              </div>
            </div>
          </div>

          {/* Contact Details Card */}
          <div className="bg-white p-7 rounded-3xl border border-purple-100 shadow-soft space-y-4">
            <h4 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
              <Building className="w-4 h-4 text-purple-600" />
              <span>Campus Information</span>
            </h4>

            <div className="space-y-3 text-xs text-slate-600">
              <div className="flex items-start space-x-3">
                <MapPin className="w-4 h-4 text-purple-500 flex-shrink-0 mt-0.5" />
                <span>Government Engineering College, B.M. Road, Hassan, Karnataka, India</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Mail className="w-4 h-4 text-purple-500 flex-shrink-0" />
                  <span>cse.gechassan@edu.in</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="inline-flex items-center space-x-1 text-[11px] text-purple-700 hover:text-purple-900 font-semibold p-1 rounded"
                >
                  {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedEmail ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="flex items-center space-x-3">
                <Calendar className="w-4 h-4 text-purple-500 flex-shrink-0" />
                <span>Mini-Project Demonstration Review: 2026–27</span>
              </div>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

export default ContactPage;
