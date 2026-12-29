import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/api.js';
import { useAuth } from '../../context/useAuth.js';
import BackToTools from '../../components/BackToTools/BackToTools.jsx';
import CareerReportCard from '../../components/CareerReportCard/CareerReportCard.jsx';
import EducationPathSection from '../../components/EducationPathSection/EducationPathSection.jsx';
import './CareerAssessment.css';
import { loadRazorpayScript, openRazorpay } from '../../utils/razorpay.js';

const SECTION_META = {
  interest: { label: 'Interests', color: 'blue' },
  aptitude: { label: 'Aptitude', color: 'orange' },
  personality: { label: 'Personality', color: 'purple' },
  adaptive: { label: 'Career Orientation', color: 'teal' },
};
const SECTION_ORDER = ['interest', 'aptitude', 'personality', 'adaptive'];
const ALLOW_DEV_SKIP_PAYMENT = import.meta.env.VITE_ALLOW_DEV_SKIP_PAYMENT === 'true';
const ADVANCE_DELAY = 350;

function addGst(base) {
  const basePaise = Math.round(Number(base) * 100);
  const gstPaise = Math.round(basePaise * 0.18);
  return { gst: gstPaise / 100, total: (basePaise + gstPaise) / 100 };
}

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Shuffles the answer options but remembers each one's original position (i)
function shuffleSections(data) {
  return Object.fromEntries(SECTION_ORDER.map((cat) => [
    cat,
    (data[cat] || []).map((q) => ({ ...q, options: shuffle(q.options.map((o, i) => ({ ...o, i }))) })),
  ]));
}

function toEmbedUrl(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : '';
}

const FALLBACK_LEVELS = [
  { key: '10th', label: '10th Standard (SSLC)', subtitle: 'Find the best stream or diploma after 10th' },
  { key: '11th', label: '11th Standard (1st PU)', subtitle: 'Plan your entrance prep and subject focus' },
  { key: '12th', label: '12th / PU / +2', subtitle: 'Find the best degree or course after 12th' },
  { key: 'degree', label: 'Degree / Graduation', subtitle: 'Find the best masters, exam or job route' },
];

const STREAMS = [
  { key: 'science-pcm', label: 'Science (PCM)', subtitle: 'Physics, Chemistry and Maths' },
  { key: 'science-pcb', label: 'Science (PCB)', subtitle: 'Physics, Chemistry and Biology' },
  { key: 'science-pcmb', label: 'Science (PCMB)', subtitle: 'Physics, Chemistry, Maths and Biology' },
  { key: 'commerce', label: 'Commerce', subtitle: 'PU commerce' },
  { key: 'arts', label: 'Arts / Humanities', subtitle: 'PU arts' },
  { key: 'diploma', label: 'Diploma', subtitle: 'Polytechnic / technical diploma' },
  { key: 'iti', label: 'ITI', subtitle: 'Industrial training trades' },
  { key: 'other', label: 'Other / Vocational', subtitle: 'Vocational PUC or any other course' },
];

const DEGREE_STREAMS = [
  { key: 'deg-engineering', label: 'Engineering', subtitle: 'B.E. / B.Tech' },
  { key: 'deg-computer', label: 'Computer Applications', subtitle: 'BCA / B.Sc. Computer Science' },
  { key: 'deg-science', label: 'Science', subtitle: 'B.Sc. (other subjects)' },
  { key: 'deg-medical', label: 'Medical & Health', subtitle: 'MBBS, BDS, Nursing, Pharmacy, Allied Health' },
  { key: 'deg-commerce', label: 'Commerce & Management', subtitle: 'B.Com, BBA, BBM' },
  { key: 'deg-arts', label: 'Arts & Humanities', subtitle: 'BA, BSW, Journalism' },
  { key: 'deg-law', label: 'Law', subtitle: 'LLB, BA LLB, BBA LLB' },
  { key: 'deg-design', label: 'Design & Architecture', subtitle: 'B.Des, BFA, B.Arch' },
  { key: 'deg-other', label: 'Other Degree', subtitle: 'Any other graduation course' },
];

