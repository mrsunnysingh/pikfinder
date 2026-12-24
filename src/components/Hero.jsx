import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppContext } from '../context/AppContext';
import {
  MagnifyingGlass,
  ArrowRight,
  Microphone,
  Camera,
  X,
} from '@phosphor-icons/react';
import { useToast } from './Toast';

const MEDIA_TYPES = [
  { value: 'photo', label: 'Photos' },
  { value: 'video', label: 'Videos' },
  { value: 'icon', label: 'Icons' },
];

export default function Hero() {
  const navigate = useNavigate();
  const toast = useToast();
  const { openModal } = useContext(AppContext);
  const [query, setQuery] = useState('');
  const [type, setType] = useState('photo');
  const [isListening, setIsListening] = useState(false);

  const runSearch = (q, forceType = type) => {
    const term = (q ?? query).trim();
    if (!term) {
      navigate(`/search?type=${forceType}`);
      return;
    }
    navigate(`/search?q=${encodeURIComponent(term)}&type=${forceType}`);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    runSearch();
  };

  const handleVoiceSearch = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast('Voice search is not supported in this browser.', 'info');
      return;
    }
    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
        toast('Listening… Speak your query', 'info');
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setQuery(transcript);
        setIsListening(false);
        runSearch(transcript);
      };

      recognition.onerror = () => {
        setIsListening(false);
        toast('Voice input stopped or canceled.', 'info');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch {
      setIsListening(false);
      toast('Could not start voice search.', 'info');
    }
  };

  return (
    <header className="hero apple-hero">
      <div className="hero-inner">
        <div className="hero-copy">
          <h1 className="hero-title">Find it. Make it yours.</h1>
          <p className="hero-subtitle">
            Search free stock photos, videos, and icons with clear commercial licenses—then edit backgrounds, compress images, and customize templates in your browser.
          </p>

          <form className="hero-search-form" onSubmit={handleSubmit} role="search" aria-label="Stock media search">
            <div className="hero-search-shell">
              <div className="hero-type-switch" role="group" aria-label="Media type">
                {MEDIA_TYPES.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    className={`hero-type-btn${type === m.value ? ' active' : ''}`}
                    onClick={() => setType(m.value)}
                    aria-pressed={type === m.value}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="hero-input-row">
                <MagnifyingGlass className="hero-search-icon" size={18} aria-hidden="true" />
                <label htmlFor="hero-search-input" className="sr-only">Search photos, videos, or icons</label>
                <input
                  id="hero-search-input"
                  name="q"
                  type="search"
                  className="hero-search-input"
                  placeholder="Search photos, videos, icons…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                />

                {query && (
                  <button
                    type="button"
                    className="hero-input-icon-btn"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    title="Clear"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  className={`hero-input-icon-btn${isListening ? ' listening' : ''}`}
                  onClick={handleVoiceSearch}
                  aria-label="Voice search"
                  title="Voice search"
                >
                  <Microphone weight={isListening ? 'fill' : 'regular'} size={18} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className="hero-input-icon-btn"
                  onClick={() => openModal('visual_search')}
                  aria-label="Visual image search"
                  title="Visual search"
                >
                  <Camera size={18} aria-hidden="true" />
                </button>

                <button type="submit" className="hero-submit-btn">
                  Search
                </button>
              </div>
            </div>
          </form>

          <div className="hero-secondary-row">
            <Link to="/tools" className="hero-secondary-link">
              <span>Browse Free Tools</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
