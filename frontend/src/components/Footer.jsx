import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, GraduationCap, Heart, Lock } from 'lucide-react';
import SakhiLogo from './SakhiLogo';

const Footer = () => {
  return (
    <footer className="bg-[#FFFDFB] border-t border-[#F2E2E5] pt-14 pb-10 text-[#6A5058]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-[#F2E2E5]">
          {/* Brand & Mission */}
          <div className="md:col-span-1 space-y-4">
            <Link to="/home">
              <SakhiLogo showSubtitle />
            </Link>
            <p className="text-xs text-[#7E646C] leading-relaxed">
              A gentle, AI-assisted women’s cycle wellness and PCOS symptom awareness platform supporting 6 Indian languages and voice guidance.
            </p>
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#FDECEF] text-[#9E4257] border border-[#F3CCD4]">
              <span className="w-2 h-2 rounded-full bg-[#B55469]"></span>
              <span>PCOSense AI Engine Inside</span>
            </div>
          </div>

          {/* SAKHI Navigation */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C2231] mb-4">
              Explore SAKHI
            </h4>
            <ul className="space-y-2.5 text-xs font-medium">
              <li><Link to="/home" className="hover:text-[#B55469] transition-colors">Home</Link></li>
              <li><Link to="/dashboard" className="hover:text-[#B55469] transition-colors">Cycle Dashboard</Link></li>
              <li><Link to="/calendar" className="hover:text-[#B55469] transition-colors">Period Calendar</Link></li>
              <li><Link to="/log" className="hover:text-[#B55469] transition-colors">Daily Symptom & Mood Log</Link></li>
              <li><Link to="/insights" className="hover:text-[#B55469] transition-colors">Health Insights & Reports</Link></li>
              <li><Link to="/learn" className="hover:text-[#B55469] transition-colors">Learn About PCOS</Link></li>
              <li><Link to="/screening" className="hover:text-[#B55469] transition-colors">PCOS Risk Screening</Link></li>
            </ul>
          </div>

          {/* Account & Academic Info */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5C2231] mb-4 flex items-center space-x-1.5">
              <GraduationCap className="w-4 h-4 text-[#B55469]" />
              <span>Account & Project</span>
            </h4>
            <ul className="space-y-2 text-xs font-medium mb-4">
              <li><Link to="/profile" className="hover:text-[#B55469] transition-colors">User Profile & Settings</Link></li>
              <li><Link to="/doctor-prep" className="hover:text-[#B55469] transition-colors">Doctor Visit Prep</Link></li>
              <li><Link to="/about-project" className="hover:text-[#B55469] transition-colors font-semibold text-[#7D3244]">About Academic Project</Link></li>
            </ul>
            <div className="text-[11px] space-y-1 text-[#8A6E76] border-t border-[#F2E2E5] pt-3">
              <p className="font-bold text-[#4A343B]">Government Engineering College, Hassan</p>
              <p>Dept. of CSE (2026–27) · Guide: Ms. Lakshmi K C</p>
              <Link to="/admin" className="inline-flex items-center space-x-1 pt-1 hover:text-[#B55469]">
                <Lock className="w-3 h-3" />
                <span>Admin Portal</span>
              </Link>
            </div>
          </div>

          {/* Medical Notice */}
          <div className="bg-[#FDF4F5] p-5 rounded-2xl border border-[#F3CCD4] space-y-2.5">
            <div className="flex items-center space-x-2 text-[#8E394E] text-xs font-bold">
              <ShieldAlert className="w-4 h-4 text-[#B55469] flex-shrink-0" />
              <span>Medical Wellness Notice</span>
            </div>
            <p className="text-xs text-[#6A5058] leading-relaxed">
              SAKHI provides cycle tracking and preliminary PCOS risk screening for awareness and doctor consultation preparation. It does not replace clinical diagnosis by a gynecologist.
            </p>
            <div>
              <Link to="/privacy" className="text-[11px] font-bold text-[#9E4257] hover:underline">
                Privacy & Security Center →
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-[#8E737B] space-y-3 sm:space-y-0">
          <p>&copy; 2026–2027 SAKHI · PCOSense AI Wellness Platform · GEC Hassan.</p>
          <div className="flex items-center space-x-4">
            <Link to="/privacy" className="hover:text-[#B55469]">Privacy</Link>
            <Link to="/contact" className="hover:text-[#B55469]">Feedback</Link>
            <div className="flex items-center space-x-1.5 pl-2">
              <span>Crafted with</span>
              <Heart className="w-3.5 h-3.5 text-[#C96B7E] fill-[#C96B7E]" />
              <span>for Women’s Wellbeing</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