const ENG = 'Engineering & Technology';
const ART = 'Arts & Humanities';
const DES = 'Design & Creative Media';
const COM = 'Commerce & Business';
const SCI = 'Science & Research';
const MED = 'Medicine & Healthcare';
const fq = (id, question, options) => [{ id, question, options: options.map(([label, weights]) => ({ label, weights })) }];
const FALLBACK_SECTIONS = {
  interest: fq('f1', 'Which activity excites you the most?', [
    ['Solving math puzzles', { [ENG]: 3 }], ['Debating current affairs', { [ART]: 3 }],
    ['Sketching and designing', { [DES]: 3 }], ['Running a small business idea', { [COM]: 3 }]]),
  aptitude: fq('f2', 'Which comes naturally to you?', [
    ['Spotting patterns in numbers', { [ENG]: 2, [SCI]: 2 }], ['Explaining ideas clearly', { [ART]: 3 }],
    ['Visualising how something should look', { [DES]: 3 }], ['Estimating costs and value', { [COM]: 3 }]]),
  personality: fq('f3', 'In a group, you usually:', [
    ['Analyze the data', { [SCI]: 3 }], ['Lead the discussion', { [COM]: 2 }],
    ['Design the presentation', { [DES]: 3 }], ['Care for how everyone feels', { [MED]: 3 }]]),
  adaptive: fq('f4', 'Which career sounds most appealing right now?', [
    ['Engineer / Scientist', { [ENG]: 3 }], ['Doctor / Healthcare professional', { [MED]: 3 }],
    ['Entrepreneur / Manager', { [COM]: 3 }], ['Designer / Creator', { [DES]: 3 }]]),
};

