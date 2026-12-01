import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { resolvePortfolioReply, type ChatAction } from '../../utils/chatEngine';
import {
  getEnvGeminiKey,
  getGeminiModelChain,
  getStoredGeminiKey,
  resolveGeminiApiKey,
  setStoredGeminiKey,
} from '../../utils/geminiClient';
import { PERSONAL } from '../../data/portfolio-data';
import './PortfolioChatbot.css';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  quickReplies?: string[];
  actions?: ChatAction[];
  source?: 'local' | 'gemini';
  model?: string;
  confidence?: number;
  localConfidence?: number;
}

const INITIAL_QUICK_REPLIES = [
  'Tell me about his PFE & internships',
  'What tools & frameworks does he master?',
  'Show GenAI & RAG projects',
  'How can I contact or hire him?',
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  sender: 'assistant',
  text: `Welcome! I'm **Skikri Copilot**, Hassane's portfolio assistant.\n\nAsk me about his **AI & ML engineering work**, **70 projects**, **76 mastered tools**, certifications, or availability.`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  quickReplies: INITIAL_QUICK_REPLIES,
  source: 'local',
};

/** Safe inline markdown parser: **bold**, *italic*, `code`, and [label](url). */
function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|\*\*[\s\S]+?\*\*|\*[^*\n]+?\*|`[^`\n]+?`)/g;
  const parts = line.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const splitIdx = part.indexOf('](');
      const label = part.slice(1, splitIdx);
      const url = part.slice(splitIdx + 2, -1);
      const isExternal = url.startsWith('http');
      return (
        <a
          key={key}
          href={url}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="chat-md-link"
        >
          {label}
        </a>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={key} className="chat-md-code">{part.slice(1, -1)}</code>;
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

function parseTableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = parseTableCells(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function renderMarkdown(text: string): React.ReactNode {
  const lines = text.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let tableRows: string[] = [];

  const flushList = (keySuffix: number) => {
    if (listItems.length === 0) return;
    blocks.push(
      <ul key={`ul-${keySuffix}`} className="chat-md-list">
        {listItems.map((item, idx) => (
          <li key={`li-${keySuffix}-${idx}`}>{renderInline(item, `li-${keySuffix}-${idx}`)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  const flushTable = (keySuffix: number) => {
    if (tableRows.length === 0) return;
    const dataRows = tableRows.filter((r) => !isTableSeparator(r)).map(parseTableCells);
    if (dataRows.length > 0) {
      const [header, ...body] = dataRows;
      blocks.push(
        <div key={`tbl-${keySuffix}`} className="chat-md-table-wrap">
          <table className="chat-md-table">
            <thead>
              <tr>
                {header.map((cell, ci) => (
                  <th key={`th-${keySuffix}-${ci}`}>{renderInline(cell, `th-${keySuffix}-${ci}`)}</th>
                ))}
              </tr>
            </thead>
            {body.length > 0 && (
              <tbody>
                {body.map((row, ri) => (
                  <tr key={`tr-${keySuffix}-${ri}`}>
                    {row.map((cell, ci) => (
                      <td key={`td-${keySuffix}-${ri}-${ci}`}>
                        {renderInline(cell, `td-${keySuffix}-${ri}-${ci}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>,
      );
    }
    tableRows = [];
  };

  lines.forEach((rawLine, i) => {
    const line = rawLine.trimEnd();
    const trimmed = line.trimStart();

    if (trimmed.startsWith('|') && trimmed.includes('|', 1)) {
      flushList(i);
      tableRows.push(trimmed);
      return;
    }

    flushTable(i);

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(trimmed.slice(2));
      return;
    }

    flushList(i);

    if (line.startsWith('### ')) {
      blocks.push(
        <h4 key={`h-${i}`} className="chat-md-heading">
          {renderInline(line.slice(4), `h-${i}`)}
        </h4>,
      );
    } else if (line.trim() === '') {
      blocks.push(<div key={`sp-${i}`} className="chat-md-spacer" />);
    } else {
      blocks.push(
        <p key={`p-${i}`} className="chat-md-para">
          {renderInline(line, `p-${i}`)}
        </p>,
      );
    }
  });

  flushList(lines.length);
  flushTable(lines.length + 1);
  return blocks;
}

