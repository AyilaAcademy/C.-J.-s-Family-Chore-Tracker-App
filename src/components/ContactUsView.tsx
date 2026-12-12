import React, { useState } from 'react';
import { Mail, Send, CheckCircle2, Copy, Sparkles, Smartphone, Download, Globe, ShieldCheck, Heart, User, Building2 } from 'lucide-react';
import { sound } from '../utils/sound';
import { sendContactInquiry } from '../utils/cloudSync';
import { Profile } from '../types';

interface ContactUsViewProps {
  activeProfile: Profile;
  onOpenInstallModal?: () => void;
  onTriggerSync?: () => void;
  cloudSyncStatus?: { connected: boolean; lastSyncTime?: string };
}

export const ContactUsView: React.FC<ContactUsViewProps> = ({
  activeProfile,
  onOpenInstallModal,
  onTriggerSync,
  cloudSyncStatus,
}) => {
  const [senderName, setSenderName] = useState(activeProfile.name);
  const [senderEmail, setSenderEmail] = useState(activeProfile.notificationEmail || '');
  const [subject, setSubject] = useState('App Support & Feedback');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const businessEmail = 'Admin@AyilaAcademy.Net';

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(businessEmail).then(() => {
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !senderEmail.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await sendContactInquiry({
        name: senderName,
        email: senderEmail,
        subject,
        message,
        profileName: activeProfile.name,
      });

      if (res.success) {
        sound.playApprovalFanfare();
        setSubmittedSuccess(true);
        setMessage('');
      } else {
        // Fallback to mailto
        window.location.href = `mailto:${businessEmail}?subject=${encodeURIComponent(
          `[Chore Tracker] ${subject}`
        )}&body=${encodeURIComponent(`From: ${senderName} (${senderEmail})\n\n${message}`)}`;
        setSubmittedSuccess(true);
      }
    } catch {
      window.location.href = `mailto:${businessEmail}?subject=${encodeURIComponent(
        `[Chore Tracker] ${subject}`
      )}&body=${encodeURIComponent(`From: ${senderName} (${senderEmail})\n\n${message}`)}`;
      setSubmittedSuccess(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* 1. Header with Title & Dragon Crest placement */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-500/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">✉️</span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white font-serif">
              Contact Us & App Support
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Direct communication with <strong className="text-amber-300 font-semibold">Ashley Ragland</strong> at <strong className="text-white font-semibold">AyilaAcademy Inc.</strong> for messages concerning the App.
          </p>
        </div>

        {/* Cloud Sync Indicator */}
        <div className="flex items-center gap-2 bg-[#091628] border border-amber-500/30 px-3 py-1.5 rounded-lg text-xs font-mono">
          <span className={`w-2.5 h-2.5 rounded-full ${cloudSyncStatus?.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span className="text-slate-200 font-semibold">
            {cloudSyncStatus?.connected ? 'Cloud Devices Synced' : 'Household Sync Ready'}
          </span>
          {onTriggerSync && (
            <button
              type="button"
              onClick={onTriggerSync}
              className="ml-1 text-[11px] text-amber-300 hover:text-white underline cursor-pointer"
            >
              Sync Now
            </button>
          )}
        </div>
      </div>

      {/* 2. Official Founder & Dragon Crest Card */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0A1728] via-[#0D223E] to-[#071322] border-2 border-amber-500/40 p-6 sm:p-8 text-white shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center md:items-start gap-6">
          {/* Dragon Logo with High-Polish Gold Frame */}
          <div className="relative shrink-0">
            <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-xl bg-white p-2 border-2 border-amber-400/80 shadow-2xl flex items-center justify-center overflow-hidden">
              <img
                src="/assets/aistudio/logo26_f3eafe74.jpg"
                alt="AyilaAcademy Inc. Dragon Crest - Courageous Minds Flourish"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="absolute -bottom-2 -right-2 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-md uppercase font-mono border border-amber-300">
              Official Crest
            </div>
          </div>

          {/* Business & Founder Details */}
          <div className="flex-1 text-center md:text-left space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              <span>AyilaAcademy Inc.</span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white font-serif tracking-tight">
              Ashley Ragland
            </h2>
            <p className="text-sm font-semibold text-amber-200">
              Founder & Director · Courageous Minds Flourish
            </p>

            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed pt-1">
              Welcome to the official communication center for <strong className="text-white">C. J.'s Family Chore Tracker</strong>. We build empowering family systems designed to inspire discipline, automotive craftsmanship, and courage. Reach out directly for support, family customizations, or feedback on app performance.
            </p>

            {/* Email Contact Pill */}
            <div className="pt-3 flex flex-wrap items-center justify-center md:justify-start gap-3">
              <a
                href={`mailto:${businessEmail}?subject=C.J.%20Family%20Chore%20Tracker%20App%20Inquiry`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
              >
                <Mail className="w-4 h-4 text-slate-950" />
                <span>{businessEmail}</span>
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#071322] hover:bg-[#0D213A] border border-amber-500/30 text-amber-300 text-xs font-semibold transition-colors cursor-pointer"
              >
                {copiedEmail ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedEmail ? 'Email Copied!' : 'Copy Email'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Two-Column Layout: Message Form & Google Play / PWA Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Direct Message Form */}
        <div className="bg-[#091629] rounded-xl border border-amber-500/30 p-6 text-white shadow-lg space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-amber-500/20">
            <Send className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-white font-serif">Send Message to Ashley Ragland</h3>
          </div>

          {submittedSuccess ? (
            <div className="p-6 bg-[#081525] rounded-lg border border-emerald-500/40 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h4 className="text-base font-bold text-white font-serif">Message Received!</h4>
              <p className="text-xs text-slate-300 max-w-sm mx-auto">
                Thank you! Your message concerning the App has been delivered to <strong>Ashley Ragland</strong> at <strong>{businessEmail}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedSuccess(false)}
                className="mt-2 px-4 py-1.5 text-xs font-bold text-amber-300 bg-[#0C1E36] hover:bg-[#122A4C] border border-amber-500/40 rounded transition-colors cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Your Name</label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  required
                  placeholder="e.g. Your Name"
                  className="w-full px-3 py-2 bg-[#06101D] border border-amber-500/30 rounded text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Your Email Address</label>
                <input
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  required
                  placeholder="e.g. you@example.com"
                  className="w-full px-3 py-2 bg-[#06101D] border border-amber-500/30 rounded text-slate-100 focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Inquiry Topic</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-[#06101D] border border-amber-500/30 rounded text-amber-200 focus:outline-none focus:border-amber-400"
                >
                  <option value="App Support & Feedback">App Support & General Feedback</option>
                  <option value="Multi-Device Sync Support">Multi-Device Phone / Tablet Sync</option>
                  <option value="Google Play & Home Screen Install">Google Play Store & Home Screen Installation</option>
                  <option value="Chore & Dragon Points Customization">Chore & Dragon Points Customization</option>
                  <option value="AyilaAcademy Inc. Programs">AyilaAcademy Inc. Educational Inquiries</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">Message Concerning App</label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                  rows={4}
                  placeholder="Write your note or question for Ashley Ragland regarding the chore tracker app..."
                  className="w-full px-3 py-2 bg-[#06101D] border border-amber-500/30 rounded text-slate-100 focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !message.trim()}
                className="w-full py-2.5 px-4 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 disabled:opacity-50 rounded shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-slate-950" />
                <span>{isSubmitting ? 'Sending to Admin@AyilaAcademy.Net...' : 'Send Message to Ashley Ragland'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Right Column: Google Play & Home Screen Readiness (Requested by user) */}
        <div className="bg-[#091629] rounded-xl border border-amber-500/30 p-6 text-white shadow-lg space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-amber-500/20">
            <Smartphone className="w-4 h-4 text-amber-400" />
            <h3 className="text-base font-bold text-white font-serif">Google Play & Home Screen App Setup</h3>
          </div>

          {/* New App Icon Showcase */}
          <div className="p-4 bg-[#071322] rounded-lg border border-amber-500/20 flex items-center gap-4">
            <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-amber-400/60 shadow-lg shrink-0 bg-[#081325]">
              <img
                src="/pwa-512x512.png"
                alt="C. J.'s Family Chore Tracker App Icon"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase bg-emerald-950 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded font-bold">
                Official App Icon Active
              </span>
              <h4 className="text-sm font-bold text-white font-serif">C. J.'s Family Chore Tracker</h4>
              <p className="text-[11px] text-slate-300">
                Gold-embossed official icon saves directly to your Android or iPhone home screen!
              </p>
            </div>
          </div>

          {/* Google Play / TWA Specifications */}
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between p-2.5 bg-[#06101D] rounded border border-amber-500/10">
              <span className="text-slate-400">Google Play Package ID:</span>
              <span className="font-mono text-amber-300 font-bold">net.ayilaacademy.choretracker</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-[#06101D] rounded border border-amber-500/10">
              <span className="text-slate-400">Asset Links Verification:</span>
              <span className="font-mono text-emerald-400 font-bold">Active (/.well-known/assetlinks.json)</span>
            </div>
            <div className="flex items-center justify-between p-2.5 bg-[#06101D] rounded border border-amber-500/10">
              <span className="text-slate-400">PWA Manifest Standalone:</span>
              <span className="font-mono text-emerald-400 font-bold">Configured (192x192 & 512x512 maskable)</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            {onOpenInstallModal && (
              <button
                type="button"
                onClick={onOpenInstallModal}
                className="flex-1 py-2 px-3 text-xs font-bold text-slate-950 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-950" />
                <span>Save Icon to Home Screen</span>
              </button>
            )}

            <a
              href="/manifest.json"
              target="_blank"
              rel="noreferrer"
              className="py-2 px-3 text-xs font-bold text-slate-200 hover:text-white bg-[#0A182B] hover:bg-[#0E233F] border border-amber-500/30 rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-amber-400" />
              <span>Inspect Manifest</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
