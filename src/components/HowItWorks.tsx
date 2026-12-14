import React from 'react';
import {
  BookOpen,
  Sparkles,
  Cpu,
  MessageSquare,
  Sliders,
  PhoneCall,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

interface HowItWorksProps {
  onSwitchToChat: () => void;
  onSwitchToAdmin: () => void;
  onOpenSalesModal: () => void;
}

export const HowItWorks: React.FC<HowItWorksProps> = ({
  onSwitchToChat,
  onSwitchToAdmin,
  onOpenSalesModal,
}) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Hero Header */}
      <div className="max-w-3xl mb-12">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAE6DE] border border-[#DDD7CC] text-xs font-medium text-[#292524] mb-4">
          <BookOpen className="w-3.5 h-3.5" />
          <span>Platform Guide & Architecture</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#0F172A] mb-4">
          How PropAssist Works
        </h1>
        <p className="text-base sm:text-lg text-[#57534E] leading-relaxed">
          PropAssist is an enterprise-grade real-estate advisory and builder knowledge platform. It connects prospective luxury buyers with verified project dossiers while empowering developers with real-time dossier curation, PDF brochure text extraction, and sales lead tracking.
        </p>
      </div>

      {/* Quick Navigation Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
        <div className="bg-white border border-[#E2DDD5] rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E2DDD5] flex items-center justify-center text-[#0F172A] mb-4">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-sans text-base font-semibold text-[#0F172A] mb-2">
              Buyer Chat Concierge
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed mb-6">
              Explore active project dossiers, inquire about 2BHK/3BHK configurations, pricing, RERA IDs, and amenities with grounded AI assistance.
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToChat}
            className="inline-flex items-center justify-between w-full px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-[#1E293B] transition-colors"
          >
            <span>Launch Buyer Chat</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-white border border-[#E2DDD5] rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E2DDD5] flex items-center justify-center text-[#0F172A] mb-4">
              <Sliders className="w-5 h-5" />
            </div>
            <h3 className="font-sans text-base font-semibold text-[#0F172A] mb-2">
              Builder Admin Console
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed mb-6">
              Publish project notes, upload PDF brochures with client-side text extraction, toggle source active states, and manage sales callback inquiries.
            </p>
          </div>
          <button
            type="button"
            onClick={onSwitchToAdmin}
            className="inline-flex items-center justify-between w-full px-4 py-2.5 rounded-lg border border-[#D6D1C7] bg-white text-[#292524] text-xs font-medium hover:bg-[#F3F0EA] transition-colors"
          >
            <span>Open Builder Admin</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-white border border-[#E2DDD5] rounded-xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E2DDD5] flex items-center justify-center text-[#0F172A] mb-4">
              <PhoneCall className="w-5 h-5" />
            </div>
            <h3 className="font-sans text-base font-semibold text-[#0F172A] mb-2">
              Sales Callback Desk
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed mb-6">
              Submit callback and site-visit inquiries directly to the private sales team or review active inquiry pipeline status updates.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSalesModal}
            className="inline-flex items-center justify-between w-full px-4 py-2.5 rounded-lg border border-[#D6D1C7] bg-white text-[#292524] text-xs font-medium hover:bg-[#F3F0EA] transition-colors"
          >
            <span>Request Sales Callback</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Core Architectural Pillars */}
      <div className="space-y-12 mb-16">
        <div className="border-b border-[#E2DDD5] pb-6">
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] mb-2">
            Core Modules & Features
          </h2>
          <p className="text-sm text-[#57534E]">
            Detailed breakdown of how PropAssist powers buyer advisory and developer management.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Pillar 1 */}
          <div className="bg-white border border-[#E2DDD5] rounded-xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E2DDD5] flex items-center justify-center text-[#0F172A]">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-sans text-base font-semibold text-[#0F172A]">
              PropAssist Concierge (For Buyers)
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#57534E]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Ask questions about unit configurations, carpet area, milestone schedules, amenities, and RERA IDs grounded strictly in active project dossiers.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Read executive-grade Markdown responses featuring comparison tables and bold key pricing figures.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Easily copy responses to clipboard or trigger the Sales Callback modal for tailored unit quotes and inventory sheets.</span>
              </li>
            </ul>
          </div>

          {/* Pillar 2 */}
          <div className="bg-white border border-[#E2DDD5] rounded-xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E2DDD5] flex items-center justify-center text-[#0F172A]">
              <Sliders className="w-5 h-5" />
            </div>
            <h3 className="font-sans text-base font-semibold text-[#0F172A]">
              Builder Admin Console (For Developers)
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#57534E]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Switch to the Builder Admin tab to create or edit markdown project knowledge sources instantly.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Upload PDF brochures with client-side text extraction (pdfjs-dist) for seamless indexing.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Toggle knowledge sources active/inactive and track incoming sales inquiries through status workflow stages (new, contacted, scheduled, closed).</span>
              </li>
            </ul>
          </div>

          {/* Pillar 3 */}
          <div className="bg-white border border-[#E2DDD5] rounded-xl p-6 space-y-4">
            <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E2DDD5] flex items-center justify-center text-[#0F172A]">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="font-sans text-base font-semibold text-[#0F172A]">
              Live Sync & AI Routing
            </h3>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#57534E]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Real-time Firestore synchronization (onSnapshot) across knowledge_sources, knowledge_blobs, and sales_inquiries.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Robust chat routing through Cloudflare AI Gateway supporting multi-provider fallbacks and Workers AI.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#0F172A] shrink-0 mt-0.5" />
                <span>Strict anti-hallucination guardrails and intelligent concierge redirection for brochure requests.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Step-by-Step Navigation & Usage Instructions */}
      <div className="bg-white border border-[#E2DDD5] rounded-xl p-8 mb-16">
        <h2 className="font-display text-2xl font-semibold text-[#0F172A] mb-6">
          Step-by-Step Usage Guide
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="space-y-3">
            <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-semibold tabular-nums">
              01
            </div>
            <h3 className="font-sans text-sm font-semibold text-[#0F172A]">
              Browse & Ask in Buyer Chat
            </h3>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Click the <strong className="text-[#0F172A]">Buyer Chat</strong> tab at the top. Select starter prompts or type your own real-estate inquiry regarding configurations, pricing, or amenities.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-semibold tabular-nums">
              02
            </div>
            <h3 className="font-sans text-sm font-semibold text-[#0F172A]">
              Request Sales Callback
            </h3>
            <p className="text-xs text-[#57534E] leading-relaxed">
              When inquiring about brochures or tailored unit availability, click <strong className="text-[#0F172A]">Connect with Sales Team</strong> to submit your contact details securely.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-semibold tabular-nums">
              03
            </div>
            <h3 className="font-sans text-sm font-semibold text-[#0F172A]">
              Manage Knowledge in Admin
            </h3>
            <p className="text-xs text-[#57534E] leading-relaxed">
              Switch to the <strong className="text-[#0F172A]">Builder Admin</strong> tab to add new markdown notes, upload PDF brochures, or toggle active project dossiers on or off.
            </p>
          </div>

          <div className="space-y-3">
            <div className="w-8 h-8 rounded-full bg-[#0F172A] text-white flex items-center justify-center text-xs font-semibold tabular-nums">
              04
            </div>
            <h3 className="font-sans text-sm font-semibold text-[#0F172A]">
              Track Inquiries
            </h3>
            <p className="text-xs text-[#57534E] leading-relaxed">
              In Builder Admin, review incoming sales callback requests, inspect lead details, and update workflow statuses from <code className="text-xs bg-[#FAF8F5] px-1 py-0.5 rounded border border-[#E2DDD5]">new</code> to <code className="text-xs bg-[#FAF8F5] px-1 py-0.5 rounded border border-[#E2DDD5]">closed</code>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