export default function CareerAssessment() {
  const { student } = useAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState('intro');
  const [sections, setSections] = useState(null);
  const [careerValueOptions, setCareerValueOptions] = useState([]);
  const [educationLevels, setEducationLevels] = useState([]);
  const [educationLevel, setEducationLevel] = useState('');
  const [stream, setStream] = useState('');
  const [access, setAccess] = useState({ freeAccess: false, assessmentFee: 199 });
  const [taken, setTaken] = useState(false); // has this student taken it before?
  const [intro, setIntro] = useState({ videoUrl: '', videoTitle: '' });
  const [paymentId, setPaymentId] = useState(null);
  const [isFree, setIsFree] = useState(false);
  const [selectedValues, setSelectedValues] = useState([]);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState({});
  const [direction, setDirection] = useState('forward');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const answersRef = useRef({});
  const lockRef = useRef(false);
  const timerRef = useRef(null);
  const finalAnswersRef = useRef(null);

  useEffect(() => {
    api.get('/tool-prices')
      .then((res) => {
        const fee = res.data.prices?.assessment;
        if (fee) setAccess((a) => ({ ...a, assessmentFee: fee }));
      })
      .catch(() => {});
    api.get('/assessment/settings').then((res) => setIntro(res.data)).catch(() => {});
    api.get('/career-values').then((res) => setCareerValueOptions(res.data.values || [])).catch(() => {});
    api.get('/education-levels')
      .then((res) => setEducationLevels(res.data.levels?.length ? res.data.levels : FALLBACK_LEVELS))
      .catch(() => setEducationLevels(FALLBACK_LEVELS));
  }, []);

  useEffect(() => {
    if (!student) return;
    api.get('/assessment/access').then((res) => setAccess(res.data)).catch(() => {});
    api.get('/students/dashboard')
      .then((res) => setTaken(res.data.assessmentHistory?.length > 0))
      .catch(() => {});
  }, [student]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const flatQuestions = useMemo(() => {
    if (!sections) return [];
    return SECTION_ORDER.flatMap((cat) => (sections[cat] || []).map((q) => ({ ...q, category: cat })));
  }, [sections]);

  const selectedLevelLabel = educationLevels.find((l) => l.key === educationLevel)?.label || '';
  const embedUrl = toEmbedUrl(intro.videoUrl);
  const isDegree = educationLevel === 'degree';
  const needsStream = Boolean(educationLevel) && educationLevel !== '10th';
  const streamMissing = needsStream && !stream;
  const bill = addGst(access.assessmentFee);
  const retake = taken && !access.freeAccess;
  const notReady = loading || !educationLevel || streamMissing;

  const pickLevel = (key) => {
    setEducationLevel(key);
    setStream('');
  };

  const loadQuestionsAndGo = async () => {
    setLoading(true); setError('');
    try {
      const qRes = await api.get('/assessment/questions');
      const hasAny = SECTION_ORDER.some((cat) => qRes.data[cat]?.length);
      setSections(shuffleSections(hasAny ? qRes.data : FALLBACK_SECTIONS));
      answersRef.current = {};
      setAnswers({});
      setCurrent(0);
      setDirection('forward');
      lockRef.current = false;
      setPhase('quiz');
    } catch {
      setError('Could not load the assessment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const canStart = () => {
    if (!student) { navigate('/login'); return false; }
    if (!educationLevel) { setError('Please select your current class / education level first.'); return false; }
    if (streamMissing) { setError('Please select your current stream first.'); return false; }
    return true;
  };

  const startAssessment = async () => {
    if (!canStart()) return;
    setLoading(true); setError('');
    try {
      if (access.freeAccess) {
        setIsFree(true); setPaymentId(null);
        await loadQuestionsAndGo();
        return;
      }
      const pay = await api.post('/assessment/pay');
      const { payment, razorpayOrderId, razorpayKeyId, amount, currency } = pay.data;
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load payment gateway. Check your connection and try again.');
        setLoading(false);
        return;
      }
      const fail = () => { setError('Payment verification failed. Please try again.'); setLoading(false); };
      openRazorpay({
        key: razorpayKeyId, amount, currency,
        name: 'MapMyCareer360',
        description: `Career Assessment: ₹${payment.baseAmount} + 18% GST ₹${payment.gstAmount}`,
        order_id: razorpayOrderId,
        handler: async (response) => {
          try {
            const verify = await api.post('/payments/verify', {
              paymentId: payment._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            if (!verify.data.success) return fail();
            setPaymentId(payment._id); setIsFree(false);
            await loadQuestionsAndGo();
          } catch {
            fail();
          }
        },
        modal: { ondismiss: () => setLoading(false) },
        prefill: { name: student?.fullName, email: student?.email, contact: student?.phone },
        theme: { color: '#f57c00' },
      }, setError);
    } catch {
      setError('Could not start assessment. Please try again.');
      setLoading(false);
    }
  };

  const skipPaymentDev = async () => {
    if (!canStart()) return;
    setIsFree(true); setPaymentId(null);
    await loadQuestionsAndGo();
  };

  const toggleValue = (key) => {
    setSelectedValues((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      return prev.length >= 3 ? prev : [...prev, key];
    });
  };

  const submit = useCallback(async (finalAnswers) => {
    finalAnswersRef.current = finalAnswers;
    setLoading(true); setError('');
    try {
      const res = await api.post('/assessment/submit', {
        studentInfo: { fullName: student?.fullName || '' },
        academicProfile: { currentStream: needsStream ? stream : '' },
        educationLevel,
        careerValues: selectedValues,
        answers: Object.entries(finalAnswers).map(([questionId, shown]) => ({
          questionId,
          selectedOptionIndex: flatQuestions.find((q) => q.id === questionId)?.options[shown]?.i ?? shown,
        })),
        paymentId, isFreeViaSubscription: isFree,
      });
      setResult(res.data.result);
      setTaken(true);
      setPhase('result');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit assessment.');
      lockRef.current = false;
    } finally {
      setLoading(false);
    }
  }, [student, selectedValues, paymentId, isFree, educationLevel, needsStream, stream, flatQuestions]);

  const goTo = useCallback((index, dir) => {
    setDirection(dir);
    setCurrent(index);
    lockRef.current = false;
  }, []);

  const selectOption = useCallback((idx) => {
    if (lockRef.current) return;
    const q = flatQuestions[current];
    if (!q) return;
    lockRef.current = true;
    const next = { ...answersRef.current, [q.id]: idx };
    answersRef.current = next;
    setAnswers(next);
    setError('');
    document.activeElement?.blur?.();
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      if (current < flatQuestions.length - 1) goTo(current + 1, 'forward');
      else submit(next);
    }, ADVANCE_DELAY);
  }, [current, flatQuestions, goTo, submit]);

  const prevQuestion = useCallback(() => {
    if (current === 0 || loading) return;
    clearTimeout(timerRef.current);
    goTo(current - 1, 'back');
  }, [current, loading, goTo]);

  const nextQuestion = useCallback(() => {
    if (loading) return;
    const q = flatQuestions[current];
    if (!q || answersRef.current[q.id] === undefined) return;
    clearTimeout(timerRef.current);
    if (current < flatQuestions.length - 1) goTo(current + 1, 'forward');
    else submit(answersRef.current);
  }, [current, flatQuestions, goTo, loading, submit]);

  useEffect(() => {
    if (phase !== 'quiz') return undefined;
    const onKey = (e) => {
      const q = flatQuestions[current];
      if (!q) return;
      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        if (idx < q.options.length) selectOption(idx);
      } else if (e.key === 'ArrowLeft') prevQuestion();
      else if (e.key === 'ArrowRight') nextQuestion();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, flatQuestions, current, selectOption, prevQuestion, nextQuestion]);

  const currentQuestion = flatQuestions[current];
  const currentMeta = currentQuestion ? SECTION_META[currentQuestion.category] : null;
  const answeredCount = Object.keys(answers).length;
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] : undefined;

  const sectionProgress = useMemo(() => {
    const out = {};
    SECTION_ORDER.forEach((cat) => {
      const qs = flatQuestions.filter((q) => q.category === cat);
      out[cat] = { total: qs.length, done: qs.filter((q) => answers[q.id] !== undefined).length };
    });
    return out;
  }, [flatQuestions, answers]);

  const choiceGrid = (title, list, selected, pick) => (
    <div className="mmc-ca-level">
      <span className="mmc-ca-level-label">{title}</span>
      <div className="mmc-ca-level-grid">
        {list.map((l) => (
          <button key={l.key} type="button" className={`mmc-ca-level-card ${selected === l.key ? 'selected' : ''}`} onClick={() => { pick(l.key); setError(''); }}>
            <strong>{l.label}</strong>
            {l.subtitle && <span>{l.subtitle}</span>}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="mmc-assessment-page mmc-assessment-page--lean">
      <div className="mmc-ca-title-row container">
        <BackToTools />
        <span className="mono mmc-ca-eyebrow">MMC Navigator · Career Assessment</span>
        <h1>Discover the route <span className="mmc-ca-grad">only you</span> can take.</h1>
        {phase === 'intro' && (
          <p className="mmc-ca-title-sub">
            Four quick interactive sections - Interests, Aptitude, Personality and Career Orientation -
            answered one tap at a time. Your personalized report, with the best path for your class, is ready right after.
          </p>
        )}
      </div>

      <section className="mmc-ca-section mmc-ca-action mmc-ca-action--top">
        <div className="container mmc-ca-action-inner">
          {phase === 'intro' && (
            <div className="mmc-ca-start-card">
              <span className="mono">Take the first step</span>
              <h2>Before You Begin</h2>
              {embedUrl && (
                <div style={{ position: 'relative', paddingTop: '56.25%', margin: '12px 0 18px', borderRadius: 12, overflow: 'hidden' }}>
                  <iframe
                    src={embedUrl}
                    title={intro.videoTitle || 'Career assessment guide'}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
              <ul className="mmc-ca-dash-list">
                <li>Takes about 5 minutes - tap an answer and it moves straight to the next question.</li>
                <li>{access.freeAccess ? 'You have free access via your active subscription.' : `One-time fee of ₹${access.assessmentFee} + 18% GST applies (free for subscribers).`}</li>
                <li>Your report is saved to your dashboard and downloadable as a PDF.</li>
              </ul>

              {choiceGrid('First, select your current class / education level', educationLevels, educationLevel, pickLevel)}
              {needsStream && choiceGrid(
                isDegree ? 'What is your degree in?' : 'Which PU stream have you chosen?',
                isDegree ? DEGREE_STREAMS : STREAMS,
                stream,
                setStream,
              )}

              {careerValueOptions.length > 0 && (
                <div className="mmc-ca-quick-values">
                  <span className="mmc-ca-quick-values-label">Optional: what matters most to you? (pick up to 3)</span>
                  <div className="mmc-ca-values-grid">
                    {careerValueOptions.map((v) => (
                      <button
                        key={v.key} type="button"
                        className={`mmc-ca-value-chip ${selectedValues.includes(v.key) ? 'selected' : ''}`}
                        onClick={() => toggleValue(v.key)}
                        disabled={!selectedValues.includes(v.key) && selectedValues.length >= 3}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && <p className="mmc-ca-error">{error}</p>}
              {retake && (
                <p style={{ textAlign: 'center' }}>
                  <strong style={{ display: 'block' }}>You have already taken the assessment.</strong>
                  Take a subscription, or pay to take the assessment once more.
                </p>
              )}
              {!access.freeAccess && (
                <p style={{ textAlign: 'center' }}>
                  ₹{access.assessmentFee} + 18% GST (₹{bill.gst.toFixed(2)})
                  <strong style={{ display: 'block' }}>Total payable: ₹{bill.total.toFixed(2)}</strong>
                </p>
              )}

              <div className="mmc-ca-start-actions">
                {retake && <Link className="btn-outline" to="/subscription">Take a subscription</Link>}
                <button className="btn-primary" onClick={startAssessment} disabled={notReady}>
                  {loading ? 'Preparing...' : access.freeAccess ? 'Start Free Assessment' : `Pay ₹${bill.total.toFixed(2)} & ${retake ? 'Retake' : 'Start'}`} →
                </button>
                {ALLOW_DEV_SKIP_PAYMENT && !access.freeAccess && (
                  <button className="btn-outline mmc-ca-dev-skip" onClick={skipPaymentDev} disabled={notReady} type="button">
                    ⚡ Skip Payment (Dev/Demo)
                  </button>
                )}
              </div>
              {!student && <p className="mmc-ca-note">You'll need to <Link to="/login">login</Link> or <Link to="/register">sign up</Link> first.</p>}
            </div>
          )}

          {phase === 'quiz' && currentQuestion && (
            <div className="mmc-ca-quiz-card">
              <div className="mmc-ca-quiz-section-row">
                {SECTION_ORDER.filter((cat) => sectionProgress[cat]?.total > 0).map((cat) => {
                  const done = sectionProgress[cat].done === sectionProgress[cat].total;
                  return (
                    <span key={cat} className={`mmc-ca-section-pill accent-${SECTION_META[cat].color}${cat === currentQuestion.category ? ' is-active' : ''}${done ? ' is-done' : ''}`}>
                      {done ? '✓ ' : ''}{SECTION_META[cat].label}
                      <small> {sectionProgress[cat].done}/{sectionProgress[cat].total}</small>
                    </span>
                  );
                })}
              </div>
              <div className="mmc-ca-quiz-progress">
                <div className={`mmc-ca-quiz-progress-bar accent-${currentMeta.color}`} style={{ width: `${(answeredCount / flatQuestions.length) * 100}%` }} />
              </div>
              <p className="mono mmc-ca-quiz-counter">
                Question {current + 1} of {flatQuestions.length} · {currentMeta.label}
                {selectedLevelLabel ? ` · ${selectedLevelLabel}` : ''}
              </p>
              <div key={currentQuestion.id} className={`mmc-ca-quiz-slide slide-${direction}`}>
                <h3 className="mmc-ca-quiz-question-anim">{currentQuestion.question}</h3>
                <div className="mmc-ca-quiz-options" role="radiogroup" aria-label={currentQuestion.question}>
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = currentAnswer === idx;
                    return (
                      <button
                        key={`${currentQuestion.id}-${idx}`}
                        className={`mmc-ca-quiz-option ${isSelected ? 'selected' : ''}`}
                        onClick={() => selectOption(idx)}
                        type="button" role="radio" aria-checked={isSelected} disabled={loading}
                      >
                        <span className="mmc-ca-quiz-option-key">{idx + 1}</span>
                        <span className="mmc-ca-quiz-option-label">{opt.label}</span>
                        {isSelected && <span className="mmc-ca-quiz-option-tick" aria-hidden="true">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
              {loading && <p className="mmc-ca-quiz-loading">Generating your report...</p>}
              {error && (
                <div className="mmc-ca-error">
                  <p>{error}</p>
                  {current === flatQuestions.length - 1 && finalAnswersRef.current && (
                    <button className="btn-outline" type="button" onClick={() => submit(finalAnswersRef.current)}>Try again</button>
                  )}
                </div>
              )}
              <div className="mmc-ca-quiz-nav">
                <button className="btn-outline" onClick={prevQuestion} disabled={current === 0 || loading} type="button">← Previous</button>
                {currentAnswer !== undefined && !loading && (
                  <button className="btn-outline" onClick={nextQuestion} type="button">
                    {current === flatQuestions.length - 1 ? 'Finish →' : 'Next →'}
                  </button>
                )}
              </div>
              <p className="mmc-ca-quiz-hint">Tip: press 1–{currentQuestion.options.length} to answer, ← → to move.</p>
            </div>
          )}

          {phase === 'result' && result && (
            <>
              <CareerReportCard report={result} studentName={student?.fullName} />
              <EducationPathSection report={result} />
            </>
          )}
        </div>
      </section>
    </div>
  );
}