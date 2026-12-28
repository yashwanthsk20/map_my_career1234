import React, { useState } from 'react';
import api from '../../api/api.js';
import MotionReveal, { staggerDelay } from '../../motion/MotionReveal.jsx';
import AnimatedText from '../../motion/AnimatedText.jsx';
import OutlineIcon from '../../components/icons/OutlineIcon.jsx';
import ErrorBoundary from '../../components/ErrorBoundary.jsx';
import './Contact.css';

const REACH = [
  { icon: 'pin', label: 'MapMyCareer 360, 38/11, 2nd Floor, 3rd Cross, G Block, Sahakarnagar, Bengaluru, Karnataka, INDIA 560 092' },
  { icon: 'phone', href: 'tel:+919008804368', label: '+91 90088 04368' },
  { icon: 'phone', href: 'tel:+916366018352', label: '+91 63660 18352' },
  { icon: 'mail', href: 'mailto:queries.mmc360@gmail.com', label: 'queries.mmc360@gmail.com' },
  { icon: 'whatsapp', href: 'https://wa.link/czgq77', label: 'WhatsApp a counsellor', external: true },
];

const FAQS = [
  ['What services does MapMyCareer360 provide?', 'We offer one-on-one career counselling, aptitude and psychometric assessments, stream and course selection guidance, and college shortlisting support.'],
  ['Is the MapMyCareer360 subscription refundable?', 'No. The subscription fee is non-refundable once purchased, as it provides access to digital assessment tools, college prediction services and admission guidance for the applicable admission season.\n\nRefunds are generally not provided for change of mind, non-utilisation of the subscription, or dissatisfaction with predicted ranks, college options or admission outcomes.\n\nHowever, duplicate payments, failure to activate the subscription, or unresolved technical issues preventing access to the promised services will be reviewed for an appropriate resolution in accordance with applicable consumer protection requirements.'],
  ['How do I book a counselling session?', "Fill out the contact form, call us, or message us on WhatsApp. We'll get back to you to confirm a date and time."],
  ['What should I do if my payment is successful but my subscription is not activated?', 'Please contact our support team with your registered mobile number and payment transaction details.\n\nOur team will verify the transaction and help resolve the activation issue. If the payment was duplicated or the promised service cannot be provided, an appropriate resolution will be offered.'],
  ['Do you offer online consultations?', 'Yes. Sessions can be held in person at our Sahakarnagar office or over a video call.'],
  ['Does the college predictor guarantee admission to a particular college?', 'No. The KCET and COMEDK college predictors provide indicative college options based on available cutoff data, ranks, categories and other relevant factors. Actual admission depends on the official counselling process, seat availability, eligibility and applicable admission rules. We do not guarantee admission to any particular college.'],
  ['Which age groups do you work with?', 'Students from Class 9 onward, undergraduates and early professionals considering a career change.'],
  ['How soon will I hear back after submitting the form?', 'We aim to respond within one business day. For anything urgent, call or WhatsApp us.'],
];

const FIELDS = [
  ['name', 'Full Name', 'text', 'name', (v) => v.length >= 2, 'Please enter your full name.'],
  ['email', 'Email', 'email', 'email', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Please enter a valid email address.'],
  ['phone', 'Phone', 'tel', 'tel', (v) => /^\+?[\d\s()-]{8,18}$/.test(v), 'Please enter a valid phone number.'],
  ['message', 'Message', 'textarea', 'off', (v) => v.length >= 5, 'Please tell us how we can help.'],
];
const EMPTY = { name: '', email: '', phone: '', message: '' };

function Icon({ name }) {
  return (
    <ErrorBoundary fallback={<span className="mmc-icon-fallback" aria-hidden="true" />}>
      <OutlineIcon name={name} size={16} />
    </ErrorBoundary>
  );
}

function ContactForm() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('');

  const change = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: '' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    FIELDS.forEach(([key, , , , ok, msg]) => { if (!ok(form[key].trim())) next[key] = msg; });
    setErrors(next);
    if (Object.keys(next).length) return;
    setStatus('loading');
    try {
      await api.post('/contact', form);
      setForm(EMPTY);
      setStatus('sent');
    } catch {
      setStatus('error');
    }
  };

  return (
    <form className="mmc-contact-form" onSubmit={submit} noValidate>
      {FIELDS.map(([key, label, type, auto]) => {
        const props = {
          id: `contact-${key}`, name: key, value: form[key], onChange: change,
          placeholder: label, autoComplete: auto, 'aria-invalid': Boolean(errors[key]),
        };
        return (
          <div key={key} className={`mmc-form-group${errors[key] ? ' has-error' : ''}`}>
            <label htmlFor={props.id}>{label}</label>
            {type === 'textarea' ? <textarea rows="4" {...props} /> : <input type={type} {...props} />}
            {errors[key] && <p className="mmc-field-error">{errors[key]}</p>}
          </div>
        );
      })}
      {status === 'error' && <p className="mmc-error-msg" role="alert">Something went wrong. Please try again.</p>}
      {status === 'sent' && <p className="mmc-success-msg" role="status">Thanks! We'll get back to you shortly.</p>}
      <button className="mmc-contact-submit" type="submit" disabled={status === 'loading'}>
        {status === 'loading' ? 'Sending…' : 'Send Message'}
      </button>
    </form>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className="mmc-faq" aria-labelledby="mmc-faq-heading">
      <div className="mmc-faq-head"><h2 id="mmc-faq-heading">Frequently asked questions</h2></div>
      <ul className="mmc-faq-list">
        {FAQS.map(([q, a], i) => (
          <li key={q} className={`mmc-faq-item${open === i ? ' is-open' : ''}`}>
            <h3 className="mmc-faq-question">
              <button type="button" className="mmc-faq-trigger" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                <span>{q}</span>
                <span className="mmc-faq-chevron" aria-hidden="true"><Icon name="arrow" /></span>
              </button>
            </h3>
            <div className="mmc-faq-panel" hidden={open !== i}>
              <p style={{ whiteSpace: 'pre-line' }}>{a}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Contact() {
  return (
    <div className="mmc-contact-page">
      <section className="container mmc-contact-shell">
        <MotionReveal className="mmc-contact-head">
          <h1><AnimatedText>Contact Us</AnimatedText></h1>
          <p>Have a question or want to know more? We'd love to hear from you.</p>
        </MotionReveal>
        <div className="mmc-contact-split">
          <img src="/images/contactus.jpg" alt="Contact us" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          <MotionReveal className="mmc-contact-panel" delay={140}><ContactForm /></MotionReveal>
        </div>
        <ul className="mmc-contact-reach">
          {REACH.map((item, i) => (
            <MotionReveal as="li" key={item.label} delay={staggerDelay(i, 50, 80)}>
              <Icon name={item.icon} />
              {item.href ? (
                <a href={item.href} {...(item.external ? { target: '_blank', rel: 'noreferrer' } : {})}>{item.label}</a>
              ) : <span>{item.label}</span>}
            </MotionReveal>
          ))}
        </ul>
        <Faq />
      </section>
    </div>
  );
}