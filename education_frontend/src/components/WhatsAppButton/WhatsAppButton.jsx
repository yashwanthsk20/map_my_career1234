import React from 'react';
import OutlineIcon from '../icons/OutlineIcon.jsx';
import './WhatsAppButton.css';

const WHATSAPP_NUMBER = '919008804368'; // country code + number, no + or spaces
const WHATSAPP_MESSAGE = 'Hi MapMyCareer360, I would like to know more about your career guidance services.';
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

export default function WhatsAppButton() {
  return (
    <a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="mmc-whatsapp-float"
      aria-label="Chat with us on WhatsApp"
    >
      <OutlineIcon name="whatsapp" size={28} />
      <span className="mmc-whatsapp-tooltip">Chat with a counsellor</span>
    </a>
  );
}