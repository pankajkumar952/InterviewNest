import { Fragment, useEffect, useRef, useState } from 'react';
import { Clock3, Plus, Send, Sparkles, Trash2, X } from 'lucide-react';
import { chatWithAssistant } from '../api/api';
import './AssistantChat.css';

const STORAGE_KEY = 'hiremind-assistant-chats';
const MAX_CHATS = 50;
const MAX_MESSAGES = 100;
const EMPTY_MESSAGES = [];
const SUGGESTIONS = [
  'What can I do with InterviewNest?',
  'Help me prepare for an interview',
  'What are the latest tech news?',
  'Show India and world news',
  'What is the weather in New Delhi?',
];

const createChatId = () => (
  globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
);

const renderMessageContent = (content) => content.split(/(https?:\/\/[^\s]+)/g).map((part, index) => {
  if (!/^https?:\/\//i.test(part)) return part;
  const trailingPunctuation = part.match(/[),.!?]+$/)?.[0] || '';
  const href = trailingPunctuation ? part.slice(0, -trailingPunctuation.length) : part;
  return (
    <Fragment key={`${index}-${href}`}>
      <a href={href} target="_blank" rel="noopener noreferrer">{href}</a>
      {trailingPunctuation}
    </Fragment>
  );
});

const loadChats = () => {
  try {
    const savedChats = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(savedChats)) return [];
    return savedChats.filter((chat) =>
      chat &&
      typeof chat.id === 'string' &&
      typeof chat.title === 'string' &&
      Array.isArray(chat.messages)
    ).slice(0, MAX_CHATS).map((chat) => ({
      ...chat,
      messages: chat.messages
        .filter((message) =>
          message &&
          ['user', 'assistant'].includes(message.role) &&
          typeof message.content === 'string'
        )
        .slice(-MAX_MESSAGES),
    }));
  } catch (error) {
    console.error('Could not load assistant chat history:', error);
    return [];
  }
};

function AssistantChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [chats, setChats] = useState(loadChats);
  const [activeChatId, setActiveChatId] = useState(null);
  const [loadingChatIds, setLoadingChatIds] = useState(() => new Set());
  const [chatErrors, setChatErrors] = useState({});
  const [draft, setDraft] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [launcherPlacement, setLauncherPlacement] = useState('right');
  const endOfMessagesRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const activeChat = chats.find((chat) => chat.id === activeChatId);
  const messages = activeChat?.messages || EMPTY_MESSAGES;
  const isLoading = loadingChatIds.has(activeChatId);
  const error = chatErrors[activeChatId] || '';

  useEffect(() => {
    const intersects = (first, second) => (
      first.left < second.right &&
      first.right > second.left &&
      first.top < second.bottom &&
      first.bottom > second.top
    );
    const updateLauncherPosition = () => {
      const launcher = launcherRef.current;
      const targets = document.querySelectorAll(
        '.hero-text, .preview-card, .preview-floating-tag, .landing-footer .footer-section a'
      );
      if (!launcher || !targets.length) {
        setLauncherPlacement('right');
        return;
      }
      const launcherRect = launcher.getBoundingClientRect();
      const overlapsTarget = (rect) => Array.from(targets).some((element) => (
        intersects(rect, element.getBoundingClientRect())
      ));

      if (!overlapsTarget(launcherRect)) {
        setLauncherPlacement('right');
        return;
      }

      const edgeInset = window.innerWidth <= 540 ? 14 : 24;
      const leftRect = {
        left: edgeInset,
        right: edgeInset + launcherRect.width,
        top: launcherRect.top,
        bottom: launcherRect.bottom,
      };
      setLauncherPlacement(overlapsTarget(leftRect) ? 'hidden' : 'left');
    };

    updateLauncherPosition();
    window.addEventListener('resize', updateLauncherPosition);
    window.addEventListener('scroll', updateLauncherPosition, { passive: true });
    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(updateLauncherPosition);
    const landingPage = document.querySelector('.landing-page');
    if (landingPage) observer?.observe(landingPage);

    return () => {
      window.removeEventListener('resize', updateLauncherPosition);
      window.removeEventListener('scroll', updateLauncherPosition);
      observer?.disconnect();
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
    } catch (storageError) {
      console.error('Could not save assistant chat history:', storageError);
    }
  }, [chats]);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChatId, messages, isLoading, error]);

  useEffect(() => {
    if (isOpen && !showHistory) inputRef.current?.focus();
  }, [isOpen, showHistory, activeChatId]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        requestAnimationFrame(() => {
          if (launcherPlacement !== 'hidden') launcherRef.current?.focus();
          else document.querySelector('.nav-logo')?.focus();
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, launcherPlacement]);

  const closeAssistant = () => {
    setIsOpen(false);
    requestAnimationFrame(() => {
      if (launcherPlacement !== 'hidden') launcherRef.current?.focus();
      else document.querySelector('.nav-logo')?.focus();
    });
  };

  const createNewChat = () => {
    const id = createChatId();
    setChats((current) => [
      { id, title: 'New chat', updatedAt: Date.now(), messages: [] },
      ...current,
    ].slice(0, MAX_CHATS));
    setActiveChatId(id);
    setChatErrors((current) => ({ ...current, [id]: '' }));
    setDraft('');
    setShowHistory(false);
  };

  const sendMessage = async (value = draft) => {
    const content = value.trim();
    if (!content) return;

    const chatId = activeChatId || createChatId();
    const currentChat = chats.find((chat) => chat.id === chatId);
    const previousMessages = currentChat?.messages || [];
    const nextMessages = [...previousMessages, { role: 'user', content }].slice(-MAX_MESSAGES);

    if (!currentChat) {
      setChats((current) => [
        {
          id: chatId,
          title: content.slice(0, 40),
          updatedAt: Date.now(),
          messages: nextMessages,
        },
        ...current,
      ].slice(0, MAX_CHATS));
    } else {
      setChats((current) => current.map((chat) => (
        chat.id === chatId
          ? {
              ...chat,
              title: chat.messages.length ? chat.title : content.slice(0, 40),
              updatedAt: Date.now(),
              messages: nextMessages,
            }
          : chat
      )));
    }

    setActiveChatId(chatId);
    setDraft('');
    setChatErrors((current) => ({ ...current, [chatId]: '' }));
    setLoadingChatIds((current) => new Set(current).add(chatId));

    try {
      const response = await chatWithAssistant(nextMessages.slice(-11));
      setChats((current) => current.map((chat) => (
        chat.id === chatId
          ? {
              ...chat,
              updatedAt: Date.now(),
              messages: [...chat.messages, { role: 'assistant', content: response.data.response }]
                .slice(-MAX_MESSAGES),
            }
          : chat
      )));
    } catch (requestError) {
      console.error('Assistant chat request failed:', requestError);
      setChatErrors((current) => ({
        ...current,
        [chatId]: requestError.response?.data?.message ||
          'Could not reach the assistant. Check your connection and try again.',
      }));
    } finally {
      setLoadingChatIds((current) => {
        const next = new Set(current);
        next.delete(chatId);
        return next;
      });
    }
  };

  const retryLastMessage = () => {
    const lastUserMessage = [...messages].reverse().find((message) => message.role === 'user');
    if (!lastUserMessage) return;
    const chatId = activeChatId;
    setChatErrors((current) => ({ ...current, [chatId]: '' }));
    setLoadingChatIds((current) => new Set(current).add(chatId));
    chatWithAssistant(messages.slice(-11))
      .then((response) => {
        setChats((current) => current.map((chat) => (
          chat.id === chatId
            ? {
                ...chat,
                updatedAt: Date.now(),
                messages: [...chat.messages, { role: 'assistant', content: response.data.response }]
                  .slice(-MAX_MESSAGES),
              }
            : chat
        )));
      })
      .catch((requestError) => {
        console.error('Assistant chat retry failed:', requestError);
        setChatErrors((current) => ({
          ...current,
          [chatId]: requestError.response?.data?.message ||
            'Could not reach the assistant. Check your connection and try again.',
        }));
      })
      .finally(() => {
        setLoadingChatIds((current) => {
          const next = new Set(current);
          next.delete(chatId);
          return next;
        });
      });
  };

  const openChat = (chatId) => {
    setActiveChatId(chatId);
    setChatErrors((current) => ({ ...current, [chatId]: '' }));
    setDraft('');
    setShowHistory(false);
  };

  const deleteChat = (chatId) => {
    const remainingChats = chats.filter((chat) => chat.id !== chatId);
    setChats(remainingChats);
    setChatErrors((current) => {
      const next = { ...current };
      delete next[chatId];
      return next;
    });
    if (activeChatId === chatId) setActiveChatId(remainingChats[0]?.id || null);
  };

  const clearHistory = () => {
    if (!chats.length) return;
    if (!window.confirm('Delete all saved assistant chats? This cannot be undone.')) return;
    setChats([]);
    setActiveChatId(null);
    setChatErrors({});
    setDraft('');
    setShowHistory(false);
  };

  const sortedChats = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

  return (
    <div className={`assistant-chat-root${launcherPlacement === 'left' ? ' is-shifted-left' : ''}`}>
      {isOpen && (
        <section
          className="assistant-chat-panel"
          role="dialog"
          aria-modal="false"
          aria-labelledby="assistant-chat-title"
        >
          <header className="assistant-chat-header">
            <div className="assistant-chat-brand">
              <span className="assistant-chat-avatar" aria-hidden="true"><Sparkles size={19} /></span>
              <span>
                <strong id="assistant-chat-title">InterviewNest Assistant</strong>
                <small><span className="assistant-online-dot" /> Ready to help</small>
              </span>
            </div>
            <div className="assistant-chat-actions">
              <button
                type="button"
                onClick={() => setShowHistory((visible) => !visible)}
                aria-label={showHistory ? 'Close chat history' : 'Show chat history'}
                title="Chat history"
                aria-pressed={showHistory}
              >
                <Clock3 size={17} aria-hidden="true" />
              </button>
              <button type="button" onClick={createNewChat} aria-label="Start a new chat" title="New chat">
                <Plus size={19} aria-hidden="true" />
              </button>
              <button type="button" onClick={closeAssistant} aria-label="Close assistant">
                <X size={19} aria-hidden="true" />
              </button>
            </div>
          </header>

          {showHistory ? (
            <div className="assistant-chat-history">
              <div className="assistant-history-heading">
                <div>
                  <strong>Chat history</strong>
                  <span>{chats.length} {chats.length === 1 ? 'conversation' : 'conversations'}</span>
                </div>
                <button type="button" onClick={createNewChat}><Plus size={14} aria-hidden="true" /> New chat</button>
              </div>

              {sortedChats.length ? (
                <div className="assistant-history-list">
                  {sortedChats.map((chat) => (
                    <div
                      className={`assistant-history-item${chat.id === activeChatId ? ' is-active' : ''}`}
                      key={chat.id}
                    >
                      <button
                        type="button"
                        className="assistant-history-open"
                        onClick={() => openChat(chat.id)}
                      >
                        <strong>{chat.title || 'New chat'}</strong>
                        <span>
                          {chat.messages.length
                            ? chat.messages[chat.messages.length - 1].content
                            : 'No messages yet'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="assistant-history-delete"
                        onClick={() => deleteChat(chat.id)}
                        aria-label={`Delete ${chat.title || 'chat'}`}
                        title="Delete chat"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="assistant-history-empty">
                  <Clock3 size={30} aria-hidden="true" />
                  <strong>No saved chats yet</strong>
                  <p>Your conversations will appear here.</p>
                  <button type="button" onClick={createNewChat}>Start a new chat</button>
                </div>
              )}

              {chats.length > 0 && (
                <button type="button" className="assistant-history-clear" onClick={clearHistory}>
                  Delete all chat history
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="assistant-chat-messages" aria-live="polite">
                <div className="assistant-message assistant-message-bot">
                  <span className="assistant-message-avatar" aria-hidden="true"><Sparkles size={14} /></span>
                  <div className="assistant-message-content">
                    Hi! I can help with InterviewNest, interview prep, technology, general questions,
                    and live news or weather. What would you like to know?
                  </div>
                </div>

                {messages.map((message, index) => (
                  <div
                    className={`assistant-message assistant-message-${message.role}`}
                    key={`${activeChatId}-${index}-${message.role}`}
                  >
                    {message.role === 'assistant' && (
                      <span className="assistant-message-avatar" aria-hidden="true"><Sparkles size={14} /></span>
                    )}
                    <div className="assistant-message-content">{renderMessageContent(message.content)}</div>
                  </div>
                ))}

                {messages.length === 0 && (
                  <div className="assistant-suggestions">
                    <span>Try asking</span>
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        type="button"
                        key={suggestion}
                        onClick={() => sendMessage(suggestion)}
                        disabled={isLoading}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}

                {isLoading && (
                  <div className="assistant-message assistant-message-bot" role="status">
                    <span className="assistant-message-avatar" aria-hidden="true"><Sparkles size={14} /></span>
                    <div className="assistant-typing" aria-label="Assistant is replying">
                      <i /><i /><i />
                    </div>
                  </div>
                )}

                {error && (
                  <div className="assistant-error" role="alert">
                    <span>{error}</span>
                    <button type="button" onClick={retryLastMessage} disabled={isLoading}>
                      Try again
                    </button>
                  </div>
                )}
                <div ref={endOfMessagesRef} />
              </div>

              <form
                className="assistant-chat-compose"
                onSubmit={(event) => {
                  event.preventDefault();
                  sendMessage();
                }}
              >
                <textarea
                  ref={inputRef}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Ask anything..."
                  aria-label="Ask InterviewNest Assistant"
                  maxLength={2000}
                  rows={1}
                  disabled={isLoading}
                />
                <button type="submit" disabled={!draft.trim() || isLoading} aria-label="Send message">
                  <Send size={17} aria-hidden="true" />
                </button>
                <small>AI can make mistakes. Verify important information.</small>
              </form>
            </>
          )}
        </section>
      )}

      <button
        ref={launcherRef}
        type="button"
        className={`assistant-chat-launcher${isOpen ? ' is-open' : ''}${launcherPlacement === 'hidden' && !isOpen ? ' is-occluded' : ''}`}
        onClick={() => (isOpen ? closeAssistant() : setIsOpen(true))}
        aria-label={isOpen ? 'Close InterviewNest Assistant' : 'Open InterviewNest Assistant'}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
      >
        {isOpen ? <X size={20} aria-hidden="true" /> : <><Sparkles size={17} aria-hidden="true" /><b>Ask AI</b></>}
      </button>
    </div>
  );
}

export default AssistantChat;