export const PortfolioChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [preferGemini, setPreferGemini] = useState(false);
  const [keyDraft, setKeyDraft] = useState(() => getStoredGeminiKey());
  const [hasGeminiReady, setHasGeminiReady] = useState(() => Boolean(resolveGeminiApiKey()));

  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const windowRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const envKeyPresent = Boolean(getEnvGeminiKey());

  useEffect(() => {
    if (isOpen && !isMinimized) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen, isMinimized]);

  // Listen for global open-chat triggers & keyboard shortcuts
  useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
      setIsMinimized(false);
      setTimeout(() => inputRef.current?.focus(), 120);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
        setIsMinimized(false);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
        setIsFullScreen(false);
      }
    };

    window.addEventListener('portfolio:open-chat', handleOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('portfolio:open-chat', handleOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Isolate wheel/touch scrolling inside chat window from Lenis
  useEffect(() => {
    if (!isOpen || isMinimized) return;

    const intercept = (e: Event) => {
      if (windowRef.current && windowRef.current.contains(e.target as Node)) {
        e.stopPropagation();
      }
    };

    window.addEventListener('wheel', intercept, { capture: true });
    window.addEventListener('touchmove', intercept, { capture: true });
    return () => {
      window.removeEventListener('wheel', intercept, { capture: true });
      window.removeEventListener('touchmove', intercept, { capture: true });
    };
  }, [isOpen, isMinimized]);

  const sendMessage = useCallback(
    async (textToSend: string) => {
      const trimmed = textToSend.trim();
      if (!trimmed || isTyping) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const historySnapshot = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.sender, text: m.text }));

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsTyping(true);

      const response = await resolvePortfolioReply(trimmed, historySnapshot, preferGemini);
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: response.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        quickReplies: response.quickReplies,
        actions: response.actions,
        source: response.source,
        model: response.model,
        confidence: response.confidence,
        localConfidence: response.localConfidence,
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    },
    [isTyping, messages, preferGemini],
  );

  const handleAction = (action: ChatAction) => {
    if (action.type === 'scroll' && action.target) {
      document.getElementById(action.target)?.scrollIntoView({ behavior: 'smooth' });
      if (isFullScreen) setIsFullScreen(false);
    } else if (action.type === 'filter-projects') {
      window.dispatchEvent(
        new CustomEvent('portfolio:filter-projects', {
          detail: { category: action.category ?? 'All' },
        }),
      );
      if (isFullScreen) setIsFullScreen(false);
    } else if (action.type === 'download-cv') {
      const link = document.createElement('a');
      link.href = `${import.meta.env.BASE_URL}Skikri_Hassane_CV.pdf`;
      link.download = 'Skikri_Hassane_CV.pdf';
      link.click();
    } else if (action.type === 'external' && action.href) {
      window.open(action.href, '_blank', 'noopener,noreferrer');
    } else if (action.type === 'open-settings') {
      setShowSettings(true);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleClear = () => {
    setMessages([{
      ...WELCOME_MESSAGE,
      id: `welcome-${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }]);
  };

  const handleSaveGeminiKey = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredGeminiKey(keyDraft);
    setHasGeminiReady(Boolean(resolveGeminiApiKey()));
    setShowSettings(false);
  };

  const handleClearGeminiKey = () => {
    setKeyDraft('');
    setStoredGeminiKey('');
    setPreferGemini(false);
    setHasGeminiReady(Boolean(resolveGeminiApiKey()));
  };

  const lastBotMsg = [...messages].reverse().find((m) => m.sender === 'assistant');
  const activeQuickReplies = lastBotMsg?.quickReplies ?? INITIAL_QUICK_REPLIES;

  return ReactDOM.createPortal(
    <div className={`copilot-root${isFullScreen ? ' is-fullscreen' : ''}`}>
      {/* Minimized Pill */}
      {isOpen && isMinimized && (
        <div
          className="copilot-minimized glass"
          role="button"
          tabIndex={0}
          onClick={() => setIsMinimized(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') setIsMinimized(false);
          }}
        >
          <span className="copilot-live-dot" aria-hidden="true" />
          <span className="chart-label">Skikri Copilot</span>
          <button
            type="button"
            className="copilot-min-close"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(false);
              setIsMinimized(false);
            }}
            aria-label="Close assistant"
          >
            ✕
          </button>
        </div>
      )}

      {/* Chat Drawer Window */}
      {isOpen && !isMinimized && (
        <section
          ref={windowRef}
          className={`copilot-window${isFullScreen ? ' is-fullscreen' : ''}`}
          data-lenis-prevent
          aria-label="Portfolio AI Assistant"
        >
          {/* Header */}
          <header className="copilot-header">
            <div className="copilot-header-id">
              <div className="copilot-avatar" aria-hidden="true">
                ✦
              </div>
              <div>
                <h3 className="copilot-title">Skikri Copilot</h3>
                <div className="copilot-status-row">
                  <span className="copilot-live-dot" aria-hidden="true" />
                  <span className="chart-label copilot-status-text">
                    {hasGeminiReady ? 'Hybrid AI · Gemini Ready' : 'Local Engine · Online'}
                  </span>
                </div>
              </div>
            </div>

            <div className="copilot-header-actions">
              <button
                type="button"
                className={`copilot-icon-btn${showSettings ? ' is-active' : ''}`}
                onClick={() => setShowSettings((s) => !s)}
                title="Gemini AI Fallback Settings"
                aria-label="Gemini AI Fallback Settings"
              >
                ⚙
              </button>
              <button
                type="button"
                className="copilot-icon-btn"
                onClick={handleClear}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                ↺
              </button>
              <button
                type="button"
                className="copilot-icon-btn"
                onClick={() => setIsFullScreen((f) => !f)}
                title={isFullScreen ? 'Exit fullscreen' : 'Fullscreen'}
                aria-label={isFullScreen ? 'Exit fullscreen' : 'Fullscreen'}
              >
                {isFullScreen ? '⤢' : '⛶'}
              </button>
              {!isFullScreen && (
                <button
                  type="button"
                  className="copilot-icon-btn"
                  onClick={() => setIsMinimized(true)}
                  title="Minimize"
                  aria-label="Minimize assistant"
                >
                  —
                </button>
              )}
              <button
                type="button"
                className="copilot-icon-btn"
                onClick={() => {
                  setIsOpen(false);
                  setIsFullScreen(false);
                }}
                title="Close (Esc)"
                aria-label="Close assistant"
              >
                ✕
              </button>
            </div>
          </header>

          {/* Optional Gemini Settings Panel */}
          {showSettings && (
            <form className="copilot-settings-panel" onSubmit={handleSaveGeminiKey}>
              <div className="copilot-settings-row">
                <span className="chart-label">Gemini AI Fallback</span>
                <span className="chart-label copilot-settings-badge">
                  {hasGeminiReady ? 'Active' : 'Local Only'}
                </span>
              </div>
              <p className="copilot-settings-note">
                {envKeyPresent
                  ? `Confidence gate (<72%) routes open-ended or multi-turn queries across: ${getGeminiModelChain().join(' → ')}.`
                  : `Paste a Gemini API key (stored locally in your browser) to auto-route low-confidence (<72%) queries across ${getGeminiModelChain().join(' → ')}.`}
              </p>
              {!envKeyPresent && (
                <div className="copilot-settings-input-row">
                  <input
                    type="password"
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    placeholder="AIza..."
                    className="copilot-settings-input"
                    aria-label="Gemini API key"
                  />
                  <button type="submit" className="copilot-settings-save chart-label">
                    Save
                  </button>
                  {keyDraft && (
                    <button
                      type="button"
                      className="copilot-settings-clear chart-label"
                      onClick={handleClearGeminiKey}
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
              {hasGeminiReady && (
                <label className="copilot-settings-toggle">
                  <input
                    type="checkbox"
                    checked={preferGemini}
                    onChange={(e) => setPreferGemini(e.target.checked)}
                  />
                  <span>Always route questions through Gemini AI</span>
                </label>
              )}
            </form>
          )}

          {/* Messages */}
          <div className="copilot-messages" data-lenis-prevent>
            {messages.map((msg) => (
              <div key={msg.id} className={`copilot-msg-row is-${msg.sender}`}>
                <div className={`copilot-bubble is-${msg.sender}`}>
                  {msg.sender === 'assistant' && msg.source === 'gemini' && (
                    <span className="chart-label copilot-source-badge">
                      ✦ {msg.model || 'Gemini AI'}
                      {typeof msg.localConfidence === 'number'
                        ? ` · Local ${Math.round(msg.localConfidence * 100)}%`
                        : ''}
                    </span>
                  )}

                  {msg.sender === 'assistant' &&
                    msg.source === 'local' &&
                    typeof msg.localConfidence === 'number' && (
                      <span
                        className={`chart-label copilot-source-badge${
                          msg.localConfidence < 0.72 ? ' is-low' : ' is-local'
                        }`}
                      >
                        {msg.localConfidence < 0.72 ? 'Low Confidence' : 'Local AI'} ·{' '}
                        {Math.round(msg.localConfidence * 100)}%
                      </span>
                    )}

                  <div className="copilot-bubble-content">
                    {msg.sender === 'assistant' ? renderMarkdown(msg.text) : <p>{msg.text}</p>}
                  </div>

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="copilot-actions-row">
                      {msg.actions.map((act) => (
                        <button
                          key={act.label}
                          type="button"
                          className="copilot-action-chip chart-label"
                          onClick={() => handleAction(act)}
                        >
                          {act.label} ↗
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="copilot-bubble-meta">
                    <span className="chart-label copilot-time">{msg.timestamp}</span>
                    {msg.sender === 'assistant' && (
                      <button
                        type="button"
                        className="copilot-copy-btn chart-label"
                        onClick={() => handleCopy(msg.id, msg.text)}
                      >
                        {copiedId === msg.id ? 'Copied' : 'Copy'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="copilot-msg-row is-assistant">
                <div className="copilot-bubble is-assistant copilot-typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Contextual Suggestions */}
          {activeQuickReplies.length > 0 && (
            <div className="copilot-suggestions" data-lenis-prevent>
              {activeQuickReplies.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  className="copilot-suggestion-chip"
                  onClick={() => sendMessage(reply)}
                >
                  {reply}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            className="copilot-input-bar"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${PERSONAL.name.split(' ')[0]}'s AI work, tools, or projects...`}
              className="copilot-input"
              aria-label="Message Skikri Copilot"
            />
            <button
              type="submit"
              className="copilot-send-btn"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
            >
              →
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      {!isFullScreen && (
        <button
          type="button"
          className={`copilot-launcher glass${isOpen ? ' is-open' : ''}`}
          onClick={() => {
            if (isMinimized) {
              setIsMinimized(false);
            } else {
              setIsOpen((prev) => !prev);
            }
          }}
          aria-label={isOpen ? 'Close Portfolio AI Copilot' : 'Open Portfolio AI Copilot (Ctrl+K)'}
          title="Ask Skikri AI (Ctrl+K)"
        >
          <span className="copilot-launcher-star" aria-hidden="true">
            {isOpen ? '✕' : '✦'}
          </span>
          <span className="copilot-launcher-label chart-label">
            {isOpen ? 'Close' : 'Ask AI'}
          </span>
          {!isOpen && <span className="copilot-live-dot" aria-hidden="true" />}
        </button>
      )}
    </div>,
    document.body,
  );
};

export default PortfolioChatbot;
