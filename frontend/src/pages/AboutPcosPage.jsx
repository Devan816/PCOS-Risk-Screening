import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  Activity,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Stethoscope,
  CheckCircle2,
  Sparkle,
  BookOpen,
  Sun,
  Loader2
} from 'lucide-react';
import DisclaimerBanner from '../components/DisclaimerBanner';
import { getEducationArticles } from '../services/api';
import { useLanguage } from '../i18n/LanguageContext';

const AboutPcosPage = () => {
  const { language } = useLanguage();
  const [openFaq, setOpenFaq] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loadingArticles, setLoadingArticles] = useState(true);

  useEffect(() => {
    let active = true;
    const loadArticles = async () => {
      setLoadingArticles(true);
      try {
        const res = await getEducationArticles(language);
        let list = res?.articles || [];
        if (list.length === 0 && language !== 'en') {
          const fallback = await getEducationArticles('en');
          list = fallback?.articles || [];
        }
        if (active) setArticles(list);
      } catch {
        if (active) setArticles([]);
      } finally {
        if (active) setLoadingArticles(false);
      }
    };
    loadArticles();
    return () => {
      active = false;
    };
  }, [language]);

  const toggleFaq = (idx) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  const faqs = [
    {
      q: 'Does having PCOS mean I cannot get pregnant?',
      a: 'No. While PCOS is a common cause of anovulatory subfertility because ovulation occurs irregularly or infrequently, the vast majority of women with PCOS can conceive successfully—either naturally with lifestyle balance or with standard fertility medications (such as letrozole or clomiphene) guided by a reproductive specialist.',
    },
    {
      q: 'Can a person with normal or lean BMI have PCOS?',
      a: 'Yes. Known clinically as "Lean PCOS", approximately 20–30% of women diagnosed with PCOS have a standard or low Body Mass Index. They still exhibit ovulatory irregularities and elevated androgens or polycystic ovaries. This is why SAKHI screening does not rely on BMI alone.',
    },
    {
      q: 'Is PCOS curable, or is it managed?',
      a: 'PCOS is considered a chronic endocrine condition, meaning there is no single permanent "cure." However, symptoms can be exceptionally well managed through evidence-based nutrition, regular physical activity, stress regulation, and individualized medical therapies.',
    },
    {
      q: 'What is the Rotterdam 2003 diagnostic consensus?',
      a: 'The Rotterdam criteria is the globally recognized clinical standard. It requires the presence of at least 2 out of 3 features: (1) Oligo- or anovulation (irregular or absent periods), (2) Clinical or biochemical signs of hyperandrogenism, and (3) Polycystic ovarian morphology visible on ultrasound, provided other conditions are excluded.',
    },
    {
      q: 'Why does PCOS cause skin darkening (Acanthosis Nigricans)?',
      a: 'Acanthosis nigricans presents as velvety, darkened patches of skin typically in the neck folds, armpits, or groin. It is a dermatological indicator of underlying hyperinsulinemia (insulin resistance), which prompts skin cells to rapidly reproduce and produce melanin.',
    },
    {
      q: 'How does hormonal birth control affect PCOS diagnosis?',
      a: 'Combination oral contraceptive pills supply synthetic estrogen and progestin, which regulate menstrual bleeding and suppress ovarian androgen production. If you are already taking hormonal contraceptives, standard hormonal blood tests and ultrasound assessments may be altered.',
    },
  ];

  const phenotypes = [
    {
      name: 'Phenotype A (Classic / Full)',
      criteria: 'Hyperandrogenism + Ovulatory Dysfunction + Polycystic Ovaries on Ultrasound',
      desc: 'The most complete presentation with all three Rotterdam pillars present. Frequently associated with metabolic risk factors.',
      color: 'border-[#F3CCD4] bg-[#FDF4F5] text-[#5C2231]',
    },
    {
      name: 'Phenotype B (Non-PCO)',
      criteria: 'Hyperandrogenism + Ovulatory Dysfunction (Normal Ultrasound)',
      desc: 'Significant clinical signs of androgen excess and irregular cycles, even if ovaries appear normal on pelvic scan.',
      color: 'border-[#EFE0D4] bg-[#FAF4EE] text-[#5F3C1E]',
    },
    {
      name: 'Phenotype C (Ovulatory)',
      criteria: 'Hyperandrogenism + Polycystic Ovaries (Regular Cycles)',
      desc: 'Regular monthly menstrual bleeding, but accompanied by cutaneous androgen signs (hirsutism/acne) and polycystic morphology.',
      color: 'border-[#E8D2DE] bg-[#F7EFF4] text-[#5E2E43]',
    },
    {
      name: 'Phenotype D (Non-Hyperandrogenic)',
      criteria: 'Ovulatory Dysfunction + Polycystic Ovaries (Normal Androgens)',
      desc: 'Irregular cycles and polycystic ultrasound appearance without significant hirsutism, acne, or elevated blood androgens.',
      color: 'border-[#C9E2D2] bg-[#EEF6F0] text-[#23543C]',
    },
  ];

  const cyclePhases = [
    {
      name: '1. Menstrual Phase',
      days: 'Days 1–5 (approx.)',
      body: 'Shedding of the uterine lining as estrogen and progesterone reach their lowest points. Prioritize rest, iron-rich foods, and warmth.',
      tone: 'bg-[#FDECEF] border-[#F3CCD4]',
    },
    {
      name: '2. Follicular Phase',
      days: 'Days 6–13',
      body: 'FSH stimulates ovarian follicles while rising estrogen lifts energy, focus, and mood. Ideal for strength training and fresh greens.',
      tone: 'bg-[#FAF4EE] border-[#EFE0D4]',
    },
    {
      name: '3. Ovulatory Phase',
      days: 'Mid-cycle (~Day 14)',
      body: 'An LH surge releases a mature egg. Estrogen peaks—supporting confidence, clear communication, and hydration.',
      tone: 'bg-[#EEF6F0] border-[#C9E2D2]',
    },
    {
      name: '4. Luteal Phase',
      days: 'Days 15–28',
      body: 'Progesterone rises to prepare the lining. Gentle movement, steady sleep, and complex carbs help ease PMS and sugar cravings.',
      tone: 'bg-[#F7EFF4] border-[#E8D2DE]',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[#FDECEF] border border-[#F3CCD4] text-[#9E4257] text-xs font-semibold">
          <HeartPulse className="w-3.5 h-3.5 text-[#B55469]" />
          <span>SAKHI Learning Center · Cycle & PCOS Education</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#2F1F24] tracking-tight">
          Understanding Your Cycle & PCOS
        </h1>
        <p className="text-[#6A5058] text-sm leading-relaxed">
          Evidence-based menstrual wellness education, Rotterdam clinical criteria, and practical guidance to empower your conversations with healthcare providers.
        </p>
      </div>

      {/* 1. Cycle Phases Guide */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-card space-y-6">
        <div className="border-b border-[#F7EAED] pb-4 flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-[#FDECEF] text-[#B55469]">
            <Sun className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">The 4 Phases of the Menstrual Cycle</h2>
            <p className="text-xs text-[#7E646C]">How hormones shift across a typical ovulatory cycle</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {cyclePhases.map((p) => (
            <div key={p.name} className={`p-5 rounded-2xl border ${p.tone} space-y-2`}>
              <h3 className="text-sm font-bold text-[#2F1F24]">{p.name}</h3>
              <span className="inline-block text-[11px] font-semibold text-[#9E4257]">{p.days}</span>
              <p className="text-xs text-[#5F4850] leading-relaxed">{p.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Dynamic Educational Articles from Backend */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-card space-y-6">
        <div className="border-b border-[#F7EAED] pb-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-[#FAF2EC] text-[#9A5B25]">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">Curated Wellness Library</h2>
              <p className="text-xs text-[#7E646C]">Articles published in our platform database</p>
            </div>
          </div>
        </div>

        {loadingArticles ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-[#B55469]" />
          </div>
        ) : articles.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {articles.map((art) => (
              <article
                key={art.id}
                className="p-5 rounded-2xl border border-[#F2E2E5] bg-[#FAF5F1]/60 space-y-2"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FDECEF] text-[#9E4257]">
                  {art.category}
                </span>
                <h3 className="text-base font-bold text-[#2F1F24]">{art.title}</h3>
                <p className="text-xs font-medium text-[#7E646C]">{art.summary}</p>
                <p className="text-xs text-[#5F4850] leading-relaxed whitespace-pre-line pt-1">
                  {art.content}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-xs text-[#8E737B]">Explore the Rotterdam clinical fundamentals below.</p>
        )}
      </div>

      {/* 3. What is PCOS Section */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-card space-y-6">
        <div className="border-b border-[#F7EAED] pb-4">
          <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">What is Polycystic Ovary Syndrome?</h2>
          <p className="text-xs text-[#7E646C] mt-0.5">A complex neuro-endocrine and metabolic condition</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-sm text-[#5F4850] leading-relaxed">
          <div className="space-y-4">
            <p>
              Polycystic Ovary Syndrome (PCOS) is one of the most common endocrine disorders affecting women of reproductive age worldwide, with an estimated prevalence of <strong className="text-[#8E394E]">8% to 13%</strong> according to the World Health Organization.
            </p>
            <p>
              Despite its name, PCOS is a systemic hormonal and metabolic condition involving luteinizing hormone (LH), follicle-stimulating hormone (FSH), androgens, and insulin signaling.
            </p>
            <p>
              In PCOS, altered hormonal signals can delay follicle maturation and ovulation, leading to irregular cycles and multiple small immature follicles visible on pelvic ultrasound.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-[#FDECEF] via-[#FFF9F6] to-[#FAF2EC] border border-[#F3CCD4] space-y-3">
            <h4 className="text-sm font-bold text-[#4A202B] flex items-center space-x-2">
              <Sparkle className="w-4 h-4 text-[#B55469]" />
              <span>Core Physiological Hallmarks</span>
            </h4>
            <ul className="space-y-2.5 text-xs text-[#5F4850]">
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#B55469] flex-shrink-0 mt-0.5" />
                <span><strong>Elevated Androgens:</strong> Higher testosterone or DHEA-S triggering facial hair, jawline acne, or scalp thinning.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#B55469] flex-shrink-0 mt-0.5" />
                <span><strong>Ovulatory Irregularity:</strong> Infrequent or missed menstrual bleeding across months.</span>
              </li>
              <li className="flex items-start space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#B55469] flex-shrink-0 mt-0.5" />
                <span><strong>Insulin Resistance:</strong> Reduced insulin sensitivity linked to fatigue, cravings, and darkened skin folds.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 4. The 4 Clinical Phenotypes */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-card space-y-6">
        <div className="border-b border-[#F7EAED] pb-4">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FDECEF] text-[#9E4257] text-xs font-semibold mb-2">
            <Activity className="w-3.5 h-3.5" />
            <span>Rotterdam Phenotypic Spectrum</span>
          </div>
          <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">Why Do Symptoms Vary So Widely?</h2>
          <p className="text-xs text-[#7E646C] mt-1">
            Clinical consensus recognizes four distinct PCOS phenotypes:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {phenotypes.map((pt, idx) => (
            <div key={idx} className={`p-5 rounded-2xl border ${pt.color} space-y-2`}>
              <h4 className="text-sm font-bold text-[#2F1F24]">{pt.name}</h4>
              <p className="text-[11px] font-semibold text-[#9E4257]">{pt.criteria}</p>
              <p className="text-xs text-[#5F4850] leading-relaxed">{pt.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 5. When to Consult a Healthcare Professional */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-card space-y-6">
        <div className="border-b border-[#F7EAED] pb-4 flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-[#FDECEF] text-[#B55469]">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">When to Consult a Gynecologist</h2>
            <p className="text-xs text-[#7E646C]">Signs worth discussing during a clinical appointment</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="p-5 rounded-2xl bg-[#FDF4F5] border border-[#F3CCD4] space-y-2">
            <h4 className="text-sm font-bold text-[#7D3244]">Menstrual Irregularities</h4>
            <p className="text-xs text-[#5F4850] leading-relaxed">
              Cycles longer than 35 days, fewer than 8 periods per year, or missed menstruation for 3+ months.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#FAF4EE] border border-[#EFE0D4] space-y-2">
            <h4 className="text-sm font-bold text-[#7D4B22]">Cutaneous Androgen Signs</h4>
            <p className="text-xs text-[#5F4850] leading-relaxed">
              Worsening coarse facial/body hair, persistent jawline acne, or progressive crown hair thinning.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#EEF6F0] border border-[#C9E2D2] space-y-2">
            <h4 className="text-sm font-bold text-[#23543C]">Metabolic Signals</h4>
            <p className="text-xs text-[#5F4850] leading-relaxed">
              Velvety darkened skin folds, rapid unexplained weight shifts, or persistent fatigue.
            </p>
          </div>
        </div>
      </div>

      {/* 6. FAQs */}
      <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#F2E2E5] shadow-card space-y-6">
        <div className="border-b border-[#F7EAED] pb-4">
          <h2 className="text-2xl font-serif font-bold text-[#2F1F24]">Frequently Asked Questions</h2>
          <p className="text-xs text-[#7E646C] mt-0.5">Common questions answered with clinical clarity</p>
        </div>

        <div className="divide-y divide-[#F7EAED]">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="py-4">
                <button
                  type="button"
                  onClick={() => toggleFaq(idx)}
                  className="w-full flex items-center justify-between text-left text-sm font-bold text-[#2F1F24] hover:text-[#B55469] transition-colors"
                >
                  <span className="pr-4">{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#B55469] flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#A68E95] flex-shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2.5 text-xs text-[#5F4850] leading-relaxed pl-1">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <DisclaimerBanner />

      <div className="text-center space-y-3 pt-4">
        <h3 className="text-lg font-serif font-bold text-[#2F1F24]">Ready to Screen Your Symptoms?</h3>
        <Link
          to="/screening"
          className="inline-flex items-center space-x-2 px-8 py-3.5 rounded-2xl font-bold text-white bg-gradient-to-r from-[#C96B7E] to-[#B55469] hover:from-[#B55469] hover:to-[#9E4257] shadow-soft transition-all"
        >
          <Sparkles className="w-4 h-4" />
          <span>Start PCOS Risk Screening</span>
        </Link>
      </div>
    </div>
  );
};

export default AboutPcosPage;
