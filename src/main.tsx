import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import { useRiflePeer } from 'riflejs';
import './App.css';

function RifleDM() {
  const {
    peerId,
    remoteId,
    status,
    signalReady,
    messages,
    connect,
    sendMessage,
    disconnect,
  } = useRiflePeer();

  const [nickname, setNickname] = useState('Me');
  const [targetId, setTargetId] = useState('');
  const [draft, setDraft] = useState('');
  const [copiedType, setCopiedType] = useState<'id' | 'link' | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  // Auto-fill target ID if opened via ?peer=rifle-xxxxxx invite link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const invitedPeer = params.get('peer');
    if (invitedPeer) {
      setTargetId(invitedPeer);
    }
  }, []);

  // Auto-scroll chat feed when new messages arrive
  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const copyId = () => {
    navigator.clipboard.writeText(peerId);
    setCopiedType('id');
    setTimeout(() => setCopiedType(null), 1500);
  };

  const copyInviteLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?peer=${peerId}`;
    navigator.clipboard.writeText(url);
    setCopiedType('link');
    setTimeout(() => setCopiedType(null), 1500);
  };

  const handleConnect = (e: React.FormEvent) => {
    e.preventDefault();
    connect(targetId);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const tag = nickname.trim() && nickname.trim() !== 'Me' ? `[${nickname.trim()}] ` : '';
    sendMessage(`${tag}${draft.trim()}`);
    setDraft('');
  };

  return (
    <div className="dm-shell">
      <header className="dm-topbar">
        <div className="dm-brand">
          <h1>RifleDM</h1>
          <span className={`dm-pill ${signalReady ? '' : 'dm-pill--wait'}`}>
            {signalReady ? 'Global Relay Online' : 'Connecting Relay...'}
          </span>
        </div>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          style={{ color: '#2f5d3a', fontWeight: 600, fontSize: '13px', textDecoration: 'none' }}
        >
          Built with RifleJS ↗
        </a>
      </header>

      <div className="dm-grid">
        {/* Left Sidebar: Identity & Connection */}
        <aside className="dm-panel">
          <span className="dm-label">Your Display Name</span>
          <input
            className="dm-input"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Your nickname..."
          />

          <span className="dm-label">Your RifleJS Peer ID</span>
          <div className="dm-id-card">
            <code>{peerId}</code>
            <button type="button" className="dm-btn dm-btn--sm" onClick={copyId}>
              {copiedType === 'id' ? 'Copied!' : 'Copy'}
            </button>
          </div>

          <button
            type="button"
            className="dm-btn"
            style={{ width: '100%', marginBottom: '18px', background: '#497954' }}
            onClick={copyInviteLink}
          >
            {copiedType === 'link' ? 'Invite Link Copied!' : 'Copy 1-Click Invite Link'}
          </button>

          <span className="dm-label">Start Direct Message</span>
          {status !== 'connected' ? (
            <form onSubmit={handleConnect}>
              <input
                className="dm-input"
                placeholder="Paste friend's Peer ID..."
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
              />
              <button
                type="submit"
                className="dm-btn"
                style={{ width: '100%' }}
                disabled={!targetId.trim() || !signalReady}
              >
                {status === 'connecting'
                  ? 'Connecting...'
                  : signalReady
                  ? 'Connect to Friend'
                  : 'Warming up...'}
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="dm-btn dm-btn--danger"
              style={{ width: '100%' }}
              onClick={disconnect}
            >
              End DM Session
            </button>
          )}
        </aside>

        {/* Right Panel: Live Encrypted DM Feed */}
        <section className="dm-panel">
          <div className="dm-chat-header">
            <div>
              <strong style={{ color: '#2f5d3a' }}>
                {status === 'connected' ? `Chatting with ${remoteId}` : 'No Active DM'}
              </strong>
              <div style={{ fontSize: '12px', color: '#5c7a61' }}>
                Direct peer-to-peer WebRTC channel • No messages stored on servers
              </div>
            </div>
            <span className="dm-pill">{status.toUpperCase()}</span>
          </div>

          <div className="dm-feed">
            {messages.length === 0 ? (
              <div style={{ margin: 'auto', textAlign: 'center', color: '#5c7a61', maxWidth: '320px', fontSize: '14px' }}>
                Share your <strong>1-Click Invite Link</strong> or Peer ID with your friend in the USA (or anywhere) to start chatting live.
              </div>
            ) : (
              messages.map((m) => {
                const isMe = m.sender === peerId;
                const time = new Date(m.timestamp).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div
                    key={m.id}
                    className={`dm-bubble ${isMe ? 'dm-bubble--me' : 'dm-bubble--them'}`}
                  >
                    {m.text}
                    <span className="dm-meta">
                      {isMe ? 'You' : m.sender} • {time}
                    </span>
                  </div>
                );
              })
            )}
            <div ref={feedEndRef} />
          </div>

          <form className="dm-composer" onSubmit={handleSend}>
            <input
              className="dm-input"
              placeholder={
                status === 'connected'
                  ? 'Write a direct message...'
                  : 'Connect to a peer first to message...'
              }
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={status !== 'connected'}
            />
            <button
              type="submit"
              className="dm-btn"
              disabled={status !== 'connected' || !draft.trim()}
            >
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RifleDM />
  </React.StrictMode>
);
