import { ArrowRight, Check, ChevronDown, Copy, ExternalLink, MapPin, Send } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { submitPublicInquiry } from '../services/cmsService';
import type { PageSection, SiteConfig } from '../types/cms';
import { safeUrl } from '../utils/media';
import { ResilientImage } from './ResilientImage';

interface DynamicSectionRendererProps {
  section: PageSection;
  siteConfig: SiteConfig;
}

function SectionHeader({
  kicker,
  title,
  titleEmphasis,
  dark = false,
}: {
  kicker: string;
  title: string;
  titleEmphasis: string;
  dark?: boolean;
}) {
  return (
    <div>
      {kicker && (
        <p
          className={`text-xs font-semibold tracking-[0.18em] uppercase ${
            dark ? 'text-[#f0cbd4]' : 'text-[#880a27]'
          }`}
        >
          {kicker}
        </p>
      )}
      <h2
        className={`mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] ${
          dark ? 'text-white' : 'text-[#201d1e]'
        }`}
      >
        {title}{' '}
        {titleEmphasis && (
          <em className={`italic font-semibold ${dark ? 'text-[#f0cbd4]' : 'text-[#880a27]'}`}>
            {titleEmphasis}
          </em>
        )}
      </h2>
    </div>
  );
}

export function DynamicSectionRenderer({ section, siteConfig }: DynamicSectionRendererProps) {
  const [openAccordion, setOpenAccordion] = useState<string>(section.items[0]?.id || '');
  const [selectedCard, setSelectedCard] = useState<string>(section.items[0]?.id || '');
  const [activeStep, setActiveStep] = useState<number>(0);
  const [copiedAddr, setCopiedAddr] = useState(false);

  // Inquiry form state
  const [parentName, setParentName] = useState('');
  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Elementary (Grades 1–6)');
  const [inquiryType, setInquiryType] = useState<'Admissions' | 'General' | 'Campus Visit'>(
    'Admissions'
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (parentName.trim().length < 2) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 5) {
      setFormError('Please enter a short message or inquiry.');
      return;
    }
    setSubmitting(true);
    try {
      const id = await submitPublicInquiry({
        parentName,
        studentName,
        email,
        phone,
        gradeLevel,
        inquiryType,
        message,
      });
      setSubmittedId(id);
      setParentName('');
      setStudentName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to send inquiry right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!section.visible) return null;

  const ctaUrl = safeUrl(section.ctaHref);
  const secondaryUrl = safeUrl(section.secondaryCtaHref);

  if (section.layoutType === 'editorial-about') {
    return (
      <section id={section.sectionKey} className="py-24 max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-6">
            <SectionHeader
              kicker={section.kicker}
              title={section.title}
              titleEmphasis={section.titleEmphasis}
            />
            {section.imageUrl && (
              <div className="mt-8 border border-[#e9e0dd] bg-[#f6f0ed]">
                <div className="aspect-[4/3] overflow-hidden">
                  <ResilientImage
                    src={section.imageUrl}
                    alt={section.imageCaption || section.title}
                  />
                </div>
                {section.imageCaption && (
                  <p className="px-4 py-3 text-xs font-serif italic text-[#6f6869]">
                    {section.imageCaption}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-6 lg:pt-8">
            {section.leadText && (
              <p className="font-serif text-xl sm:text-2xl font-medium text-[#201d1e] leading-relaxed">
                {section.leadText}
              </p>
            )}
            {section.bodyText && (
              <p className="mt-5 text-base text-[#6f6869] leading-relaxed whitespace-pre-line">
                {section.bodyText}
              </p>
            )}
            {ctaUrl && section.ctaLabel && (
              <a
                href={ctaUrl}
                className="inline-flex items-center gap-2 mt-6 pb-1 text-sm font-semibold text-[#880a27] border-b border-[#cda5b0] hover:border-[#880a27]"
              >
                <span>{section.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}

            {section.items.length > 0 && (
              <div className="mt-10 border-t border-[#e9e0dd]">
                {section.items.map((panel) => {
                  const isOpen = openAccordion === panel.id;
                  return (
                    <div key={panel.id} className="border-b border-[#e9e0dd]">
                      <button
                        type="button"
                        onClick={() => setOpenAccordion(isOpen ? '' : panel.id)}
                        aria-expanded={isOpen}
                        className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                      >
                        <span className="font-serif text-xl font-semibold text-[#201d1e] group-hover:text-[#880a27] transition-colors">
                          {panel.title}
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-[#880a27] transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2 }}
                            className="pb-6 text-sm sm:text-base text-[#6f6869] leading-relaxed"
                          >
                            {panel.description}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (section.layoutType === 'stats-band') {
    return (
      <section id={section.sectionKey} className="bg-[#880a27] text-white py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {section.items.map((stat, idx) => (
              <motion.div
                key={stat.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="border-l border-white/30 pl-5"
              >
                <div className="font-serif text-4xl sm:text-5xl font-semibold tabular-nums">
                  {stat.value || '—'}
                </div>
                <div className="mt-2 text-xs font-semibold tracking-[0.14em] text-[#f0cbd4] uppercase">
                  {stat.label || stat.title}
                </div>
                {stat.subtitle && (
                  <div className="mt-1 text-xs text-white/75">{stat.subtitle}</div>
                )}
              </motion.div>
            ))}
          </div>
          {section.noteText && (
            <p className="mt-6 text-xs text-[#f0cbd4]/90 italic">{section.noteText}</p>
          )}
        </div>
      </section>
    );
  }

  if (section.layoutType === 'feature-cards') {
    const activeItem =
      section.items.find((i) => i.id === selectedCard) || section.items[0] || null;
    return (
      <section id={section.sectionKey} className="bg-[#f6f0ed] py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <SectionHeader
              kicker={section.kicker}
              title={section.title}
              titleEmphasis={section.titleEmphasis}
            />
            {section.leadText && (
              <p className="max-w-md text-sm sm:text-base text-[#6f6869] leading-relaxed">
                {section.leadText}
              </p>
            )}
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
            {section.items.map((card, idx) => {
              const isSelected = activeItem?.id === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelectedCard(card.id)}
                  className={`text-left p-7 border transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[260px] ${
                    isSelected
                      ? 'bg-[#880a27] text-white border-[#880a27] shadow-sm'
                      : 'bg-[#fffdfc] text-[#201d1e] border-[#e9e0dd] hover:border-[#880a27]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`font-mono text-xs font-semibold tracking-widest tabular-nums ${
                        isSelected ? 'text-[#f0cbd4]' : 'text-[#880a27]'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        isSelected ? 'text-[#f0cbd4]' : 'text-[#6f6869]'
                      }`}
                    >
                      {card.label}
                    </span>
                  </div>
                  <div className="mt-8">
                    <h3 className="font-serif text-2xl font-semibold">{card.title}</h3>
                    {card.subtitle && (
                      <p
                        className={`mt-1 text-xs font-semibold tracking-wide uppercase ${
                          isSelected ? 'text-[#f0cbd4]' : 'text-[#880a27]'
                        }`}
                      >
                        {card.subtitle}
                      </p>
                    )}
                    <p
                      className={`mt-3 text-sm leading-relaxed ${
                        isSelected ? 'text-white/90' : 'text-[#6f6869]'
                      }`}
                    >
                      {card.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {section.imageUrl && (
            <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 border border-[#e9e0dd] bg-white items-stretch">
              <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto overflow-hidden">
                <ResilientImage
                  src={section.imageUrl}
                  alt={section.imageCaption || section.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
                <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
                  Selected Focus · {activeItem?.label || 'Curriculum'}
                </p>
                <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#201d1e]">
                  {activeItem?.title}
                </h3>
                <p className="mt-3 text-sm sm:text-base text-[#6f6869] leading-relaxed">
                  {activeItem?.description}
                </p>
                {section.noteText && (
                  <p className="mt-5 text-xs text-[#6f6869] italic">{section.noteText}</p>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  if (section.layoutType === 'split-panel') {
    return (
      <section id={section.sectionKey} className="py-24 max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <SectionHeader
              kicker={section.kicker}
              title={section.title}
              titleEmphasis={section.titleEmphasis}
            />
            {section.leadText && (
              <p className="mt-5 text-base text-[#6f6869] leading-relaxed">
                {section.leadText}
              </p>
            )}
            {section.bodyText && (
              <p className="mt-3 text-sm text-[#6f6869] leading-relaxed">{section.bodyText}</p>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-4">
              {ctaUrl && section.ctaLabel && (
                <a
                  href={ctaUrl}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] transition-colors"
                >
                  <span>{section.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              )}
              {secondaryUrl && section.secondaryCtaLabel && (
                <a
                  href={secondaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#880a27] border-b border-[#cda5b0] pb-1"
                >
                  <span>{section.secondaryCtaLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 border border-[#e9e0dd] bg-[#f6f0ed] p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
              Interactive Enrollment Pathway
            </p>
            {section.items.length > 0 && (
              <>
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {section.items.map((step, idx) => (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`p-3 text-left border transition-colors cursor-pointer ${
                        activeStep === idx
                          ? 'bg-[#880a27] text-white border-[#880a27]'
                          : 'bg-white text-[#201d1e] border-[#e9e0dd] hover:border-[#880a27]'
                      }`}
                    >
                      <span
                        className={`block font-mono text-[11px] font-semibold tabular-nums ${
                          activeStep === idx ? 'text-[#f0cbd4]' : 'text-[#880a27]'
                        }`}
                      >
                        {step.subtitle || `Step 0${idx + 1}`}
                      </span>
                      <span className="mt-1 block text-xs font-semibold truncate">
                        {step.label || step.title}
                      </span>
                    </button>
                  ))}
                </div>

                {section.items[activeStep] && (
                  <motion.div
                    key={section.items[activeStep].id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="mt-5 p-6 bg-white border border-[#e9e0dd]"
                  >
                    <h3 className="font-serif text-xl font-semibold text-[#201d1e]">
                      {section.items[activeStep].title}
                    </h3>
                    <p className="mt-2 text-sm text-[#6f6869] leading-relaxed">
                      {section.items[activeStep].description}
                    </p>
                  </motion.div>
                )}
              </>
            )}

            {section.imageUrl && (
              <div className="mt-5 aspect-[16/9] overflow-hidden border border-[#e9e0dd] bg-white">
                <ResilientImage
                  src={section.imageUrl}
                  alt={section.imageCaption || section.title}
                />
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (section.layoutType === 'dark-showcase') {
    const imgSrc = siteConfig.studentLifeImageUrl || section.imageUrl;
    const imgCap = siteConfig.studentLifeCaption || section.imageCaption;
    return (
      <section
        id={section.sectionKey}
        className="relative bg-[#292224] text-white py-24 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-8 w-96 h-96 rounded-full border border-white/10"
        />
        <div className="relative z-10 max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6">
            <SectionHeader
              kicker={section.kicker}
              title={section.title}
              titleEmphasis={section.titleEmphasis}
              dark
            />
            {section.leadText && (
              <p className="mt-5 text-base text-[#d3c8ca] leading-relaxed">{section.leadText}</p>
            )}
            {section.bodyText && (
              <p className="mt-3 text-sm text-[#c9bdbf] leading-relaxed">{section.bodyText}</p>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-4">
              {ctaUrl && section.ctaLabel && (
                <a
                  href={ctaUrl}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white text-[#880a27] text-xs font-semibold hover:bg-[#f6f0ed] transition-colors"
                >
                  <span>{section.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              )}
              {secondaryUrl && section.secondaryCtaLabel && (
                <a
                  href={secondaryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f0cbd4] hover:text-white"
                >
                  <span>{section.secondaryCtaLabel}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="border border-white/15 bg-black/20 p-3">
              <div className="aspect-[4/3] overflow-hidden">
                <ResilientImage
                  src={imgSrc}
                  alt={imgCap || 'HHCA Student Life'}
                  fallbackLabel="Student Life"
                />
              </div>
              {imgCap && (
                <p className="mt-3 text-center text-xs tracking-[0.14em] text-[#c9bdbf] uppercase">
                  {imgCap}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section.layoutType === 'announcement-banner') {
    const annHref = safeUrl(siteConfig.announcementCtaUrl) || '#news';
    return (
      <section id={section.sectionKey} className="bg-[#f6f0ed] py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <SectionHeader
              kicker={section.kicker}
              title={section.title}
              titleEmphasis={section.titleEmphasis}
            />
            {section.leadText && (
              <p className="max-w-sm text-sm text-[#6f6869]">{section.leadText}</p>
            )}
          </div>

          <div className="border border-[#e9e0dd] bg-white p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-1 flex items-center justify-center w-14 h-14 rounded-full bg-[#880a27] text-white font-serif text-2xl font-bold">
              !
            </div>
            <div className="lg:col-span-8">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
                {siteConfig.announcementKicker}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-[#201d1e]">
                {siteConfig.announcementTitle}
              </h3>
              <p className="mt-2 text-sm text-[#6f6869] leading-relaxed">
                {siteConfig.announcementBody}
              </p>
            </div>
            <div className="lg:col-span-3 lg:text-right">
              <a
                href={annHref}
                target={annHref.startsWith('http') ? '_blank' : undefined}
                rel={annHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] transition-colors whitespace-nowrap"
              >
                <span>{siteConfig.announcementCtaLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (section.layoutType === 'contact-grid') {
    return (
      <section id={section.sectionKey} className="bg-[#f7f3f1] py-24">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <SectionHeader
              kicker={section.kicker}
              title={section.title}
              titleEmphasis={section.titleEmphasis}
            />
            {section.leadText && (
              <p className="mt-5 text-base text-[#6f6869] leading-relaxed">{section.leadText}</p>
            )}
            {section.bodyText && (
              <p className="mt-3 text-xs font-medium text-[#4d4547]">{section.bodyText}</p>
            )}

            <div className="mt-8 border border-[#e9e0dd] bg-white p-6">
              <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
                School Address
              </p>
              <p className="mt-2 font-serif text-lg font-semibold text-[#201d1e]">
                {siteConfig.postalAddress}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                {safeUrl(siteConfig.mapsUrl) && (
                  <a
                    href={safeUrl(siteConfig.mapsUrl)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#880a27] hover:underline"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>View on Google Maps ↗</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(siteConfig.postalAddress);
                    setCopiedAddr(true);
                    setTimeout(() => setCopiedAddr(false), 2000);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6f6869] hover:text-[#201d1e] cursor-pointer"
                >
                  {copiedAddr ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Address copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy address</span>
                    </>
                  )}
                </button>
              </div>

              <div className="my-5 h-px bg-[#e9e0dd]" />

              <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
                Official Facebook
              </p>
              {safeUrl(siteConfig.facebookUrl) && (
                <a
                  href={safeUrl(siteConfig.facebookUrl)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm font-semibold text-[#880a27] hover:underline"
                >
                  {siteConfig.facebookHandle} ↗
                </a>
              )}
            </div>
          </div>

          <div id="inquiry-form" className="lg:col-span-7 border border-[#e9e0dd] bg-white p-7 sm:p-9">
            <p className="text-xs font-semibold tracking-[0.16em] text-[#880a27] uppercase">
              Direct Online Inquiry
            </p>
            <h3 className="mt-2 font-serif text-2xl font-semibold text-[#201d1e]">
              Admissions & Contact Form
            </h3>
            <p className="mt-2 text-sm text-[#6f6869]">
              Send your inquiry directly to the HHCA registrar and administration team.
            </p>

            {submittedId ? (
              <div className="mt-6 p-6 bg-[#f6f0ed] border border-[#e9e0dd]">
                <p className="text-sm font-semibold text-[#880a27]">
                  Inquiry received
                </p>
                <p className="mt-2 text-sm text-[#201d1e]">
                  Thank you for connecting with {siteConfig.schoolName}. Reference ID:{' '}
                  <span className="font-mono text-xs">{submittedId}</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedId(null)}
                  className="mt-4 px-4 py-2 bg-[#880a27] text-white text-xs font-semibold cursor-pointer"
                >
                  Send another inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquirySubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Parent / Guardian Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#e9e0dd] bg-[#fffdfc]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Student Name (optional)
                    </label>
                    <input
                      type="text"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="Learner's name"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#e9e0dd] bg-[#fffdfc]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#e9e0dd] bg-[#fffdfc]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Contact Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09XX XXX XXXX"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#e9e0dd] bg-[#fffdfc]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Inquiry Type
                    </label>
                    <select
                      value={inquiryType}
                      onChange={(e) =>
                        setInquiryType(
                          e.target.value as 'Admissions' | 'General' | 'Campus Visit'
                        )
                      }
                      className="w-full px-3.5 py-2.5 text-sm border border-[#e9e0dd] bg-[#fffdfc]"
                    >
                      <option value="Admissions">Admissions & Enrollment</option>
                      <option value="Campus Visit">Schedule Campus Visit</option>
                      <option value="General">General Question</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                      Grade Level
                    </label>
                    <select
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-[#e9e0dd] bg-[#fffdfc]"
                    >
                      <option>Preschool / Kindergarten</option>
                      <option>Elementary (Grades 1–6)</option>
                      <option>Junior High School (Grades 7–10)</option>
                      <option>Senior High School (Grades 11–12)</option>
                      <option>Transferee / Undecided</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4d4547] mb-1">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your questions about enrollment, schedules, or campus tours..."
                    className="w-full px-3.5 py-2.5 text-sm border border-[#e9e0dd] bg-[#fffdfc]"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-medium text-[#880a27]" role="alert">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Sending...' : 'Submit Inquiry'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    );
  }

  // Custom Admin-Created Section Layouts
  if (section.layoutType === 'custom-cards') {
    return (
      <section id={section.sectionKey} className="py-20 max-w-6xl mx-auto px-6">
        <SectionHeader
          kicker={section.kicker}
          title={section.title}
          titleEmphasis={section.titleEmphasis}
        />
        {section.leadText && (
          <p className="mt-4 max-w-2xl text-base text-[#6f6869] leading-relaxed">
            {section.leadText}
          </p>
        )}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {section.items.map((item, idx) => (
            <div key={item.id} className="border border-[#e9e0dd] bg-white p-6">
              <span className="font-mono text-xs font-semibold text-[#880a27] tabular-nums">
                0{idx + 1}
              </span>
              <h3 className="mt-3 font-serif text-xl font-semibold text-[#201d1e]">
                {item.title}
              </h3>
              {item.subtitle && (
                <p className="mt-1 text-xs font-semibold text-[#880a27]">{item.subtitle}</p>
              )}
              <p className="mt-3 text-sm text-[#6f6869] leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (section.layoutType === 'custom-faq') {
    return (
      <section id={section.sectionKey} className="py-20 max-w-4xl mx-auto px-6">
        <SectionHeader
          kicker={section.kicker}
          title={section.title}
          titleEmphasis={section.titleEmphasis}
        />
        {section.leadText && (
          <p className="mt-4 text-base text-[#6f6869]">{section.leadText}</p>
        )}
        <div className="mt-10 border-t border-[#e9e0dd]">
          {section.items.map((faq) => {
            const isOpen = openAccordion === faq.id;
            return (
              <div key={faq.id} className="border-b border-[#e9e0dd]">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(isOpen ? '' : faq.id)}
                  className="w-full py-5 flex items-center justify-between text-left cursor-pointer"
                >
                  <span className="font-serif text-xl font-semibold text-[#201d1e]">
                    {faq.title}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#880a27] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-5 text-sm sm:text-base text-[#6f6869] leading-relaxed">
                    {faq.description}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // Default custom-text-image layout
  return (
    <section id={section.sectionKey} className="py-20 max-w-6xl mx-auto px-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className={section.imageUrl ? 'lg:col-span-6' : 'lg:col-span-12 max-w-3xl'}>
          <SectionHeader
            kicker={section.kicker}
            title={section.title}
            titleEmphasis={section.titleEmphasis}
          />
          {section.leadText && (
            <p className="mt-5 font-serif text-xl text-[#201d1e] leading-relaxed">
              {section.leadText}
            </p>
          )}
          {section.bodyText && (
            <p className="mt-4 text-base text-[#6f6869] leading-relaxed whitespace-pre-line">
              {section.bodyText}
            </p>
          )}
          {ctaUrl && section.ctaLabel && (
            <a
              href={ctaUrl}
              target={ctaUrl.startsWith('http') ? '_blank' : undefined}
              rel={ctaUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
              className="inline-flex items-center gap-2 mt-6 px-5 py-3 bg-[#880a27] text-white text-xs font-semibold hover:bg-[#65071d]"
            >
              <span>{section.ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          )}
        </div>
        {section.imageUrl && (
          <div className="lg:col-span-6 border border-[#e9e0dd] bg-white">
            <div className="aspect-[4/3] overflow-hidden">
              <ResilientImage
                src={section.imageUrl}
                alt={section.imageCaption || section.title}
              />
            </div>
            {section.imageCaption && (
              <p className="px-4 py-3 text-xs font-serif italic text-[#6f6869]">
                {section.imageCaption}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
