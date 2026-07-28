/**
 * Talkative Landing Page
 * Path: src/features/landing/LandingPage.jsx
 *
 * Landing-page redesign inspired by the split purple authentication layout:
 * dark branded storytelling areas, light product surfaces, dot-grid details,
 * compact cards, and responsive mobile composition.
 */

import React, { useEffect, useRef, useState } from "react";
import talkativeLogo from "../../assets/talkative-logo.png";
import "./LandingPage.css";

const INITIAL_DEMO_MESSAGES = [
  {
    id: 1,
    sender: "Maya",
    content: "The new mobile chat flow is ready for review.",
    time: "9:42 AM",
    isMe: false,
  },
  {
    id: 2,
    sender: "You",
    content: "Perfect. I’ll test the message and notification flow now.",
    time: "9:43 AM",
    isMe: true,
  },
  {
    id: 3,
    sender: "Arun",
    content: "Typing indicators are working across both tabs.",
    time: "9:44 AM",
    isMe: false,
  },
];

const FEATURES = [
  {
    icon: "bolt",
    title: "Real-time conversations",
    description:
      "Send and receive messages instantly with live delivery, typing indicators, and connection-aware updates.",
    tags: ["Socket.IO", "Live typing", "Presence"],
    featured: true,
  },
  {
    icon: "forum",
    title: "Direct messaging",
    description:
      "Find another user and open a focused private conversation without navigating through unnecessary screens.",
  },
  {
    icon: "groups",
    title: "Group conversations",
    description:
      "Create group chats, manage members, rename conversations, and keep project discussions organized.",
  },
  {
    icon: "notifications_active",
    title: "Useful notifications",
    description:
      "See unread activity and receive timely alerts without losing track of the conversation currently open.",
  },
  {
    icon: "attach_file",
    title: "Files and images",
    description:
      "Share useful files and images directly inside the conversation instead of moving work to another tool.",
  },
];

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Create your account",
    description:
      "Register with your name, email address, and password to create your Talkative profile.",
  },
  {
    number: "02",
    title: "Find your people",
    description:
      "Search for another user, begin a direct conversation, or create a group for your team.",
  },
  {
    number: "03",
    title: "Start talking",
    description:
      "Send messages, follow typing and online activity, and stay updated through unread notifications.",
  },
];

