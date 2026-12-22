import React from 'react';
import { ArrowLeft, Sun, Moon, Shield } from 'lucide-react';

const LEGAL_META = {
  privacy: {
    tag: 'Legal · 01',
    title: 'Privacy Policy',
    updated: 'December 22, 2026'
  },
  terms: {
    tag: 'Legal · 02',
    title: 'Terms & Conditions',
    updated: 'December 22, 2026'
  },
  cookies: {
    tag: 'Legal · 03',
    title: 'Cookies & Local Storage Policy',
    updated: 'December 22, 2026'
  },
  refund: {
    tag: 'Legal · 04',
    title: 'Refund & Cancellation Policy',
    updated: 'December 22, 2026'
  }
};

export default function LegalPage({ page = 'privacy', onBack, onNavigate, theme = 'dark', onToggleTheme }) {
  const meta = LEGAL_META[page] || LEGAL_META.privacy;

  const navItems = [
    { id: 'privacy', label: 'Privacy policy' },
    { id: 'terms', label: 'Terms & conditions' },
    { id: 'cookies', label: 'Cookies policy' },
    { id: 'refund', label: 'Refund policy' }
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-color)', color: 'var(--text-main)' }}>
      {/* Top Bar */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="nav-brand" onClick={onBack} style={{ cursor: 'pointer' }}>
            <img src="/logo.png" alt="Project AI" className="nav-brand-img" />
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span className="nav-brand-title">Project AI</span>
              <span className="nav-brand-tag">Legal</span>
            </div>
          </div>

          <div className="nav-actions">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
            </button>
            <button type="button" className="btn-ghost" onClick={onBack}>
              <ArrowLeft size={15} strokeWidth={1.5} />
              <span>Back to home</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container" style={{ maxWidth: 880, paddingTop: 48, paddingBottom: 80 }}>
        {/* Sub-navigation across all 4 policies */}
        <nav aria-label="Legal documents" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 32, borderBottom: '1px solid var(--border)', paddingBottom: 16 }}>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--r-md)',
                border: item.id === page ? '1px solid var(--accent-border)' : '1px solid var(--border)',
                background: item.id === page ? 'var(--accent-soft)' : 'transparent',
                color: item.id === page ? 'var(--accent-text)' : 'var(--text-dim)',
                fontSize: 13,
                fontWeight: 500,
                cursor: 'pointer'
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div style={{ marginBottom: 32 }}>
          <div className="font-mono" style={{ fontSize: 12, color: 'var(--accent-text)', marginBottom: 8 }}>
            {meta.tag}
          </div>
          <h1 style={{ fontSize: 'clamp(28px, 3.6vw, 40px)', fontWeight: 500, color: 'var(--text-heading)', marginBottom: 8 }}>
            {meta.title}
          </h1>
          <div style={{ fontSize: 13, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            Last updated: {meta.updated} · A product of RAD Group of Companies Pvt Ltd, Coimbatore, India
          </div>
        </div>

        <article className="glass-card legal-article" style={{ lineHeight: 1.75, fontSize: 15, display: 'flex', flexDirection: 'column', gap: 24 }}>
          {page === 'privacy' && (
            <>
              <section>
                <h2>1. Who we are</h2>
                <p>
                  Project AI is operated by <strong>Rademics Research AI</strong>, a product of <strong>RAD Group of Companies Pvt Ltd</strong>, based in Coimbatore, Tamil Nadu, India.
                  This Privacy Policy explains how we collect, use, store, and protect personal data in accordance with the
                  <strong> Digital Personal Data Protection (DPDP) Act, 2023 (India)</strong>.
                </p>
              </section>
              <section>
                <h2>2. Data we collect (minimum necessary)</h2>
                <ul>
                  <li><strong>Account information:</strong> Full name, email address, and securely hashed password.</li>
                  <li><strong>Research workspace data:</strong> Project titles, domains, problem statements, methodologies, generated chapters, and images you upload.</li>
                  <li><strong>Usage & security logs:</strong> AI token usage/credit records, login/verification events, IP address, and approximate city/region (used strictly for rate limiting, abuse prevention, and admin audit logs).</li>
                </ul>
              </section>
              <section>
                <h2>3. How we use your data</h2>
                <ul>
                  <li>Create and verify your account via one-time email verification code (OTP).</li>
                  <li>Generate research outlines, chapters, diagrams, slide decks, and downloadable project packages at your request.</li>
                  <li>Enforce API credit budgets, rate limits, and account security.</li>
                  <li>We do <strong>not</strong> sell personal data, show third-party ads, or run advertising trackers.</li>
                </ul>
              </section>
              <section>
                <h2>4. Third-party services & processors</h2>
                <p>To operate Project AI, limited data is processed by these essential providers:</p>
                <ul>
                  <li><strong>Anthropic (Claude API):</strong> Processes your project prompts to generate academic content.</li>
                  <li><strong>Cloudflare Turnstile:</strong> Protects login and registration forms against automated bots.</li>
                  <li><strong>Hostinger SMTP:</strong> Delivers OTP verification emails from <code>info@rademics.ai</code>.</li>
                  <li><strong>QuickChart.io:</strong> Renders simulation chart configurations into image previews when requested.</li>
                  <li><strong>Google Fonts:</strong> Serves <code>IBM Plex Sans</code> and <code>IBM Plex Mono</code> typefaces.</li>
                </ul>
              </section>
              <section>
                <h2>5. Your rights under the DPDP Act, 2023</h2>
                <p>You have the right to access, correct, withdraw consent, or permanently erase your personal data.</p>
                <ul>
                  <li><strong>Self-service deletion:</strong> Signed-in students can permanently delete their account and all stored projects, usage logs, and activity logs directly from the Student Dashboard under <em>Account &amp; privacy</em>.</li>
                  <li><strong>Grievance Officer &amp; contact:</strong> Email <a href="mailto:info@rademics.ai" style={{ color: 'var(--accent-text)' }}>info@rademics.ai</a> (Rademics Research AI, Coimbatore, Tamil Nadu, India). We aim to acknowledge and respond to requests within 7 business days.</li>
                </ul>
              </section>
              <section>
                <h2>6. Data retention & security</h2>
                <p>
                  All traffic is protected over HTTPS/TLS. Passwords are stored using one-way cryptographic hashing.
                  Account and project data are retained while your account remains active or until you delete your account.
                </p>
              </section>
            </>
          )}

          {page === 'terms' && (
            <>
              <section>
                <h2>1. Acceptance of terms</h2>
                <p>
                  By creating an account or using Project AI at <strong>project.rademics.ai</strong>, you agree to these Terms &amp; Conditions and our Privacy Policy.
                </p>
              </section>
              <section>
                <h2>2. Purpose & academic responsibility</h2>
                <p>
                  Project AI is an AI-assisted academic drafting and structuring tool designed to help students and researchers organize project reports, methodologies, charts, slide decks, and boilerplate code.
                </p>
                <ul>
                  <li>You are responsible for reviewing, verifying, citing, and editing all AI-generated content before submission to any university, journal, or supervisor.</li>
                  <li>Simulated metrics or sample benchmarks generated during Phase 3 are illustrative unless replaced by your own experimental data.</li>
                  <li>You must follow your institution&apos;s academic integrity and AI-disclosure policies.</li>
                </ul>
              </section>
              <section>
                <h2>3. Account security & acceptable use</h2>
                <ul>
                  <li>Provide accurate registration details and keep your password confidential.</li>
                  <li>Do not attempt to bypass rate limits, CAPTCHA/Turnstile checks, credit limits, or unauthorized endpoints.</li>
                  <li>Do not upload illegal, harmful, or copyrighted material you do not have permission to use.</li>
                </ul>
              </section>
              <section>
                <h2>4. Service availability & credit limits</h2>
                <p>
                  Student accounts include an allocated API credit limit. We strive for high availability but do not guarantee uninterrupted access during upstream AI provider outages or scheduled maintenance.
                </p>
              </section>
              <section>
                <h2>5. Limitation of liability</h2>
                <p>
                  Project AI is provided on an &ldquo;as is&rdquo; basis. Rademics Research AI is not liable for academic grading outcomes, indirect losses, or inaccuracies in unreviewed AI-generated outputs.
                </p>
              </section>
              <section>
                <h2>6. Governing law & contact</h2>
                <p>
                  These terms are governed by the laws of India, with jurisdiction in Coimbatore, Tamil Nadu. For questions, contact <a href="mailto:info@rademics.ai" style={{ color: 'var(--accent-text)' }}>info@rademics.ai</a>.
                </p>
              </section>
            </>
          )}

          {page === 'cookies' && (
            <>
              <section>
                <h2>1. Strictly essential storage only</h2>
                <p>
                  Project AI does <strong>not</strong> use advertising cookies, cross-site tracking cookies, Google Analytics, or Meta Pixel. We only use essential browser <code>localStorage</code> items required to run the app cleanly:
                </p>
                <ul>
                  <li><code>project_ai_theme</code> — Remembers your Dark or Light theme preference.</li>
                  <li><code>user_session</code> — Keeps you signed in with your session token.</li>
                  <li><code>project_ai_draft_&lt;email&gt;</code> — Temporarily saves your in-progress draft locally so an accidental refresh does not erase your work.</li>
                  <li><code>project_ai_storage_notice</code> — Remembers that you dismissed the essential storage notice banner.</li>
                </ul>
              </section>
              <section>
                <h2>2. Third-party security checks</h2>
                <p>
                  Our login and registration forms use <strong>Cloudflare Turnstile</strong> to prevent automated bot abuse. Cloudflare may process minimal security signals strictly necessary for verification.
                </p>
              </section>
              <section>
                <h2>3. Managing your storage</h2>
                <p>
                  You can clear <code>localStorage</code> at any time through your browser settings or by signing out. Clearing browser data resets your theme preference and any unsaved local draft.
                </p>
              </section>
            </>
          )}

          {page === 'refund' && (
            <>
              <section>
                <h2>1. Free & allocated institutional credits</h2>
                <p>
                  Project AI accounts include an allocated API usage limit managed by Rademics Research AI or your institution. No automatic credit card billing occurs inside this portal.
                </p>
              </section>
              <section>
                <h2>2. Paid / extended credit packs</h2>
                <p>
                  If you purchase additional API credits or an institutional license directly from Rademics Research AI:
                </p>
                <ul>
                  <li><strong>Unused credits:</strong> Full refund requests are accepted within <strong>7 days</strong> of purchase if no additional API generation credits have been consumed.</li>
                  <li><strong>Partially used credits:</strong> Because upstream AI tokens are billed immediately upon generation, consumed credits are non-refundable.</li>
                  <li><strong>Technical failures:</strong> If a verified platform outage or duplicate charge occurred without delivering output, contact us for a credit restoration or refund.</li>
                </ul>
              </section>
              <section>
                <h2>3. How to request a refund</h2>
                <p>
                  Email <a href="mailto:info@rademics.ai" style={{ color: 'var(--accent-text)' }}>info@rademics.ai</a> with your registered email address, payment reference, and reason. Approved refunds are processed back to the original payment method within <strong>5–7 business days</strong>.
                </p>
              </section>
            </>
          )}
        </article>

        <div style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-muted)' }}>
          <Shield size={14} strokeWidth={1.5} style={{ color: 'var(--accent-text)' }} />
          <span>A product of RAD Group of Companies Pvt Ltd · Coimbatore, Tamil Nadu, India · info@rademics.ai</span>
        </div>
      </main>
    </div>
  );
}