export default function LandingPage({ onNavigateAuth }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoMessages, setDemoMessages] = useState(INITIAL_DEMO_MESSAGES);
  const [demoInput, setDemoInput] = useState("");
  const demoBodyRef = useRef(null);

  useEffect(() => {
    if (demoBodyRef.current) {
      demoBodyRef.current.scrollTop = demoBodyRef.current.scrollHeight;
    }
  }, [demoMessages]);

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function navigateToAuth(mode) {
    setMobileMenuOpen(false);

    if (typeof onNavigateAuth === "function") {
      onNavigateAuth(mode);
    }
  }

  function scrollToTop() {
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeMobileMenu() {
    setMobileMenuOpen(false);
  }

  function handleDemoSubmit(event) {
    event.preventDefault();

    const content = demoInput.trim();

    if (!content) {
      return;
    }

    setDemoMessages((currentMessages) => [
      ...currentMessages,
      {
        id: Date.now(),
        sender: "You",
        content,
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        isMe: true,
      },
    ]);

    setDemoInput("");
  }

  return (
    <div className="lp-page" id="top">
      <header className="lp-header">
        <div className="lp-header__inner">
          <button
            type="button"
            className="lp-brand"
            onClick={scrollToTop}
            aria-label="Go to the top of the Talkative landing page"
          >
            <img src={talkativeLogo} alt="Talkative" />
          </button>

          <nav className="lp-nav" aria-label="Primary navigation">
            <a href="#features">Features</a>
            <a href="#experience">Experience</a>
            <a href="#how-it-works">How it works</a>
          </nav>

          <div className="lp-header__actions">
            <button
              type="button"
              className="lp-button lp-button--ghost"
              onClick={() => navigateToAuth("login")}
            >
              Sign in
            </button>

            <button
              type="button"
              className="lp-button lp-button--primary"
              onClick={() => navigateToAuth("register")}
            >
              Create account
            </button>
          </div>

          <button
            type="button"
            className="lp-menu-button"
            onClick={() => setMobileMenuOpen((current) => !current)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="lp-mobile-menu"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="lp-mobile-menu" id="lp-mobile-menu">
            <nav aria-label="Mobile navigation">
              <a href="#features" onClick={closeMobileMenu}>
                <span className="material-symbols-outlined" aria-hidden="true">
                  auto_awesome
                </span>
                Features
              </a>

              <a href="#experience" onClick={closeMobileMenu}>
                <span className="material-symbols-outlined" aria-hidden="true">
                  chat
                </span>
                Experience
              </a>

              <a href="#how-it-works" onClick={closeMobileMenu}>
                <span className="material-symbols-outlined" aria-hidden="true">
                  route
                </span>
                How it works
              </a>
            </nav>

            <div className="lp-mobile-menu__actions">
              <button
                type="button"
                className="lp-button lp-button--secondary"
                onClick={() => navigateToAuth("login")}
              >
                Sign in
              </button>

              <button
                type="button"
                className="lp-button lp-button--primary"
                onClick={() => navigateToAuth("register")}
              >
                Create account
              </button>
            </div>
          </div>
        )}
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero__shell">
            <div className="lp-hero__content">
              <div className="lp-dot-grid" aria-hidden="true" />
              <div className="lp-hero__orb lp-hero__orb--one" aria-hidden="true" />
              <div className="lp-hero__orb lp-hero__orb--two" aria-hidden="true" />

              <div className="lp-hero__content-inner">
                <div className="lp-badge lp-badge--light">
                  <span className="lp-badge__pulse" />
                  Real-time messaging workspace
                </div>

                <h1>
                  Conversations that move
                  <span>as fast as your team.</span>
                </h1>

                <p className="lp-hero__description">
                  Talkative brings direct messages, group conversations, file
                  sharing, typing activity, online presence, and unread updates
                  into one focused experience.
                </p>

                <div className="lp-hero__actions">
                  <button
                    type="button"
                    className="lp-button lp-button--hero-primary"
                    onClick={() => navigateToAuth("register")}
                  >
                    <span>Start messaging</span>
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </button>

                  <button
                    type="button"
                    className="lp-button lp-button--hero-secondary"
                    onClick={() => navigateToAuth("login")}
                  >
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      login
                    </span>
                    <span>Open your account</span>
                  </button>
                </div>

                <div className="lp-hero__points">
                  <div>
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    Direct and group chats
                  </div>

                  <div>
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    Live typing and presence
                  </div>

                  <div>
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    Secure account access
                  </div>
                </div>
              </div>
            </div>

            <div className="lp-hero__preview">
              <div className="lp-preview-heading">
                <div>
                  <span className="lp-preview-heading__eyebrow">
                    Product preview
                  </span>
                  <h2>See a conversation come alive.</h2>
                  <p>
                    Type a message below. The preview behaves like a compact
                    Talkative conversation.
                  </p>
                </div>

                <div className="lp-preview-heading__status">
                  <span />
                  Live
                </div>
              </div>

              <div className="lp-chat-window">
                <div className="lp-chat-window__topbar">
                  <div className="lp-window-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>

                  <span>Talkative · product-team</span>
                </div>

                <div className="lp-chat-header">
                  <div className="lp-chat-header__avatar">PT</div>

                  <div className="lp-chat-header__copy">
                    <strong>Product Team</strong>
                    <span>
                      <i />
                      4 members online
                    </span>
                  </div>

                  <div className="lp-chat-header__actions" aria-hidden="true">
                    <span className="material-symbols-outlined">search</span>
                    <span className="material-symbols-outlined">more_horiz</span>
                  </div>
                </div>

                <div className="lp-chat-body" ref={demoBodyRef}>
                  <div className="lp-chat-date">Today</div>

                  {demoMessages.map((message) => (
                    <div
                      key={message.id}
                      className={`lp-message ${message.isMe
                          ? "lp-message--outgoing"
                          : "lp-message--incoming"
                        }`}
                    >
                      {!message.isMe && (
                        <div className="lp-message__avatar">
                          {message.sender.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="lp-message__content">
                        {!message.isMe && (
                          <span className="lp-message__sender">
                            {message.sender}
                          </span>
                        )}

                        <div className="lp-message__bubble">
                          <p>{message.content}</p>
                          <time>{message.time}</time>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="lp-typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>

                <form className="lp-composer" onSubmit={handleDemoSubmit}>
                  <span
                    className="material-symbols-outlined lp-composer__add"
                    aria-hidden="true"
                  >
                    add_circle
                  </span>

                  <input
                    type="text"
                    value={demoInput}
                    onChange={(event) => setDemoInput(event.target.value)}
                    placeholder="Try sending a message..."
                    aria-label="Demo message"
                  />

                  <button type="submit" aria-label="Send demo message">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      arrow_upward
                    </span>
                  </button>
                </form>
              </div>

              <div className="lp-preview-metrics">
                <div>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    bolt
                  </span>
                  <p>
                    <strong>Real-time updates</strong>
                    <small>Messages appear immediately</small>
                  </p>
                </div>

                <div>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    sync
                  </span>
                  <p>
                    <strong>Connected experience</strong>
                    <small>Stay synchronized across activity</small>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-section lp-features" id="features">
          <div className="lp-container">
            <div className="lp-section-heading">
              <span>Designed around conversation</span>
              <h2>Everything important, without the clutter.</h2>
              <p>
                Talkative focuses on the communication features users actually
                need and presents them through one consistent interface.
              </p>
            </div>

            <div className="lp-feature-grid">
              {FEATURES.map((feature) => (
                <article
                  key={feature.title}
                  className={`lp-feature-card ${feature.featured ? "lp-feature-card--featured" : ""
                    }`}
                >
                  <div className="lp-feature-card__icon">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      {feature.icon}
                    </span>
                  </div>

                  <div className="lp-feature-card__copy">
                    <h3>{feature.title}</h3>
                    <p>{feature.description}</p>

                    {feature.tags && (
                      <div className="lp-feature-card__tags">
                        {feature.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {feature.featured && (
                    <div
                      className="lp-feature-visual"
                      aria-label="Illustration of real-time messaging activity"
                    >
                      <div className="lp-feature-visual__header">
                        <div>
                          <span className="lp-feature-visual__avatar">A</span>
                          <p>
                            <strong>Alex</strong>
                            <small>online</small>
                          </p>
                        </div>

                        <span className="lp-feature-visual__live">Live</span>
                      </div>

                      <div className="lp-feature-visual__messages">
                        <div>Are we ready to ship?</div>
                        <div>Final testing is complete.</div>
                        <span>Alex is typing...</span>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-experience" id="experience">
          <div className="lp-container lp-experience__grid">
            <div className="lp-experience__visual">
              <div className="lp-experience-card lp-experience-card--main">
                <div className="lp-experience-card__top">
                  <div>
                    <span className="material-symbols-outlined">forum</span>
                    <p>
                      <strong>Design Team</strong>
                      <small>6 members</small>
                    </p>
                  </div>

                  <span className="material-symbols-outlined">more_horiz</span>
                </div>

                <div className="lp-experience-card__body">
                  <div className="lp-mini-message">
                    <span>R</span>
                    <p>Updated the final mobile screens.</p>
                  </div>

                  <div className="lp-mini-message lp-mini-message--own">
                    <p>I’ll review the responsive states.</p>
                  </div>
                </div>
              </div>

              <div className="lp-floating-card lp-floating-card--notification">
                <span className="material-symbols-outlined">
                  notifications_active
                </span>
                <p>
                  <strong>3 unread messages</strong>
                  <small>Product Team</small>
                </p>
              </div>

              <div className="lp-floating-card lp-floating-card--presence">
                <div className="lp-presence-avatars">
                  <span>AK</span>
                  <span>MJ</span>
                  <span>RS</span>
                </div>
                <p>
                  <strong>Team online</strong>
                  <small>Ready to collaborate</small>
                </p>
              </div>
            </div>

            <div className="lp-experience__copy">
              <span className="lp-section-eyebrow">A focused experience</span>

              <h2>Built to feel clear on every screen.</h2>

              <p>
                The interface keeps conversations, search, notifications, and
                profile actions easy to reach without crowding the screen.
              </p>

              <div className="lp-experience__list">
                <div>
                  <span className="material-symbols-outlined">devices</span>
                  <p>
                    <strong>Responsive by structure</strong>
                    <small>
                      Desktop, tablet, and mobile layouts reorganize instead of
                      simply shrinking.
                    </small>
                  </p>
                </div>

                <div>
                  <span className="material-symbols-outlined">speed</span>
                  <p>
                    <strong>Fast interaction flow</strong>
                    <small>
                      Important actions remain visible and require fewer
                      unnecessary steps.
                    </small>
                  </p>
                </div>

                <div>
                  <span className="material-symbols-outlined">
                    visibility
                  </span>
                  <p>
                    <strong>Clear visual hierarchy</strong>
                    <small>
                      Messages, status information, and actions use consistent
                      spacing and emphasis.
                    </small>
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="lp-button lp-button--primary lp-experience__button"
                onClick={() => navigateToAuth("register")}
              >
                Create your account
                <span className="material-symbols-outlined" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </div>
        </section>

        <section className="lp-section lp-workflow" id="how-it-works">
          <div className="lp-container">
            <div className="lp-section-heading">
              <span>Simple onboarding</span>
              <h2>From registration to conversation in three steps.</h2>
              <p>
                The product flow is intentionally direct, so a new user can
                understand what to do without a tutorial.
              </p>
            </div>

            <div className="lp-workflow__grid">
              {WORKFLOW_STEPS.map((step, index) => (
                <article className="lp-step-card" key={step.number}>
                  <div className="lp-step-card__number">{step.number}</div>

                  <div className="lp-step-card__icon">
                    <span
                      className="material-symbols-outlined"
                      aria-hidden="true"
                    >
                      {index === 0
                        ? "person_add"
                        : index === 1
                          ? "person_search"
                          : "send"}
                    </span>
                  </div>

                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="lp-cta">
          <div className="lp-container">
            <div className="lp-cta__card">
              <div className="lp-dot-grid lp-dot-grid--cta" aria-hidden="true" />

              <div className="lp-cta__copy">
                <span>Ready to start?</span>
                <h2>Open the conversation.</h2>
                <p>
                  Create your Talkative account and begin messaging through a
                  clean, responsive, real-time workspace.
                </p>
              </div>

              <div className="lp-cta__actions">
                <button
                  type="button"
                  className="lp-button lp-button--cta-primary"
                  onClick={() => navigateToAuth("register")}
                >
                  Create account
                  <span
                    className="material-symbols-outlined"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </button>

                <button
                  type="button"
                  className="lp-button lp-button--cta-secondary"
                  onClick={() => navigateToAuth("login")}
                >
                  Sign in
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-container lp-footer__main">
          <div className="lp-footer__brand">
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="Go to the top of the page"
            >
              <img src={talkativeLogo} alt="Talkative" />
            </button>

            <p>
              A real-time messaging application for direct conversations,
              groups, shared files, and live communication activity.
            </p>
          </div>

          <div className="lp-footer__links">
            <div>
              <strong>Product</strong>
              <a href="#features">Features</a>
              <a href="#experience">Experience</a>
              <a href="#how-it-works">How it works</a>
            </div>

            <div>
              <strong>Account</strong>
              <button type="button" onClick={() => navigateToAuth("login")}>
                Sign in
              </button>
              <button type="button" onClick={() => navigateToAuth("register")}>
                Register
              </button>
            </div>
          </div>
        </div>

        <div className="lp-container lp-footer__bottom">
          <p>© {new Date().getFullYear()} Talkative. All rights reserved.</p>

          <span>Built for real-time communication.</span>
        </div>
      </footer>
    </div>
  );
}
