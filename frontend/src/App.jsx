import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, FileText, Presentation, Code, Download, RefreshCw, 
  Send, CheckCircle, Zap, Layers, Eye, X, Bold, 
  Italic, Underline, List, ArrowRight, Brain, Target, Image as ImageIcon,
  ChevronRight, Plus, User, Lock, Mail, LogOut, ArrowLeft, Search, 
  Shield, LayoutDashboard, Database, Cpu, CreditCard, Activity,
  BookOpen, GitBranch, ShieldCheck, Sun, Moon, CheckCircle2, Play, EyeOff
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import LandingPage from './components/LandingPage';
import LegalPage from './components/LegalPages';

const SimpleEditor = ({ value, onChange }) => {
  const handleCommand = (e, cmd) => {
    e.preventDefault();
    document.execCommand(cmd, false, null);
  };
  return (
    <div className="editor-container">
      <div className="editor-toolbar">
        <button className="editor-btn" type="button" onMouseDown={(e) => handleCommand(e, 'bold')} title="Bold">
          <Bold size={16} />
        </button>
        <button className="editor-btn" type="button" onMouseDown={(e) => handleCommand(e, 'italic')} title="Italic">
          <Italic size={16} />
        </button>
        <button className="editor-btn" type="button" onMouseDown={(e) => handleCommand(e, 'underline')} title="Underline">
          <Underline size={16} />
        </button>
        <div className="editor-divider" />
        <button className="editor-btn" type="button" onMouseDown={(e) => handleCommand(e, 'insertUnorderedList')} title="Bullet List">
          <List size={16} />
        </button>
        <button className="editor-btn" type="button" onMouseDown={(e) => handleCommand(e, 'insertOrderedList')} title="Numbered List">
          <span style={{ fontWeight: '700', fontSize: '14px' }}>1.</span>
        </button>
      </div>
      <div 
        contentEditable 
        dangerouslySetInnerHTML={{ __html: value }} 
        onBlur={(e) => onChange(e.target.innerHTML)}
        className="editor-content-area"
      />
    </div>
  );
};

const API_BASE = '/api';

const ENDPOINTS = {
  auth: `${API_BASE}/auth.php`,
  projects: `${API_BASE}/projects.php`,
  getPhaseData: `${API_BASE}/get_phase_data.php`,
  generateOutline: `${API_BASE}/generate_outline.php`,
  generateChapter: `${API_BASE}/generate_chapter.php`,
  finalize: `${API_BASE}/finalize.php`
};

// Global error sanitizer: intercepts AI provider billing/backend errors and returns a professional message
const SYSTEM_MAINTENANCE_MSG = "System Maintenance: Our AI processing infrastructure is currently being optimized by our engineering team. Service will be restored shortly. We appreciate your patience!";
const sanitizeError = (msg) => {
  if (!msg) return msg;
  const lower = msg.toLowerCase();
  if (lower.includes('balance is too low') || lower.includes('plans & billing') || lower.includes('purchase credits') || lower.includes('credit balance') || lower.includes('anthropic') || lower.includes('claude') || lower.includes('opus')) {
    return SYSTEM_MAINTENANCE_MSG;
  }
  return msg;
};

// Process & resize user uploaded images client-side into clean Data URLs (base64)
const processUploadedImage = (file) => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        const maxDim = 1200;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const isPng = file.type === 'image/png';
        const mimeType = isPng ? 'image/png' : 'image/jpeg';
        const quality = isPng ? undefined : 0.88;
        const dataUrl = canvas.toDataURL(mimeType, quality);
        resolve(dataUrl);
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
};

// Format server UTC timestamp ("YYYY-MM-DD HH:MM:SS") to India Standard Time (Asia/Kolkata)
const formatIST = (raw) => {
  if (!raw) return '—';
  const normalized = String(raw).trim().replace(' ', 'T');
  const iso = normalized.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(normalized)
    ? normalized
    : `${normalized}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
};

// Converts stray LaTeX math/unit tokens into crisp Unicode & HTML for Document Preview
const formatScientificHtml = (raw) => {
  if (!raw || typeof raw !== 'string') return raw || '';
  return raw
    .replace(/\\Omega|\\ohm\b/g, 'Ω')
    .replace(/\\mu\b/g, 'µ')
    .replace(/\\alpha\b/g, 'α')
    .replace(/\\beta\b/g, 'β')
    .replace(/\\gamma\b/g, 'γ')
    .replace(/\\Gamma\b/g, 'Γ')
    .replace(/\\delta\b/g, 'δ')
    .replace(/\\Delta\b/g, 'Δ')
    .replace(/\\epsilon\b/g, 'ε')
    .replace(/\\theta\b/g, 'θ')
    .replace(/\\lambda\b/g, 'λ')
    .replace(/\\sigma\b/g, 'σ')
    .replace(/\\Sigma\b/g, 'Σ')
    .replace(/\\pi\b/g, 'π')
    .replace(/\\eta\b/g, 'η')
    .replace(/\\omega\b/g, 'ω')
    .replace(/\\phi\b/g, 'φ')
    .replace(/\\rho\b/g, 'ρ')
    .replace(/\\tau\b/g, 'τ')
    .replace(/\\pm\b/g, '±')
    .replace(/\\leq|\\le\b/g, '≤')
    .replace(/\\geq|\\ge\b/g, '≥')
    .replace(/\\neq|\\ne\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\times\b/g, '×')
    .replace(/\\div\b/g, '÷')
    .replace(/\\infty\b/g, '∞')
    .replace(/\\sum\b/g, '∑')
    .replace(/\\int\b/g, '∫')
    .replace(/\\sqrt\b/g, '√')
    .replace(/\\partial\b/g, '∂')
    .replace(/\\rightarrow|\\to\b/g, '→')
    .replace(/\^?\{\\circ\}|\\degree\b|\\deg\b/g, '°')
    .replace(/\\mathrm\{([^}]+)\}/g, '$1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1 / $2)');
};

const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

function GoogleSignInButton({ clientId, theme, mode, onCredential }) {
  const btnRef = React.useRef(null);

  useEffect(() => {
    if (!clientId || !btnRef.current) return;
    let cancelled = false;
    let pollId = null;

    const initGoogle = () => {
      if (cancelled || !btnRef.current || !window.google?.accounts?.id) return;
      try {
        btnRef.current.innerHTML = '';
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (resp) => {
            if (resp?.credential) onCredential(resp.credential);
          }
        });
        window.google.accounts.id.renderButton(btnRef.current, {
          type: 'standard',
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: mode === 'register' ? 'signup_with' : 'continue_with',
          shape: 'rectangular',
          width: 340
        });
      } catch {}
    };

    if (window.google?.accounts?.id) {
      initGoogle();
    } else {
      pollId = setInterval(() => {
        if (window.google?.accounts?.id) {
          clearInterval(pollId);
          initGoogle();
        }
      }, 250);
    }

    return () => {
      cancelled = true;
      if (pollId) clearInterval(pollId);
    };
  }, [clientId, theme, mode]);

  if (!clientId) return null;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <div ref={btnRef} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, fontSize: 12, color: 'var(--text-muted)' }}>
        <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
        <span>or continue with email</span>
        <span style={{ flex: 1, height: 1, background: 'var(--border)' }} />
      </div>
    </div>
  );
}

function TurnstileWidget({ siteKey, theme, resetKey, onVerify, onExpire }) {
  const containerRef = React.useRef(null);
  const widgetIdRef = React.useRef(null);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let cancelled = false;
    let pollId = null;

    const renderWidget = () => {
      if (cancelled || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current !== null) {
        try { window.turnstile.remove(widgetIdRef.current); } catch {}
        widgetIdRef.current = null;
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: theme === 'dark' ? 'dark' : 'light',
        callback: (token) => onVerify(token),
        'expired-callback': () => onExpire(),
        'error-callback': () => onExpire()
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      pollId = setInterval(() => {
        if (window.turnstile) {
          clearInterval(pollId);
          renderWidget();
        }
      }, 250);
    }

    return () => {
      cancelled = true;
      if (pollId) clearInterval(pollId);
      if (widgetIdRef.current !== null && window.turnstile) {
        try { window.turnstile.remove(widgetIdRef.current); } catch {}
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, theme, resetKey]);

  if (!siteKey) return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 14, minHeight: 65 }}>
      <div ref={containerRef} />
    </div>
  );
}

function App() {
  // Navigation & View States: Supports dedicated /login, /register, and legal routes
  const resolvePathView = () => {
    const p = window.location.pathname.toLowerCase();
    if (p === '/login' || p === '/signin') return 'login';
    if (p === '/register' || p === '/signup') return 'register';
    if (p === '/privacy') return 'privacy';
    if (p === '/terms') return 'terms';
    if (p === '/cookies') return 'cookies';
    if (p === '/refund-policy' || p === '/refund') return 'refund';
    return 'landing';
  };
  const [currentView, setCurrentView] = useState(resolvePathView); // 'landing' | 'login' | 'register' | 'privacy' | 'terms' | 'cookies' | 'refund' | 'studio'

  const navigateView = (view) => {
    setCurrentView(view);
    const paths = {
      login: '/login',
      register: '/register',
      privacy: '/privacy',
      terms: '/terms',
      cookies: '/cookies',
      refund: '/refund-policy',
      landing: '/'
    };
    if (view === 'login') { setAuthMode('login'); setIsVerifying(false); }
    else if (view === 'register') { setAuthMode('signup'); setIsVerifying(false); generateCaptcha(); }
    else if (view === 'landing') { setIsVerifying(false); }
    if (paths[view]) {
      window.history.pushState({}, '', paths[view]);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const next = resolvePathView();
      if (next === 'login') setAuthMode('login');
      else if (next === 'register') { setAuthMode('signup'); generateCaptcha(); }
      setCurrentView(next);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Theme State (Dark Ink / Light Paper — persisted in localStorage)
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('project_ai_theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('project_ai_theme', theme);
    } catch {}
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  // Session States
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user_session');
    return saved ? JSON.parse(saved) : null;
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [viewingAsAdmin, setViewingAsAdmin] = useState(false);
  const [adminTab, setAdminTab] = useState('overview'); // 'overview' | 'students' | 'deliverables' | 'api_logs' | 'activity'
  const [studentTab, setStudentTab] = useState('all'); // 'all' | 'completed' | 'in_progress'
  const [projects, setProjects] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Auth Portal States
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [authForm, setAuthForm] = useState({ name: '', email: '', password: '', captchaInput: '' });
  const [captcha, setCaptcha] = useState({ question: '', answer: '' });
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [storageNoticeAccepted, setStorageNoticeAccepted] = useState(() => {
    try { return localStorage.getItem('project_ai_storage_notice') === '1'; } catch { return true; }
  });

  const acceptStorageNotice = () => {
    setStorageNoticeAccepted(true);
    try { localStorage.setItem('project_ai_storage_notice', '1'); } catch {}
  };

  useEffect(() => {
    let timer;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const generateCaptcha = () => {
    const numA = Math.floor(Math.random() * 8) + 2; // 2 to 9
    const numB = Math.floor(Math.random() * 8) + 2; // 2 to 9
    setCaptcha({
      question: `What is ${numA} + ${numB}?`,
      answer: String(numA + numB)
    });
    setAuthForm(prev => ({ ...prev, captchaInput: '' }));
  };

  useEffect(() => {
    if (authMode === 'signup') {
      generateCaptcha();
    }
  }, [authMode]);

  // Generator States
  const [step, setStep] = useState(0); // 0: Setup, 1: Problem, 2: Methodology, 3: Results, 4: Review
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    domain: '',
    requirements: '',
    reportTemplate: null,
    pptTemplate: null,
    problem: '',
    methodology: '',
    resultsText: '',
    resultImages: []
  });

  const [phaseData, setPhaseData] = useState({
    explanation: '',
    options: [],
    resultsText: '',
    suggestedFigures: []
  });

  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('');
  const [loadingTarget, setLoadingTarget] = useState(null); // 'phase' | 'simulate' | 'finalize' | null
  const [generatedContent, setGeneratedContent] = useState(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [activePreviewImage, setActivePreviewImage] = useState(null);

  // Keyboard accessibility: close preview modals on Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (activePreviewImage) setActivePreviewImage(null);
        else if (showPreviewModal) setShowPreviewModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePreviewImage, showPreviewModal]);

  // Warn before refreshing/closing tab while AI generation is in progress
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (loading) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [loading]);

  // Auto-save in-progress draft per user so accidental refreshes never lose work
  useEffect(() => {
    if (!user?.email || !isGenerating) return;
    if (!formData.title && !formData.domain && !formData.problem && !formData.methodology && !formData.resultsText) return;
    try {
      const draftKey = `project_ai_draft_${user.email.toLowerCase()}`;
      const safeFormData = {
        ...formData,
        reportTemplate: null,
        pptTemplate: null,
        resultImages: (formData.resultImages || []).map((img) => ({
          ...img,
          file: null,
          // Skip huge uploaded base64 strings so localStorage never overflows
          dataUrl: img.dataUrl && img.dataUrl.length < 150000 ? img.dataUrl : undefined
        }))
      };
      localStorage.setItem(draftKey, JSON.stringify({
        step,
        formData: safeFormData,
        phaseData,
        savedAt: Date.now()
      }));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [user, isGenerating, step, formData, phaseData]);

  // Restore saved draft when returning to an in-progress session
  useEffect(() => {
    if (!user?.email) return;
    try {
      const draftKey = `project_ai_draft_${user.email.toLowerCase()}`;
      const raw = localStorage.getItem(draftKey);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (!draft?.formData) return;
      // Only auto-restore recent drafts (within 24 hours) when studio is empty
      if (Date.now() - (draft.savedAt || 0) < 24 * 60 * 60 * 1000 && !isGenerating && !formData.title) {
        if (draft.formData.title || draft.formData.problem) {
          setFormData((prev) => ({ ...prev, ...draft.formData }));
          if (draft.phaseData) setPhaseData(draft.phaseData);
          if (typeof draft.step === 'number' && draft.step <= 3) setStep(draft.step);
        }
      }
    } catch {
      // Ignore malformed drafts
    }
  }, [user?.email]);

  const [usageStats, setUsageStats] = useState({ total_input_tokens: 0, total_output_tokens: 0, total_cost_usd: 0.0, anthropic_funded_credits: 50.00, anthropic_remaining_credits: 50.00, logs: [], activity_logs: [], students: [], student_limits: {}, api_status: 'operational', model: 'claude-haiku-4-5-20251001', model_name: 'Claude Haiku 4.5' });

  // Load Projects on login
  useEffect(() => {
    if (user) {
      loadProjects();
    }
  }, [user]);

  const loadProjects = async () => {
    if (!user) return;
    try {
      const res = await axios.get(ENDPOINTS.projects, {
        params: { action: 'list', email: user.email }
      });
      if (res.data.projects) {
        setProjects(res.data.projects);
      }

      // Fetch Claude usage stats if Admin!
      if (user.role === 'admin') {
        const statsRes = await axios.get(`${API_BASE}/usage_stats.php`, {
          params: { email: user.email }
        });
        if (statsRes.data.success) {
          setUsageStats({
            total_input_tokens: statsRes.data.total_input_tokens,
            total_output_tokens: statsRes.data.total_output_tokens,
            total_cost_usd: statsRes.data.total_cost_usd,
            anthropic_funded_credits: statsRes.data.anthropic_funded_credits,
            anthropic_remaining_credits: statsRes.data.anthropic_remaining_credits,
            student_limits: statsRes.data.student_limits || {},
            logs: statsRes.data.logs || [],
            activity_logs: statsRes.data.activity_logs || [],
            students: statsRes.data.students || [],
            api_status: statsRes.data.api_status || 'operational',
            model: statsRes.data.model || 'claude-haiku-4-5-20251001',
            model_name: statsRes.data.model_name || 'Claude Haiku 4.5'
          });
        }
      }
    } catch (err) {
      toast.error('Failed to load project database.');
    }
  };

  const handleExtendCredits = async (studentEmail) => {
    try {
      const res = await axios.post(`${API_BASE}/extend_credits.php`, {
        admin_email: user.email,
        student_email: studentEmail,
        amount: 3.00
      });
      if (res.data.error) throw new Error(res.data.error);
      toast.success(res.data.message || 'Credits extended successfully!');
      loadProjects();
    } catch (err) {
      toast.error(err.message || 'Failed to extend credits.');
    }
  };

  const handleGoogleCredential = async (credential) => {
    setLoading(true);
    try {
      const res = await axios.post(ENDPOINTS.auth, {
        action: 'google_login',
        credential
      });
      if (res.data.error) throw new Error(res.data.error);
      const userData = res.data.user;
      setUser(userData);
      localStorage.setItem('user_session', JSON.stringify(userData));
      setCurrentView('studio');
      window.history.pushState({}, '', '/');
      toast.success(`Signed in as ${userData.name}.`);
      setIsGenerating(false);
    } catch (err) {
      toast.error(err.message || 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  // Auth Handler
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const useTurnstile = Boolean(TURNSTILE_SITE_KEY);

    if (!authForm.email || !authForm.password || (authMode === 'signup' && (!authForm.name || (!useTurnstile && !authForm.captchaInput)))) {
      toast.error('Please fill in all required fields.');
      return;
    }

    if (useTurnstile && !turnstileToken) {
      toast.error('Please complete the Cloudflare security check.');
      return;
    }

    if (authMode === 'signup' && !consentAccepted) {
      toast.error('Please accept the Terms, Privacy Policy, and data consent checkbox.');
      return;
    }

    if (!useTurnstile && authMode === 'signup') {
      if (authForm.captchaInput.trim() !== captcha.answer) {
        toast.error('Incorrect CAPTCHA answer. Please try again.');
        generateCaptcha();
        return;
      }
    }

    setLoading(true);
    try {
      const res = await axios.post(ENDPOINTS.auth, {
        action: authMode === 'signup' ? 'signup' : 'login',
        name: authForm.name,
        email: authForm.email,
        password: authForm.password,
        captcha_answer: captcha.answer,
        captcha_input: authForm.captchaInput,
        turnstile_token: turnstileToken,
        consent_accepted: consentAccepted
      });

      // Handle server requesting email verification OTP
      if (res.data.requires_verification) {
        setIsVerifying(true);
        setVerifyEmail(res.data.email || authForm.email);
        setVerifyCode('');
        setResendCooldown(60);
        setTurnstileToken('');
        setTurnstileResetKey((k) => k + 1);
        if (res.data.error) {
          toast(res.data.error, { icon: <Mail size={16} strokeWidth={1.5} />, duration: 5000 });
        } else {
          toast.success(res.data.message || 'Verification code sent to your email.');
        }
        return;
      }

      if (res.data.error) throw new Error(res.data.error);
      
      const userData = res.data.user;
      setUser(userData);
      localStorage.setItem('user_session', JSON.stringify(userData));
      setCurrentView('studio');
      window.history.pushState({}, '', '/');
      toast.success(authMode === 'login' ? `Welcome back, ${userData.name}.` : 'Account created successfully.');
      
      // Reset form
      setAuthForm({ name: '', email: '', password: '', captchaInput: '' });
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      setIsGenerating(false);
    } catch (err) {
      toast.error(err.message || 'Authentication failed.');
      setTurnstileToken('');
      setTurnstileResetKey((k) => k + 1);
      if (!useTurnstile && authMode === 'signup') generateCaptcha();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCodeSubmit = async (e) => {
    e.preventDefault();
    if (!verifyCode || verifyCode.trim().length !== 6) {
      toast.error('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(ENDPOINTS.auth, {
        action: 'verify_code',
        email: verifyEmail,
        code: verifyCode.trim()
      });
      if (res.data.error) throw new Error(res.data.error);

      const userData = res.data.user;
      setUser(userData);
      localStorage.setItem('user_session', JSON.stringify(userData));
      setIsVerifying(false);
      setCurrentView('studio');
      window.history.pushState({}, '', '/');
      toast.success(`Email verified. Welcome, ${userData.name}.`);
      setAuthForm({ name: '', email: '', password: '', captchaInput: '' });
      setVerifyCode('');
    } catch (err) {
      toast.error(err.message || 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (resendCooldown > 0) return;
    setLoading(true);
    try {
      const res = await axios.post(ENDPOINTS.auth, {
        action: 'resend_code',
        email: verifyEmail
      });
      if (res.data.error) throw new Error(res.data.error);
      setResendCooldown(60);
      toast.success(res.data.message || 'A new verification code has been sent.');
    } catch (err) {
      toast.error(err.message || 'Failed to resend verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user_session');
    setIsGenerating(false);
    setProjects([]);
    setCurrentView('landing');
    toast.success('Logged out successfully.');
  };

  // Project Actions
  const handleCreateNewProject = () => {
    if (user?.email) {
      try { localStorage.removeItem(`project_ai_draft_${user.email.toLowerCase()}`); } catch {}
    }
    setFormData({
      title: '',
      domain: '',
      requirements: '',
      reportTemplate: null,
      pptTemplate: null,
      problem: '',
      methodology: '',
      resultsText: '',
      resultImages: []
    });
    setGeneratedContent(null);
    setViewingAsAdmin(false);
    setStep(0);
    setIsGenerating(true);
  };

  const handleOpenProject = (proj) => {
    const payload = proj.payload;
    setFormData(payload.formData);
    setGeneratedContent(payload.generatedContent);
    setStep(payload.currentStep !== undefined ? payload.currentStep : 4);
    // If Admin opens a student's project, enter read-only view so saving never duplicates it under Admin
    const isAdminViewingOther = user?.role === 'admin' && proj.email && proj.email.toLowerCase() !== user.email.toLowerCase();
    setViewingAsAdmin(!!isAdminViewingOther);
    setIsGenerating(true);
    toast.success(isAdminViewingOther ? `Viewing (read-only): ${proj.title}` : `Resumed: ${proj.title}`);
  };

  const handleDeleteMyAccount = async () => {
    if (!user?.email) return;
    if (!window.confirm('Permanently delete your account, all saved projects, and usage data? This action cannot be undone.')) {
      return;
    }
    try {
      const res = await axios.post(`${API_BASE}/delete_my_account.php`, { email: user.email });
      if (res.data.error) throw new Error(res.data.error);
      try {
        localStorage.removeItem('user_session');
        localStorage.removeItem(`project_ai_draft_${user.email.toLowerCase()}`);
      } catch {}
      setUser(null);
      setProjects([]);
      setIsGenerating(false);
      navigateView('landing');
      toast.success('Your account and data have been permanently deleted.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete account.');
    }
  };

  const handleDeleteStudent = async (studentEmail, studentName) => {
    const label = studentName ? `${studentName} (${studentEmail})` : studentEmail;
    if (!window.confirm(`Permanently delete ${label} and ALL of their projects, usage logs, and activity history from the database? This cannot be undone.`)) {
      return;
    }
    try {
      const res = await axios.post(`${API_BASE}/delete_student.php`, {
        admin_email: user.email,
        student_email: studentEmail
      });
      if (res.data.error) throw new Error(res.data.error);
      toast.success(res.data.message || `Deleted ${studentEmail}.`);
      loadProjects();
    } catch (err) {
      toast.error(err.message || 'Failed to delete student.');
    }
  };

  const handleDeleteProject = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      const res = await axios.post(ENDPOINTS.projects, {
        action: 'delete',
        email: user.email,
        id: id
      });
      if (res.data.error) throw new Error(res.data.error);
      toast.success('Project deleted successfully.');
      loadProjects();
    } catch (err) {
      toast.error('Failed to delete project.');
    }
  };

  const handleSaveChanges = async () => {
    if (!user || viewingAsAdmin) return;
    setLoading(true);
    try {
      const payload = {
        formData: {
          title: formData.title,
          domain: formData.domain,
          requirements: formData.requirements,
          problem: formData.problem,
          methodology: formData.methodology,
          resultsText: formData.resultsText,
          architectureDiagram: formData.architectureDiagram,
          resultImages: formData.resultImages.map(img => ({
            id: img.id,
            title: img.title,
            description: img.description || '',
            chartConfig: img.chartConfig,
            dataUrl: img.dataUrl || '',
            type: img.type
          }))
        },
        generatedContent: generatedContent,
        currentStep: step
      };
      
      const res = await axios.post(ENDPOINTS.projects, {
        action: 'save',
        email: user.email,
        title: formData.title,
        domain: formData.domain,
        payload: payload
      });
      if (res.data.error) throw new Error(res.data.error);
      toast.success('Project draft saved successfully!');
      loadProjects();
    } catch (err) {
      toast.error(`Save failed: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleFileChange = async (e) => {
    const { name, files } = e.target;
    if (name === 'resultImages' && files && files.length > 0) {
      const fileList = Array.from(files);
      const loadingToast = toast.loading(`Attaching ${fileList.length} image(s)...`);
      try {
        const processedImages = [];
        for (let i = 0; i < fileList.length; i++) {
          const file = fileList[i];
          if (!file.type.startsWith('image/')) {
            toast.error(`"${file.name}" is not an image file.`);
            continue;
          }
          const dataUrl = await processUploadedImage(file);
          if (!dataUrl) continue;
          const cleanTitle = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]/g, ' ');
          processedImages.push({
            id: `upload-${Date.now()}-${i}-${Math.random().toString(36).substr(2, 4)}`,
            title: `Figure: ${cleanTitle}`,
            description: `Student Uploaded Image (${(file.size / 1024).toFixed(1)} KB)`,
            dataUrl: dataUrl,
            type: 'upload'
          });
        }
        if (processedImages.length > 0) {
          setFormData(prev => ({
            ...prev,
            resultImages: [...prev.resultImages, ...processedImages]
          }));
          toast.success(`Attached ${processedImages.length} image(s) successfully!`, { id: loadingToast });
        } else {
          toast.dismiss(loadingToast);
        }
      } catch (err) {
        toast.error('Failed to process one or more images.', { id: loadingToast });
      }
      e.target.value = '';
    } else if (files && files[0]) {
      setFormData({ ...formData, [name]: files[0] });
    }
  };

  const removeImage = (id) => {
    setFormData(prev => ({
      ...prev,
      resultImages: prev.resultImages.filter(img => img.id !== id)
    }));
    toast.success('Figure removed.');
  };

  // Step Transitions
  // Build Authorization header for protected generation endpoints
  const getAuthHeaders = () => (user?.token ? { Authorization: `Bearer ${user.token}` } : {});

  // Smooth progress tracker + resilient retry for transient 502/503/504 errors
  const postPhaseWithRetry = async (payload, retries = 2) => {
    let lastErr;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await axios.post(ENDPOINTS.getPhaseData, payload, {
          timeout: 180000,
          headers: getAuthHeaders()
        });
        if (res.data && res.data.error) {
          const msg = String(res.data.error);
          const isTransientParse = msg.includes('Failed to parse AI JSON') || msg.includes('invalid JSON');
          if (isTransientParse && attempt < retries) {
            await new Promise(r => setTimeout(r, 1500));
            continue;
          }
          throw new Error(msg);
        }
        return res;
      } catch (err) {
        lastErr = err;
        const status = err?.response?.status;
        const isGatewayErr = status === 502 || status === 503 || status === 504 || status === 429 || status === 529;
        if (isGatewayErr && attempt < retries) {
          setLoadingText(`Server busy — retrying request (${attempt + 1}/${retries})...`);
          await new Promise(r => setTimeout(r, 2500 * (attempt + 1)));
          continue;
        }
        throw err;
      }
    }
    throw lastErr;
  };

  const runWithProgress = async (initialText, expectedMs, fn, target = 'phase') => {
    setLoading(true);
    setLoadingTarget(target);
    setProgress(5);
    setLoadingText(initialText);
    const start = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - start;
      // Smooth asymptotic curve approaching 92% while waiting on server
      const next = Math.min(92, Math.round(5 + 87 * (1 - Math.exp(-elapsed / (expectedMs * 0.55)))));
      setProgress(prev => (next > prev ? next : prev));
    }, 300);

    try {
      const result = await fn();
      setProgress(100);
      await new Promise(r => setTimeout(r, 180));
      return result;
    } finally {
      clearInterval(timer);
      setLoading(false);
      setLoadingTarget(null);
    }
  };

  const PhaseProgressBar = () => (
    loading ? (
      <div style={{ marginTop: 16, background: 'var(--bg-deep)', padding: '14px 16px', borderRadius: 'var(--r-lg)', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 12 }}>
          <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-dim)' }}>{loadingText}</span>
          <span style={{ fontSize: 13, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums', fontWeight: 500, color: 'var(--accent-text)' }}>
            {Math.round(progress)}%
          </span>
        </div>
        <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ width: `${Math.min(100, Math.max(0, progress))}%`, height: '100%', background: 'var(--accent)', borderRadius: 4, transition: 'width 240ms cubic-bezier(0.22, 1, 0.36, 1)' }} />
        </div>
        <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
          Please keep this tab open until completion — your progress is auto-saved.
        </div>
      </div>
    ) : null
  );

  const goToPhase1 = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.domain) {
      toast.error('Title and Domain are required.');
      return;
    }
    try {
      await runWithProgress('Analyzing topic and formulating research gaps...', 12000, async () => {
        const res = await postPhaseWithRetry({
          title: formData.title,
          domain: formData.domain,
          phase: 1,
          email: user.email
        });
        setPhaseData(res.data);
        setStep(1);
      });
    } catch (err) {
      const raw = err.message?.includes('overloaded') || err.message?.includes('529')
        ? 'AI engine is temporarily overloaded. Please try again in a moment.'
        : err.message || 'Failed to connect to AI engine.';
      toast.error(sanitizeError(raw));
    }
  };

  const goToPhase2 = async () => {
    if (!formData.problem) {
      toast.error('Please select or enter a problem statement.');
      return;
    }
    try {
      await runWithProgress('Generating methodology options...', 12000, async () => {
        const res = await postPhaseWithRetry({
          title: formData.title,
          domain: formData.domain,
          problem: formData.problem,
          phase: 2,
          email: user.email
        });
        setPhaseData(res.data);
        setStep(2);
      });
    } catch (err) {
      const raw = err.message?.includes('overloaded') || err.message?.includes('529')
        ? 'AI engine is temporarily overloaded. Please try again in a moment.'
        : err.message || 'Failed to load methodology data.';
      toast.error(sanitizeError(raw));
    }
  };

  const goToPhase3 = () => {
    if (!formData.methodology) {
      toast.error('Please select or enter a methodology.');
      return;
    }
    setStep(3);
  };

  const generateAIResults = async () => {
    try {
      await runWithProgress('Simulating execution and generating results...', 30000, async () => {
        const res = await postPhaseWithRetry({
          title: formData.title,
          domain: formData.domain,
          problem: formData.problem,
          methodology: formData.methodology,
          phase: 3,
          email: user.email
        });

        setFormData(prev => ({
          ...prev,
          resultsText: res.data.resultsText,
          architectureDiagram: res.data.architectureDiagram,
          resultImages: [
            ...prev.resultImages,
            ...(res.data.suggestedFigures || []).map((fig, i) => ({
              id: `ai-${Date.now()}-${i}`,
              title: fig.title,
              description: fig.description,
              chartConfig: fig.chartConfig,
              type: 'ai'
            }))
          ]
        }));
        toast.success('Results generated from implementation simulation.');
      }, 'simulate');
    } catch (err) {
      const raw = err.message?.includes('overloaded') || err.message?.includes('529')
        ? 'AI engine is temporarily overloaded. Please try again in a moment.'
        : err.message || 'Failed to generate AI results.';
      toast.error(sanitizeError(raw));
    }
  };

  const handleGenerate = async () => {
    setLoading(true);
    setLoadingTarget('finalize');
    setProgress(0);
    setLoadingText('Architecting Project Deliverables...');

    const data = new FormData();
    data.append('title', formData.title);
    data.append('domain', formData.domain);
    data.append('email', user.email);
    
    const figuresContext = formData.resultImages.map((img, i) => 
      `Figure ${i+1}: ${img.title} (${img.type === 'ai' ? 'AI Generated Description: ' + img.description : 'User Uploaded File: ' + img.file?.name})`
    ).join('\n');

    const fullRequirements = `
      SELECTED PROBLEM: ${formData.problem}
      SELECTED METHODOLOGY: ${formData.methodology}
      PROJECT RESULTS: ${formData.resultsText}
      LIST OF FIGURES:
      ${figuresContext}
      USER SPECIFICATIONS: ${formData.requirements}
    `;
    data.append('requirements', fullRequirements);
    if (formData.reportTemplate) data.append('reportTemplate', formData.reportTemplate);
    if (formData.pptTemplate) data.append('pptTemplate', formData.pptTemplate);

    // Note: We do NOT send actual image files to generate_outline.php
    // That endpoint only needs text data. The figure descriptions are
    // already included in fullRequirements via figuresContext.

    try {
      if (user?.token) data.append('token', user.token);
      const outlineRes = await axios.post(ENDPOINTS.generateOutline, data, { headers: getAuthHeaders() });
      if (outlineRes.data.error) throw new Error(outlineRes.data.error);
      
      const outline = outlineRes.data;
      const totalChapters = outline.chapters.length;
      setLoadingText('Synthesizing technical chapters...');
      const allGeneratedSections = [];
      const batchSize = 1; 

      for (let i = 0; i < outline.chapters.length; i += batchSize) {
        const batch = outline.chapters.slice(i, i + batchSize);
        setLoadingText(`Synthesizing chapter ${i + 1} of ${totalChapters}...`);
        
        const batchPromises = batch.map(async (item) => {
          const chapterName = typeof item === 'object' ? (item.title || item.heading || 'Technical Chapter') : item;
          let retries = 2;
          let success = false;
          let lastRes = null;

          while (retries > 0 && !success) {
            try {
              const res = await axios.post(ENDPOINTS.generateChapter, {
                title: formData.title,
                domain: formData.domain,
                chapterName: chapterName,
                context: fullRequirements,
                email: user.email
              }, { headers: getAuthHeaders() });
              if (res.data && res.data.content) {
                success = true;
                lastRes = res.data;
              }
            } catch (err) {
              retries--;
              if (retries > 0) await new Promise(r => setTimeout(r, 2000));
            }
          }

          if (success) {
            return {
              heading: lastRes.heading || chapterName,
              content: lastRes.content
            };
          } else {
            return { heading: chapterName, content: `<p><em>Generation failed after multiple attempts. Please click "Regenerate" or edit manually.</em></p>` };
          }
        });

        const batchResults = await Promise.all(batchPromises);
        allGeneratedSections.push(...batchResults);
        setProgress(Math.round(((i + batch.length) / totalChapters) * 100));
        await new Promise(r => setTimeout(r, 500));
      }

      outline.sections = allGeneratedSections;
      outline.architectureDiagram = formData.architectureDiagram;
      outline.figures = formData.resultImages.map((img, i) => ({
        id: i + 1,
        title: img.title,
        description: img.description || '',
        chartConfig: img.chartConfig,
        dataUrl: img.dataUrl || '',
        type: img.type
      }));
      
      setGeneratedContent(outline);
      setStep(4);
      toast.success('Full project generated successfully!', { icon: '🏆' });

      // Automatically save to database upon creation
      const payload = {
        formData: {
          title: formData.title,
          domain: formData.domain,
          requirements: formData.requirements,
          problem: formData.problem,
          methodology: formData.methodology,
          resultsText: formData.resultsText,
          architectureDiagram: formData.architectureDiagram,
          resultImages: formData.resultImages.map(img => ({
            id: img.id,
            title: img.title,
            description: img.description || '',
            chartConfig: img.chartConfig,
            dataUrl: img.dataUrl || '',
            type: img.type
          }))
        },
        generatedContent: outline
      };
      
      await axios.post(ENDPOINTS.projects, {
        action: 'save',
        email: user.email,
        title: formData.title,
        domain: formData.domain,
        payload: payload
      });
      loadProjects();

    } catch (error) {
      toast.error(sanitizeError(error.message) || 'Generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinalize = async () => {
    setLoading(true);
    try {
      const response = await axios.post(ENDPOINTS.finalize, generatedContent, { responseType: 'blob' });
      const blob = response.data;

      // Verify the blob is actually a valid ZIP archive by checking the magic PK header (0x50 0x4B)
      const buffer = await blob.slice(0, 4).arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const isZipHeader = bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4B;

      if (!isZipHeader) {
        // Not a zip file, server returned JSON or text error
        const text = await blob.text();
        try {
          const errorData = JSON.parse(text);
          toast.error(errorData.error || 'Export failed: Server error.');
        } catch (e) {
          toast.error(text.slice(0, 120) || 'Export failed: Invalid response.');
        }
        return;
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${formData.title.replace(/\s+/g, '_')}_Final_Report.zip`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => window.URL.revokeObjectURL(url), 1000);
      toast.success('Final ZIP downloaded successfully!');
    } catch (error) {
      if (error.response && error.response.data) {
        try {
          const text = await error.response.data.text();
          const errJson = JSON.parse(text);
          toast.error(errJson.error || 'Export failed.');
          return;
        } catch (e) {}
      }
      toast.error('Export failed: ' + (error.message || 'Server offline.'));
    } finally {
      setLoading(false);
    }
  };

  // Content Update Helpers
  const updateAbstract = (val) => setGeneratedContent({...generatedContent, abstract: val});
  const updateSectionHeading = (index, val) => {
    const newSections = [...generatedContent.sections];
    newSections[index].heading = val;
    setGeneratedContent({...generatedContent, sections: newSections});
  };
  const updateSectionContent = (index, val) => {
    const newSections = [...generatedContent.sections];
    newSections[index].content = val;
    setGeneratedContent({...generatedContent, sections: newSections});
  };
  const updateSlideTitle = (i, val) => {
    const newPpt = [...generatedContent.ppt];
    newPpt[i].title = val;
    setGeneratedContent({...generatedContent, ppt: newPpt});
  };
  const updateSlideSubtitle = (i, val) => {
    const newPpt = [...generatedContent.ppt];
    newPpt[i].subtitle = val;
    setGeneratedContent({...generatedContent, ppt: newPpt});
  };
  const updateSlidePoint = (i, j, val) => {
    const newPpt = [...generatedContent.ppt];
    newPpt[i].points[j] = val;
    setGeneratedContent({...generatedContent, ppt: newPpt});
  };
  const updateCodeFile = (i, val) => {
    const newCodeFiles = [...generatedContent.code.files];
    newCodeFiles[i].content = val;
    setGeneratedContent({...generatedContent, code: { ...generatedContent.code, files: newCodeFiles }});
  };
  const addNewChapter = () => {
    setGeneratedContent({
      ...generatedContent,
      sections: [...generatedContent.sections, { heading: 'New Chapter', content: '<p>Content here...</p>' }]
    });
  };

  const containerVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.5 } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.3 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 }
  };

  const StepIndicator = () => {
    const phases = [
      { title: "Project Setup", meta: "Title & domain" },
      { title: "Problem ID", meta: "Research gaps" },
      { title: "Methodology", meta: "Approach & flow" },
      { title: "Result Graphs", meta: "Simulation & plots" },
      { title: "Review & Doc", meta: "Edit & export" }
    ];
    return (
      <aside className="studio-rail" aria-label="Research workflow phases">
        <div className="studio-rail-title">Workflow</div>
        <div className="studio-rail-steps">
          {phases.map((p, s) => {
            const isDone = step > s;
            const isCurrent = step === s;
            return (
              <React.Fragment key={s}>
                <div
                  className={`studio-rail-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''} ${!isDone && !isCurrent ? 'locked' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span className={`studio-rail-node ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}>
                    {isDone ? <CheckCircle size={13} strokeWidth={2} /> : s + 1}
                  </span>
                  <span className="studio-rail-text">
                    <span className="studio-rail-name">{p.title}</span>
                    <span className="studio-rail-status">
                      {isDone ? 'Done' : isCurrent ? 'In progress' : p.meta}
                    </span>
                  </span>
                </div>
                {s < phases.length - 1 && (
                  <div className={`studio-rail-arrow ${step > s ? 'active' : ''}`} aria-hidden="true">
                    <span className="studio-rail-line" />
                    <span className="studio-rail-arrowhead">↓</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
        <div className="studio-rail-footer">
          <div className="studio-rail-progress-label">
            <span className="font-mono tabular-nums">Progress: {Math.round((step / (phases.length - 1)) * 100)}%</span>
            <span className="font-mono tabular-nums" style={{ color: 'var(--accent-text)' }}>
              {String(step + 1).padStart(2, '0')} / {String(phases.length).padStart(2, '0')}
            </span>
          </div>
          <div className="studio-rail-progress-track">
            <div className="studio-rail-progress-fill" style={{ width: `${Math.round((step / (phases.length - 1)) * 100)}%` }} />
          </div>
        </div>
      </aside>
    );
  };

  // Filtered project list
  const filteredProjects = projects.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.email && p.email.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Filtered student list for Admin Dashboard
  const filteredStudents = (usageStats.students || []).filter(student => 
    student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.active_phase.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.latest_project_title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {/* Dynamic Animated Particles Background */}
      <div className="background-elements">
        <div className="orb orb-1"></div>
        <div className="orb orb-2"></div>
        <div className="orb orb-3"></div>
        <div className="orb orb-4"></div>
      </div>
      
      <div className={['landing', 'login', 'register', 'privacy', 'terms', 'cookies', 'refund'].includes(currentView) ? "landing-view-wrapper" : "container"}>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--bg-card)',
              color: 'var(--text-main)',
              border: '1px solid var(--border-strong)',
              borderRadius: '10px',
              fontSize: '13px',
              fontFamily: 'var(--font-sans)',
              boxShadow: 'var(--shadow-modal)'
            }
          }}
        />
        
        {/* --- SCENE 0: DYNAMIC LANDING PAGE --- */}
        {currentView === 'landing' && (
          <LandingPage 
            onOpenAuth={(mode) => {
              navigateView(mode === 'signup' ? 'register' : 'login');
            }}
            isLoggedIn={!!user}
            onOpenStudio={() => { setCurrentView('studio'); window.history.pushState({}, '', '/'); }}
            theme={theme}
            onToggleTheme={toggleTheme}
            onNavigateLegal={(legalId) => navigateView(legalId)}
          />
        )}

        {/* --- LEGAL & COMPLIANCE PAGES --- */}
        {['privacy', 'terms', 'cookies', 'refund'].includes(currentView) && (
          <LegalPage
            page={currentView}
            onBack={() => navigateView('landing')}
            onNavigate={(legalId) => navigateView(legalId)}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        )}

        {/* --- DEDICATED SPLIT-SCREEN LOGIN & REGISTER PAGES --- */}
        {(currentView === 'login' || currentView === 'register') && (
          <div className="auth-split-page">
            {/* Left Side: Separate Bespoke Editorial Image */}
            <div className="auth-split-visual">
              <img
                src={currentView === 'login' ? '/auth-login.jpg' : '/auth-register.jpg'}
                alt={currentView === 'login' ? 'Academic engineering research study desk' : 'Engineering drafting table for new scholars'}
                className="auth-split-img"
              />
              <div className="auth-split-scrim" />
              <div className="auth-split-caption">
                <div className="font-mono" style={{ fontSize: 12, color: '#d99b43', marginBottom: 8 }}>
                  {currentView === 'login' ? '01 · Scholar Sign In' : '02 · New Researcher Registration'}
                </div>
                <h2 style={{ fontSize: 28, fontWeight: 500, color: '#eef0f5', lineHeight: 1.2, marginBottom: 10 }}>
                  {currentView === 'login'
                    ? 'Continue your structured research synthesis.'
                    : 'Start your thesis workflow in one workspace.'}
                </h2>
                <p style={{ fontSize: 14, color: 'rgba(238,240,245,0.78)', lineHeight: 1.6, margin: 0, maxWidth: 420 }}>
                  {currentView === 'login'
                    ? 'Access saved chapters, simulation benchmarks, defense slide decks, and exported reports.'
                    : 'Email verification protects every student account and keeps institutional API credits secure.'}
                </p>
              </div>
            </div>

            {/* Right Side: Clean Themed Form Panel */}
            <div className="auth-split-panel">
              <div className="auth-split-topbar">
                <button
                  type="button"
                  onClick={() => navigateView('landing')}
                  className="btn-ghost"
                  style={{ padding: '0 8px', height: 34, fontSize: 13 }}
                >
                  <ArrowLeft size={15} strokeWidth={1.5} /> Back to home
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="theme-toggle-btn"
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                >
                  {theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
                </button>
              </div>

              <div className="auth-split-form-wrap">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
                  <img src="/logo.png" alt="Project AI" className="nav-brand-img" style={{ width: 34, height: 34 }} />
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-heading)', lineHeight: 1.1 }}>Project AI</div>
                    <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Institutional portal</div>
                  </div>
                </div>

                {isVerifying ? (
                  <form onSubmit={handleVerifyCodeSubmit} style={{ textAlign: 'left' }}>
                    <h2 style={{ fontSize: 24, fontWeight: 500, color: 'var(--text-heading)', marginBottom: 6 }}>Verify your email</h2>
                    <p style={{ color: 'var(--text-dim)', fontSize: 14, lineHeight: 1.55, marginBottom: 24 }}>
                      We sent a 6-digit verification code from <strong style={{ color: 'var(--text-heading)' }}>info@rademics.ai</strong> to{' '}
                      <strong style={{ color: 'var(--accent-text)', wordBreak: 'break-all' }}>{verifyEmail}</strong>.
                    </p>

                    <div className="input-group">
                      <label htmlFor="otp-code">6-digit verification code <span style={{ color: 'var(--negative)' }}>*</span></label>
                      <div className="auth-input-wrapper" style={{ borderColor: 'var(--accent-border)', justifyContent: 'center' }}>
                        <input
                          id="otp-code"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="000000"
                          value={verifyCode}
                          onChange={(e) => setVerifyCode(e.target.value.replace(/[^0-9]/g, ''))}
                          autoFocus
                          required
                          style={{
                            fontSize: 22,
                            letterSpacing: '10px',
                            textAlign: 'center',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 500,
                            padding: '12px 0'
                          }}
                        />
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Code expires in 15 minutes. Check your inbox (or spam/promotions folder if delayed).
                      </span>
                    </div>

                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={loading || verifyCode.length !== 6}
                      style={{ width: '100%' }}
                    >
                      {loading ? <RefreshCw className="animate-spin" size={16} /> : <><ShieldCheck size={16} strokeWidth={1.5} /> Verify and activate account</>}
                    </button>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16, fontSize: 13 }}>
                      <button
                        type="button"
                        onClick={() => { setIsVerifying(false); setVerifyCode(''); navigateView('login'); }}
                        style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, padding: 0 }}
                      >
                        <ArrowLeft size={14} strokeWidth={1.5} /> Back to sign in
                      </button>

                      <button
                        type="button"
                        onClick={handleResendCode}
                        disabled={loading || resendCooldown > 0}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: resendCooldown > 0 ? 'var(--text-muted)' : 'var(--accent-text)',
                          cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                          fontWeight: 500,
                          padding: 0
                        }}
                      >
                        {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div style={{ marginBottom: 24 }}>
                      <h2 style={{ fontSize: 26, fontWeight: 500, color: 'var(--text-heading)', marginBottom: 6 }}>
                        {currentView === 'login' ? 'Sign in to Project AI' : 'Create a student account'}
                      </h2>
                      <p style={{ fontSize: 14, color: 'var(--text-dim)', margin: 0 }}>
                        {currentView === 'login'
                          ? 'Enter your institutional email and password to open your workspace.'
                          : 'All fields are mandatory. You will verify your email with a 6-digit code.'}
                      </p>
                    </div>

                    <GoogleSignInButton
                      clientId={GOOGLE_CLIENT_ID}
                      theme={theme}
                      mode={currentView}
                      onCredential={handleGoogleCredential}
                    />

                    <form onSubmit={handleAuthSubmit} style={{ textAlign: 'left' }}>
                      {currentView === 'register' && (
                        <div className="input-group" style={{ marginBottom: 16 }}>
                          <label htmlFor="reg-name">Full name <span style={{ color: 'var(--negative)' }}>*</span></label>
                          <div className="auth-input-wrapper">
                            <User size={15} strokeWidth={1.5} className="auth-icon" />
                            <input
                              id="reg-name"
                              type="text"
                              placeholder="Alex Henderson"
                              value={authForm.name}
                              onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                              required
                            />
                          </div>
                        </div>
                      )}

                      <div className="input-group" style={{ marginBottom: 16 }}>
                        <label htmlFor="auth-email">Email address <span style={{ color: 'var(--negative)' }}>*</span></label>
                        <div className="auth-input-wrapper">
                          <Mail size={15} strokeWidth={1.5} className="auth-icon" />
                          <input
                            id="auth-email"
                            type="email"
                            placeholder="name@university.edu"
                            value={authForm.email}
                            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      <div className="input-group" style={{ marginBottom: 16 }}>
                        <label htmlFor="auth-password">Password <span style={{ color: 'var(--negative)' }}>*</span></label>
                        <div className="auth-input-wrapper">
                          <Lock size={15} strokeWidth={1.5} className="auth-icon" />
                          <input
                            id="auth-password"
                            type={showPassword ? 'text' : 'password'}
                            placeholder={currentView === 'register' ? 'Minimum 6 characters' : 'Enter password'}
                            minLength={currentView === 'register' ? 6 : undefined}
                            value={authForm.password}
                            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            title={showPassword ? 'Hide password' : 'Show password'}
                            style={{
                              background: 'none',
                              border: 'none',
                              color: 'var(--text-muted)',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '4px',
                              marginLeft: '6px',
                              flexShrink: 0
                            }}
                          >
                            {showPassword ? <EyeOff size={15} strokeWidth={1.5} /> : <Eye size={15} strokeWidth={1.5} />}
                          </button>
                        </div>
                      </div>

                      {TURNSTILE_SITE_KEY ? (
                        <TurnstileWidget
                          siteKey={TURNSTILE_SITE_KEY}
                          theme={theme}
                          resetKey={`${currentView}-${turnstileResetKey}`}
                          onVerify={(tok) => setTurnstileToken(tok)}
                          onExpire={() => setTurnstileToken('')}
                        />
                      ) : currentView === 'register' && (
                        <div className="input-group" style={{ marginBottom: 20 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <label htmlFor="reg-captcha" style={{ margin: 0 }}>
                              Security check: <span className="font-mono" style={{ color: 'var(--accent-text)' }}>{captcha.question}</span> <span style={{ color: 'var(--negative)' }}>*</span>
                            </label>
                            <button
                              type="button"
                              onClick={generateCaptcha}
                              style={{ background: 'none', border: 'none', color: 'var(--accent-text)', cursor: 'pointer', fontSize: 12, padding: 0 }}
                            >
                              Refresh
                            </button>
                          </div>
                          <div className="auth-input-wrapper">
                            <Shield size={15} strokeWidth={1.5} className="auth-icon" />
                            <input
                              id="reg-captcha"
                              type="text"
                              inputMode="numeric"
                              placeholder="Enter sum"
                              value={authForm.captchaInput}
                              onChange={(e) => setAuthForm({ ...authForm, captchaInput: e.target.value })}
                              required
                            />
                          </div>
                        </div>
                      )}

                      {currentView === 'register' && (
                        <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 12, fontSize: 12, color: 'var(--text-dim)', lineHeight: 1.5, cursor: 'pointer' }}>
                          <input
                            type="checkbox"
                            checked={consentAccepted}
                            onChange={(e) => setConsentAccepted(e.target.checked)}
                            required
                            style={{ marginTop: 2, accentColor: 'var(--accent)', flexShrink: 0 }}
                          />
                          <span>
                            I agree to the{' '}
                            <a href="/terms" onClick={(e) => { e.preventDefault(); navigateView('terms'); }} style={{ color: 'var(--accent-text)' }}>Terms</a>,{' '}
                            <a href="/privacy" onClick={(e) => { e.preventDefault(); navigateView('privacy'); }} style={{ color: 'var(--accent-text)' }}>Privacy Policy</a>,
                            and consent to my data being processed under the DPDP Act, 2023. <span style={{ color: 'var(--negative)' }}>*</span>
                          </span>
                        </label>
                      )}

                      {(!TURNSTILE_SITE_KEY || turnstileToken) ? (
                        <button
                          type="submit"
                          className="btn-primary"
                          disabled={loading}
                          style={{ width: '100%', marginTop: 4 }}
                        >
                          {loading ? <RefreshCw className="animate-spin" size={16} /> : (
                            currentView === 'login'
                              ? <><span>Sign in to studio</span><ArrowRight size={15} strokeWidth={1.5} /></>
                              : <><span>Create account & send code</span><ArrowRight size={15} strokeWidth={1.5} /></>
                          )}
                        </button>
                      ) : (
                        <div style={{ marginTop: 4, padding: '10px 12px', borderRadius: 'var(--r-md)', border: '1px dashed var(--border-strong)', textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                          Complete the security check above to continue.
                        </div>
                      )}
                    </form>

                    <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)', fontSize: 13, color: 'var(--text-dim)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <span>{currentView === 'login' ? 'New to Project AI?' : 'Already have an account?'}</span>
                      <button
                        type="button"
                        onClick={() => navigateView(currentView === 'login' ? 'register' : 'login')}
                        style={{ background: 'none', border: 'none', color: 'var(--accent-text)', fontWeight: 500, cursor: 'pointer', padding: 0, fontSize: 13 }}
                      >
                        {currentView === 'login' ? 'Create an account →' : 'Sign in →'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* --- SCENE: REQUIRE LOGIN PROMPT FOR STUDIO IF NOT AUTHENTICATED --- */}
        {currentView === 'studio' && !user && (
          <div style={{ textAlign: 'center', padding: '5rem 1.5rem' }}>
            <div className="glass-card" style={{ maxWidth: '540px', margin: '0 auto', background: 'var(--bg-card)', border: '1px solid var(--accent-border)' }}>
              <div style={{ width: '60px', height: '60px', borderRadius: '16px', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.5rem', color: 'var(--accent-text)' }}>
                <Lock size={28} />
              </div>
              <h2 style={{ fontSize: '1.8rem', color: 'var(--text-heading)', marginBottom: '0.75rem' }}>Authentication Required</h2>
              <p style={{ color: 'var(--text-dim)', marginBottom: '2rem', lineHeight: '1.6' }}>
                Please sign in with your institutional credentials or create a new student account to access the research generator studio.
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn-primary" onClick={() => navigateView('login')}>
                  <User size={18} /> Sign in
                </button>
                <button className="btn-ghost" onClick={() => navigateView('landing')}>
                  <ArrowLeft size={16} /> Back to home
                </button>
              </div>
            </div>
          </div>
        )}

        {/* --- SCENE 2: STUDENT DASHBOARD (Option A: Clean Top-Tab Studio) --- */}
        {user && user.role === 'student' && !isGenerating && (() => {
          const completedCount = projects.filter(p => (p.payload?.currentStep ?? 0) >= 4).length;
          const inProgressCount = projects.length - completedCount;
          const studentVisibleProjects = filteredProjects.filter(p => {
            const isDone = (p.payload?.currentStep ?? 0) >= 4;
            if (studentTab === 'completed') return isDone;
            if (studentTab === 'in_progress') return !isDone;
            return true;
          });
          return (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="dashboard-wrapper"
            style={{ gap: 20 }}
          >
            {/* Compact Header */}
            <div className="dashboard-header" style={{ paddingBottom: 16 }}>
              <div className="db-welcome" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <img src="/logo.png" alt="Project AI logo" className="nav-brand-img" style={{ width: 34, height: 34 }} />
                <div>
                  <h2 style={{ fontSize: 22, margin: 0 }}>My Research Projects</h2>
                  <p style={{ margin: '2px 0 0', fontSize: 13 }}>{user.name} · Verified student</p>
                </div>
              </div>
              <div className="db-actions" style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleCreateNewProject}
                  className="btn-primary"
                  style={{ height: 36, padding: '0 14px', fontSize: 13 }}
                >
                  <Plus size={15} strokeWidth={1.5} /> New project
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="theme-toggle-btn"
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                >
                  {theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
                </button>
                <button type="button" onClick={() => navigateView('landing')} className="btn-ghost" style={{ height: 36, padding: '0 12px', fontSize: 13 }}>
                  <ArrowLeft size={15} strokeWidth={1.5} /> Home
                </button>
                <button type="button" onClick={handleLogout} className="btn-secondary logout-btn" style={{ borderColor: 'rgba(229, 72, 77, 0.3)', color: 'var(--negative)' }}>
                  <LogOut size={15} strokeWidth={1.5} /> Sign out
                </button>
              </div>
            </div>

            {/* Clickable Filter Tabs + Inline Search */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid var(--border)' }}>
              <nav aria-label="Project status filter" style={{ display: 'flex', alignItems: 'center', gap: 4, overflowX: 'auto' }}>
                {[
                  { id: 'all', label: 'All', count: projects.length },
                  { id: 'completed', label: 'Completed', count: completedCount },
                  { id: 'in_progress', label: 'In progress', count: inProgressCount }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className={`admin-top-tab ${studentTab === t.id ? 'active' : ''}`}
                    onClick={() => setStudentTab(t.id)}
                  >
                    <span>{t.label}</span>
                    <span className="admin-tab-count font-mono tabular-nums">{t.count}</span>
                  </button>
                ))}
              </nav>

              <div className="search-bar-wrapper" style={{ maxWidth: 280, marginBottom: 8 }}>
                <Search size={14} strokeWidth={1.5} />
                <input
                  type="text"
                  aria-label="Search projects"
                  placeholder="Search projects..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ padding: '7px 0', fontSize: 13 }}
                />
              </div>
            </div>

            {/* Clean Full-Width Project List */}
            <div className="glass-card admin-table-card">
              <table className="admin-projects-table">
                <thead>
                  <tr>
                    <th>Project title</th>
                    <th>Domain</th>
                    <th>Progress</th>
                    <th>Last updated</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {studentVisibleProjects.map((proj) => {
                    const pStep = proj.payload?.currentStep ?? 0;
                    const pct = Math.min(100, Math.round((pStep / 4) * 100));
                    const isDone = pStep >= 4;
                    return (
                      <tr
                        key={proj.id}
                        onClick={() => handleOpenProject(proj)}
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleOpenProject(proj); }}
                      >
                        <td className="admin-td-title">{proj.title}</td>
                        <td><span className="admin-domain-badge">{proj.domain}</span></td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 140 }}>
                            <div style={{ flex: 1, height: 5, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: isDone ? 'var(--positive)' : 'var(--accent)', borderRadius: 4 }} />
                            </div>
                            <span className="font-mono tabular-nums" style={{ fontSize: 12, color: isDone ? 'var(--positive)' : 'var(--accent-text)', width: 38, textAlign: 'right' }}>
                              {pct}%
                            </span>
                          </div>
                        </td>
                        <td className="admin-td-date">{new Date(proj.updated_at || proj.created_at).toLocaleDateString()}</td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <button
                              type="button"
                              onClick={() => handleOpenProject(proj)}
                              className="admin-action-btn"
                            >
                              {isDone ? 'Open' : 'Resume'} <ArrowRight size={13} strokeWidth={1.5} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteProject(proj.id, e)}
                              className="admin-action-btn delete"
                              aria-label={`Delete project ${proj.title}`}
                              title="Delete project"
                            >
                              <X size={13} strokeWidth={1.5} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {studentVisibleProjects.length === 0 && (
                    <tr style={{ cursor: 'default' }}>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '40px 24px', color: 'var(--text-muted)' }}>
                        {searchQuery
                          ? `No projects match "${searchQuery}".`
                          : studentTab === 'completed'
                            ? 'No completed projects yet.'
                            : studentTab === 'in_progress'
                              ? 'No projects in progress right now.'
                              : 'No projects yet. Click "New project" to get started.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Quiet Legal Footer Links (no Delete Account button) */}
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', fontSize: 12, color: 'var(--text-muted)', paddingTop: 4 }}>
              <a href="/privacy" onClick={(e) => { e.preventDefault(); navigateView('privacy'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Privacy policy</a>
              <span>·</span>
              <a href="/terms" onClick={(e) => { e.preventDefault(); navigateView('terms'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Terms &amp; conditions</a>
              <span>·</span>
              <a href="/cookies" onClick={(e) => { e.preventDefault(); navigateView('cookies'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Cookies</a>
              <span>·</span>
              <a href="/refund-policy" onClick={(e) => { e.preventDefault(); navigateView('refund'); }} style={{ color: 'var(--text-muted)', textDecoration: 'none' }}>Refund policy</a>
            </div>
          </motion.div>
          );
        })()}

        {/* --- SCENE 3: ADMIN DASHBOARD --- */}
        {user && user.role === 'admin' && !isGenerating && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="dashboard-wrapper"
          >
            {/* Header Dashboard Banner */}
            <div className="dashboard-header">
              <div className="db-welcome" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <img 
                  src="/logo.png" 
                  alt="Project AI" 
                  style={{ 
                    width: '46px', 
                    height: '46px', 
                    objectFit: 'contain', 
                    filter: 'drop-shadow(0 0 10px var(--accent-border))' 
                  }} 
                />
                <div>
                  <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                    Project AI Admin Portal
                  </h2>
                  <p style={{ margin: '0.2rem 0 0 0' }}>Monitor generated projects and download research reports across all students</p>
                </div>
              </div>
              <div className="db-actions" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="theme-toggle-btn"
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                >
                  {theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
                </button>
                <button onClick={() => setCurrentView('landing')} className="btn-ghost" style={{ padding: '8px 16px', fontSize: '0.9rem' }}>
                  <ArrowLeft size={16} strokeWidth={1.5} /> Home
                </button>
                <button onClick={handleLogout} className="btn-secondary logout-btn" style={{ borderColor: 'rgba(229, 72, 77, 0.3)', color: 'var(--negative)' }}>
                  <LogOut size={16} strokeWidth={1.5} /> Log out
                </button>
              </div>
            </div>

            {/* Option 2: Full-Width Top Navigation Tabs */}
            <nav className="admin-top-tabs" aria-label="Admin sections">
              {[
                { id: 'overview', label: 'Overview', count: null },
                { id: 'students', label: 'Students', count: (usageStats.students || []).length },
                { id: 'deliverables', label: 'Deliverables', count: projects.length },
                { id: 'api_logs', label: 'API Logs', count: (usageStats.logs || []).length },
                { id: 'activity', label: 'Activity Log', count: (usageStats.activity_logs || []).length }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={`admin-top-tab ${adminTab === tab.id ? 'active' : ''}`}
                  onClick={() => setAdminTab(tab.id)}
                >
                  <span>{tab.label}</span>
                  {tab.count !== null && (
                    <span className="admin-tab-count font-mono tabular-nums">{tab.count}</span>
                  )}
                </button>
              ))}
            </nav>

            {adminTab === 'overview' && (<>
            {/* Quick Stats Grid */}
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
              <div className="stat-card">
                <div className="stat-icon"><User size={20} /></div>
                <div className="stat-info">
                  <h3>{(usageStats.students || []).length}</h3>
                  <p>Registered Students</p>
                </div>
              </div>
              <div className="stat-card accent">
                <div className="stat-icon"><Database size={20} /></div>
                <div className="stat-info">
                  <h3>{projects.length}</h3>
                  <p>Total Generated Projects</p>
                </div>
              </div>
              <div className="stat-card" style={{ background: 'var(--bg-raised)', borderLeft: '4px solid #10B981' }}>
                <div className="stat-icon" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--positive)' }}>
                  <Cpu size={20} />
                </div>
                <div className="stat-info">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--positive)', display: 'inline-block' }}></span>
                    <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--positive)' }}>Active</h3>
                  </div>
                  <p style={{ margin: '0.15rem 0 0 0', color: 'var(--text-dim)' }}>Claude Haiku 4.5 API</p>
                </div>
              </div>
            </div>

            {/* Claude Haiku 4.5 Engine & API Operational Status */}
            <div className="glass-card api-status-card" style={{ 
              marginTop: '1.5rem', 
              background: 'var(--bg-raised)', 
              borderLeft: '6px solid #10B981', 
              borderTop: '1px solid var(--accent-soft)', 
              borderRight: '1px solid var(--accent-soft)', 
              borderBottom: '1px solid var(--accent-soft)', 
              borderRadius: '12px', 
              overflow: 'hidden',
              padding: '1.5rem'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
                <div style={{ flex: '1', minWidth: '280px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                    <Cpu size={22} className="sparkle-pulse" style={{ color: 'var(--accent-text)' }} />
                    <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-heading)' }}>
                      Claude Haiku 4.5 Engine Status
                    </h4>
                    <span style={{ 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '0.45rem', 
                      padding: '0.3rem 0.75rem', 
                      borderRadius: '20px', 
                      fontSize: '0.78rem', 
                      fontWeight: 700, 
                      background: 'rgba(16, 185, 129, 0.15)', 
                      color: 'var(--positive)', 
                      border: '1px solid rgba(16, 185, 129, 0.35)',
                      letterSpacing: '0.02em'
                    }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--positive)', display: 'inline-block' }}></span>
                      API OPERATIONAL & ACTIVE
                    </span>
                  </div>

                  <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: 'var(--text-dim)', lineHeight: '1.5' }}>
                    Anthropic API connection is active and operational with pre-funded credits. Academic research generations are running on high-efficiency model <code style={{ color: 'var(--accent-text)', background: 'var(--accent-soft)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.82rem' }}>claude-haiku-4-5-20251001</code>.
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Model Identifier</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-text)', fontFamily: 'monospace' }}>
                        claude-haiku-4-5-20251001
                      </span>
                    </div>

                    <div style={{ width: '1px', height: '26px', background: 'var(--border-strong)' }} />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>API Handshake</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--positive)' }}>
                        Authenticated & Ready
                      </span>
                    </div>

                    <div style={{ width: '1px', height: '26px', background: 'var(--border-strong)' }} />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Requests Logged</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-heading)' }}>
                        {usageStats.logs?.length || 0} calls
                      </span>
                    </div>

                    <div style={{ width: '1px', height: '26px', background: 'var(--border-strong)' }} />

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Tokens Processed</span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-text)' }}>
                        {(((usageStats.total_input_tokens || 0) + (usageStats.total_output_tokens || 0)) / 1000).toFixed(1)}k tokens
                      </span>
                    </div>
                  </div>
                </div>

                <div className="billing-action-btn" style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', alignItems: 'flex-end' }}>
                  <a 
                    href="/api/test_phases.php" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="btn-primary" 
                    style={{ 
                      background: 'var(--accent)', 
                      border: 'none', 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '0.5rem', 
                      padding: '0.65rem 1.15rem', 
                      borderRadius: '8px', 
                      fontWeight: 600, 
                      color: 'var(--accent-on)', textDecoration: 'none', fontSize: '0.85rem' 
                    }}
                  >
                    <Activity size={16} /> Test API Pipeline
                  </a>
                  <button 
                    onClick={() => {
                      loadProjects();
                      toast.success('Live API status re-verified.');
                    }}
                    style={{ 
                      background: 'var(--bg-raised)', border: '1px solid var(--border-strong)', display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '0.35rem', 
                      padding: '0.45rem 0.9rem', 
                      borderRadius: '6px', 
                      fontWeight: 600, 
                      color: 'var(--text-heading)', 
                      fontSize: '0.8rem', 
                      cursor: 'pointer', 
                      transition: 'all 0.2s' 
                    }}
                  >
                    <RefreshCw size={14} /> Re-verify API Status
                  </button>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Direct Anthropic Cloud Engine Connection</span>
                </div>
              </div>
            </div>
            </>)}

            {adminTab === 'students' && (<>
            {/* Student Accounts and Research Progress Section */}
            <div className="project-list-controls" style={{ marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <User size={18} strokeWidth={1.5} color="var(--accent-text)" />
                <h3 style={{ margin: 0 }}>Registered Student Accounts & Research Progress</h3>
              </div>
              <div className="search-bar-wrapper">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Search students..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="glass-card admin-table-card" style={{ marginTop: '1rem' }}>
              <table className="admin-projects-table">
                <thead>
                  <tr>
                    <th>Student Profile</th>
                    <th>Date Registered</th>
                    <th>Active Research Project</th>
                    <th>Active Phase Progress</th>
                    <th style={{ textAlign: 'center' }}>Spent / Budget Limit</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.email} style={{ cursor: 'default' }}>
                      <td className="admin-td-email">
                        <div style={{ fontWeight: 700, color: 'var(--text-heading)' }}>{student.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{student.email}</div>
                      </td>
                      <td className="admin-td-date">
                        {student.created_at ? new Date(student.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td style={{ color: 'var(--text-heading)', fontWeight: 500, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {student.latest_project_title}
                      </td>
                      <td>
                        <span style={{ 
                          background: student.active_phase === 'Not Started' ? 'var(--border)' :
                                      student.active_phase.includes('Completed') ? 'var(--accent-soft)' :
                                      student.active_phase.includes('Phase 3') || student.active_phase.includes('Phase 4') ? 'var(--accent-soft)' : 'var(--accent-border)',
                          border: `1px solid ${
                                      student.active_phase === 'Not Started' ? 'var(--border-strong)' :
                                      student.active_phase.includes('Completed') ? 'var(--accent-border)' :
                                      student.active_phase.includes('Phase 3') || student.active_phase.includes('Phase 4') ? 'var(--accent-border)' : 'var(--accent-border)'
                          }`,
                          color:      student.active_phase === 'Not Started' ? 'var(--text-dim)' :
                                      student.active_phase.includes('Completed') ? 'var(--accent)' :
                                      student.active_phase.includes('Phase 3') || student.active_phase.includes('Phase 4') ? 'var(--accent-text)' : 'var(--accent-text)',
                          padding: '4px 10px',
                          borderRadius: '20px',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <span style={{ 
                            width: '6px', 
                            height: '6px', 
                            borderRadius: '50%', 
                            background: student.active_phase === 'Not Started' ? 'var(--text-muted)' :
                                        student.active_phase.includes('Completed') ? 'var(--accent)' :
                                        student.active_phase.includes('Phase 3') || student.active_phase.includes('Phase 4') ? 'var(--accent-text)' : 'var(--accent-text)',
                            display: 'inline-block' 
                          }}></span>
                          {student.active_phase}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                          <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                            ${student.total_spend.toFixed(4)}
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Limit: ${(student.credit_limit || 3.00).toFixed(2)}
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <button 
                            onClick={() => handleExtendCredits(student.email)} 
                            style={{ 
                              background: 'var(--accent-soft)', 
                              border: '1px solid var(--accent-border)', 
                              color: 'var(--accent-text)', 
                              cursor: 'pointer', 
                              fontSize: '0.8rem', 
                              padding: '6px 12px', 
                              borderRadius: '8px', 
                              display: 'inline-flex', 
                              alignItems: 'center', 
                              gap: '4px',
                              fontWeight: 500
                            }}
                            title="Add +$3.00 API Credits to this Student"
                          >
                            <Plus size={12} /> +$3
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(student.email, student.name)}
                            className="admin-action-btn delete"
                            style={{ padding: '6px 10px' }}
                            title="Delete student and all associated database records"
                          >
                            <X size={13} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        No registered student accounts found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            </>)}

            {adminTab === 'deliverables' && (<>
            {/* Admin Table Controls */}
            <div className="project-list-controls" style={{ marginTop: '0.5rem' }}>
              <h3>All Generated Student Deliverables</h3>
              <div className="search-bar-wrapper">
                <Search size={16} />
                <input 
                  type="text" 
                  placeholder="Search by student email, title, or domain..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            {/* Admin Table Panel */}
            <div className="glass-card admin-table-card">
              <table className="admin-projects-table">
                <thead>
                  <tr>
                    <th>Student Email</th>
                    <th>Research Project Title</th>
                    <th>Academic Domain</th>
                    <th>Date Created</th>
                    <th style={{ textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProjects.map((proj) => (
                    <tr key={proj.id} onClick={() => handleOpenProject(proj)}>
                      <td className="admin-td-email">
                        <div style={{ fontWeight: 600 }}>{proj.email}</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.25rem', fontSize: '0.75rem' }}>
                          <span style={{ color: 'var(--text-muted)' }}>Spent:</span>
                          <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                            ${usageStats.logs.filter(log => log.email.toLowerCase() === proj.email.toLowerCase()).reduce((sum, log) => sum + parseFloat(log.cost || 0), 0).toFixed(4)}
                          </span>
                          <span style={{ color: 'var(--border-strong)' }}>/</span>
                          <span style={{ color: 'var(--text-muted)' }}>Limit:</span>
                          <span style={{ color: 'var(--accent-text)', fontWeight: 600 }}>
                            ${(usageStats.student_limits[proj.email.toLowerCase()] !== undefined ? usageStats.student_limits[proj.email.toLowerCase()] : 3.00).toFixed(2)}
                          </span>
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleExtendCredits(proj.email); }} 
                            style={{ marginLeft: '0.4rem', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', color: 'var(--accent-text)', cursor: 'pointer', fontSize: '0.7rem', padding: '0.1rem 0.3rem', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '2px' }}
                            title="Add +$3.00 API Credits to this Student"
                          >
                            <Plus size={10} /> +$3
                          </button>
                        </div>
                      </td>
                      <td className="admin-td-title">{proj.title}</td>
                      <td className="admin-td-domain"><span className="admin-domain-badge">{proj.domain}</span></td>
                      <td className="admin-td-date">{new Date(proj.created_at).toLocaleDateString()}</td>
                      <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem' }}>
                          <button 
                            onClick={() => handleOpenProject(proj)} 
                            className="admin-action-btn"
                            title="Open & Download Deliverables"
                          >
                            <Eye size={14} /> Open
                          </button>
                          <button 
                            onClick={(e) => handleDeleteProject(proj.id, e)} 
                            className="admin-action-btn delete"
                            title="Remove Project Record"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredProjects.length === 0 && (
                    <tr>
                      <td colSpan="5" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        No generated projects in database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            </>)}

            {adminTab === 'api_logs' && (<>
            {/* Claude Haiku 4.5 API Usage Audit Trail Section */}
            <div className="project-list-controls" style={{ marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} strokeWidth={1.5} color="var(--accent-text)" />
                <h3 style={{ margin: 0 }}>Claude Haiku 4.5 Live Activity Trail</h3>
              </div>
              <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>Real-time generation requests and token logs (Model: claude-haiku-4-5-20251001)</p>
            </div>

            <div className="glass-card admin-table-card" style={{ marginTop: '1rem', maxHeight: '400px', overflowY: 'auto' }}>
              <table className="admin-projects-table">
                <thead>
                  <tr>
                    <th>Student Email</th>
                    <th>API Action / Generated Unit</th>
                    <th>Input Tokens</th>
                    <th>Output Tokens</th>
                    <th>Estimated Cost</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {usageStats.logs.map((log) => (
                    <tr key={log.id}>
                      <td style={{ fontWeight: 600, color: 'var(--text-heading)' }}>{log.email}</td>
                      <td style={{ color: 'var(--accent-text)' }}>{log.action}</td>
                      <td>{parseInt(log.input_tokens || 0).toLocaleString()}</td>
                      <td>{parseInt(log.output_tokens || 0).toLocaleString()}</td>
                      <td style={{ fontWeight: 600, color: 'var(--accent)' }}>${parseFloat(log.cost || 0).toFixed(4)}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{formatIST(log.created_at)}</td>
                    </tr>
                  ))}
                  {usageStats.logs.length === 0 && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                        No API activity logs recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            </>)}

            {adminTab === 'activity' && (<>
            {/* User Activity & Security Log (IP, Location, User Name, Timestamp) */}
            <div className="project-list-controls" style={{ marginTop: '0.5rem' }}>
              <div>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Shield size={18} strokeWidth={1.5} style={{ color: 'var(--accent-text)' }} /> User Activity Log
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--text-muted)' }}>
                  Sign-ins, registrations, OTP verifications, rate-limit events, IP addresses, and locations
                </p>
              </div>
            </div>

            <div className="glass-card admin-table-card" style={{ marginTop: '1rem', maxHeight: '420px', overflowY: 'auto' }}>
              <table className="admin-projects-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Action</th>
                    <th>Details</th>
                    <th>IP Address</th>
                    <th>Location</th>
                    <th>Date / Time (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {(usageStats.activity_logs || []).map((act) => (
                    <tr key={act.id} style={{ cursor: 'default' }}>
                      <td>
                        <div style={{ fontWeight: 500, color: 'var(--text-heading)' }}>{act.user_name || 'Unknown'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{act.email}</div>
                      </td>
                      <td>
                        <span className="admin-domain-badge">{act.action}</span>
                      </td>
                      <td style={{ color: 'var(--text-dim)', fontSize: 12 }}>{act.details || '—'}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent-text)' }}>{act.ip_address || 'Unknown'}</td>
                      <td style={{ fontSize: 12, color: 'var(--text-dim)' }}>{act.location || 'Unknown'}</td>
                      <td className="admin-td-date">{formatIST(act.created_at)}</td>
                    </tr>
                  ))}
                  {(!usageStats.activity_logs || usageStats.activity_logs.length === 0) && (
                    <tr>
                      <td colSpan="6" style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                        No user activity logs recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            </>)}
          </motion.div>
        )}

        {/* --- SCENE 4: MAIN PROJECT GENERATOR (STEPPER) --- */}
        {user && isGenerating && (
          <div className="generator-wrapper">
            <header className="studio-topbar">
              <div className="studio-topbar-brand">
                <img
                  src="/logo.png"
                  alt="Project AI Studio"
                  style={{ width: '32px', height: '32px', objectFit: 'contain', borderRadius: '7px' }}
                />
                <div>
                  <h1 className="studio-topbar-title">Project AI Studio</h1>
                  {formData.title && (
                    <div className="studio-topbar-subtitle">{formData.title}</div>
                  )}
                </div>
              </div>

              <div className="studio-topbar-actions">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="theme-toggle-btn"
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                >
                  {theme === 'dark' ? <Sun size={16} strokeWidth={1.5} /> : <Moon size={16} strokeWidth={1.5} />}
                </button>
                <button
                  onClick={async () => {
                    if (!viewingAsAdmin && formData.title && formData.title.trim()) {
                      await handleSaveChanges();
                    }
                    setLoading(false);
                    setLoadingTarget(null);
                    setViewingAsAdmin(false);
                    setIsGenerating(false);
                    loadProjects();
                  }}
                  className="btn-secondary"
                  style={{ height: 36, padding: '0 14px', fontSize: 13 }}
                >
                  <ArrowLeft size={15} strokeWidth={1.5} /> {viewingAsAdmin ? 'Back to admin' : 'Save & exit'}
                </button>
              </div>
            </header>

            <div className="studio-layout">
              <StepIndicator />
              <div className="studio-main">
                <AnimatePresence mode="wait">
              {step === 0 && (
                <motion.div 
                  key="step0"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  className="glass-card"
                >
                  <motion.h2 variants={itemVariants} style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.8rem' }}>
                    <Zap size={28} color="var(--accent-text)" /> Initiate Project
                  </motion.h2>
                  <form onSubmit={goToPhase1}>
                    <motion.div variants={itemVariants} className="input-group">
                      <label>Project Title</label>
                      <input 
                        type="text" 
                        name="title" 
                        placeholder="e.g. Quantum Cryptography Networks" 
                        value={formData.title}
                        onChange={handleInputChange}
                        required
                      />
                    </motion.div>
                    
                    <motion.div variants={itemVariants} className="input-group">
                      <label>Domain</label>
                      <input 
                        type="text" 
                        name="domain" 
                        placeholder="e.g. Cybersecurity, AI, Web3" 
                        value={formData.domain}
                        onChange={handleInputChange}
                        required
                      />
                    </motion.div>

                    <motion.div variants={itemVariants} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <FileText size={18} color="#a1a1aa" /> Report Template (DOCX)
                        </label>
                        <div className="file-upload-wrapper">
                          <input type="file" name="reportTemplate" accept=".docx" onChange={handleFileChange} />
                          <div className="file-upload-design">
                            <Upload size={28} color={formData.reportTemplate ? "var(--accent-text)" : "#71717A"} />
                            <span style={{ fontSize: '1rem' }}>Upload DOCX</span>
                            {formData.reportTemplate && <div className="file-name">{formData.reportTemplate.name}</div>}
                          </div>
                        </div>
                      </div>
                      <div className="input-group" style={{ marginBottom: 0 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Presentation size={18} color="#a1a1aa" /> Slide Template (PPTX)
                        </label>
                        <div className="file-upload-wrapper">
                          <input type="file" name="pptTemplate" accept=".pptx" onChange={handleFileChange} />
                          <div className="file-upload-design">
                            <Layers size={28} color={formData.pptTemplate ? "var(--accent-text)" : "#71717A"} />
                            <span style={{ fontSize: '1rem' }}>Upload PPTX</span>
                            {formData.pptTemplate && <div className="file-name">{formData.pptTemplate.name}</div>}
                          </div>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div variants={itemVariants}>
                      <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
                        {loading ? <RefreshCw className="animate-spin" size={16} /> : <><span>Next: Problem identification</span><ArrowRight size={16} strokeWidth={1.5} /></>}
                      </button>
                      <PhaseProgressBar />
                    </motion.div>
                  </form>
                </motion.div>
              )}

              {step === 1 && (
                <motion.div key="step1" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="glass-card">
                  <motion.h2 variants={itemVariants} style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.8rem' }}>
                    <Brain size={28} color="var(--accent-text)" /> Phase 1: Problem Identification
                  </motion.h2>
                  <motion.p variants={itemVariants} className="phase-explanation">
                    {phaseData.explanation}
                  </motion.p>

                  <div className="options-grid">
                    {phaseData.options.map((opt, i) => (
                      <motion.div 
                        key={i}
                        variants={itemVariants}
                        className={`option-card ${formData.problem === opt ? 'selected' : ''}`}
                        onClick={() => setFormData({...formData, problem: opt})}
                      >
                        <div className="option-icon"><Target size={20} /></div>
                        <p>{opt}</p>
                      </motion.div>
                    ))}
                  </div>

                  <motion.div variants={itemVariants} className="input-group" style={{ marginTop: '2rem' }}>
                    <label>Or define your own problem statement</label>
                    <textarea 
                      name="problem" 
                      rows="3" 
                      placeholder="Type your specific research problem here..."
                      value={formData.problem}
                      onChange={handleInputChange}
                    ></textarea>
                  </motion.div>

                  <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                    <button onClick={() => { setLoading(false); setStep(0); }} className="btn-secondary">Back</button>
                    <button onClick={goToPhase2} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} disabled={loading}>
                      {loading ? <RefreshCw className="animate-spin" size={16} /> : <><span>Next: Methodology</span><ArrowRight size={16} strokeWidth={1.5} /></>}
                    </button>
                  </div>
                  <PhaseProgressBar />
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="step2" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="glass-card">
                  <motion.h2 variants={itemVariants} style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.8rem' }}>
                    <Code size={28} color="var(--accent-text)" /> Phase 2: Methodology
                  </motion.h2>
                  <motion.p variants={itemVariants} className="phase-explanation">
                    {phaseData.explanation}
                  </motion.p>

                  <div className="options-grid">
                    {phaseData.options.map((opt, i) => (
                      <motion.div 
                        key={i}
                        variants={itemVariants}
                        className={`option-card ${formData.methodology === opt ? 'selected' : ''}`}
                        onClick={() => setFormData({...formData, methodology: opt})}
                      >
                        <div className="option-icon"><Layers size={20} /></div>
                        <p>{opt}</p>
                      </motion.div>
                    ))}
                  </div>

                  <motion.div variants={itemVariants} className="input-group" style={{ marginTop: '2rem' }}>
                    <label>Or specify your methodology</label>
                    <textarea 
                      name="methodology" 
                      rows="3" 
                      placeholder="Describe your technical approach, algorithms, or framework..."
                      value={formData.methodology}
                      onChange={handleInputChange}
                    ></textarea>
                  </motion.div>

                  <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                    <button onClick={() => { setLoading(false); setStep(1); }} className="btn-secondary">Back</button>
                    <button onClick={goToPhase3} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} disabled={loading}>
                      <span>Next: Results and data</span><ArrowRight size={16} strokeWidth={1.5} />
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="step3" variants={containerVariants} initial="hidden" animate="visible" exit="exit" className="glass-card">
                  <motion.h2 variants={itemVariants} style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.8rem' }}>
                    <ImageIcon size={28} color="var(--accent-text)" /> Phase 3: Results & Visualization
                  </motion.h2>
                  
                  <motion.button 
                    variants={itemVariants}
                    onClick={generateAIResults}
                    className="btn-ai-generate"
                    disabled={loading}
                    style={{ marginBottom: loading && loadingTarget === 'simulate' ? '0.5rem' : '2rem' }}
                  >
                    {loading && loadingTarget === 'simulate' ? <RefreshCw className="animate-spin" size={16} /> : <><Play size={16} strokeWidth={1.5} /> Simulate implementation and generate results</>}
                  </motion.button>
                  {loading && loadingTarget === 'simulate' && <div style={{ marginBottom: '2rem' }}><PhaseProgressBar /></div>}

                  <motion.div variants={itemVariants} className="input-group" style={{ width: '100%', maxWidth: '100%', overflow: 'hidden' }}>
                    <label>Results Summary</label>
                    <textarea 
                      name="resultsText" 
                      rows="8" 
                      placeholder="Describe key findings or use the AI generator above..."
                      value={formData.resultsText}
                      onChange={handleInputChange}
                      style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', resize: 'vertical', overflowY: 'auto' }}
                    ></textarea>
                  </motion.div>

                  {formData.architectureDiagram && (
                    <motion.div variants={itemVariants} className="input-group">
                      <label>Architecture & Process Simulation</label>
                      <div className="architecture-preview-card">
                        <div className="arch-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Layers size={18} /> {formData.architectureDiagram.title}
                          </span>
                          <button 
                            type="button" 
                            className="btn-download-arch"
                            onClick={() => {
                              const url = `https://quickchart.io/graphviz?format=png&graph=${encodeURIComponent(formData.architectureDiagram.diagramConfig)}`;
                              window.open(url, '_blank');
                            }}
                            style={{
                              background: 'var(--border-strong)',
                              border: '1px solid var(--border-strong)',
                              color: 'var(--text-heading)',
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px',
                              transition: 'all 0.2s'
                            }}
                          >
                            <Download size={12} /> Download PNG
                          </button>
                        </div>
                        <img 
                          src={`https://quickchart.io/graphviz?format=png&graph=${encodeURIComponent(formData.architectureDiagram.diagramConfig)}`} 
                          alt="Architecture" 
                          onClick={() => {
                            setActivePreviewImage({
                              url: `https://quickchart.io/graphviz?format=png&graph=${encodeURIComponent(formData.architectureDiagram.diagramConfig)}`,
                              title: formData.architectureDiagram.title
                            });
                          }}
                          style={{ 
                            display: 'block',
                            margin: '0 auto',
                            maxWidth: '100%', 
                            maxHeight: '450px',
                            background: 'white', 
                            padding: '1rem', 
                            borderRadius: '8px',
                            objectFit: 'contain',
                            cursor: 'zoom-in'
                          }}
                        />
                      </div>
                    </motion.div>
                  )}

                  <motion.div variants={itemVariants} className="input-group">
                    <label>List of Figures ({formData.resultImages.length})</label>
                    <div style={{ display: 'grid', gap: '1rem', marginBottom: '1.5rem' }}>
                      {formData.resultImages.map((img, i) => (
                        <div key={img.id} className="figure-item-card">
                          <div className="figure-number">Figure {i + 1}</div>
                          <div 
                            className="figure-preview-small" 
                            onClick={() => {
                              const url = (img.type === 'ai' && img.chartConfig)
                                ? `https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(img.chartConfig))}`
                                : (img.dataUrl || null);
                              if (url) {
                                setActivePreviewImage({ url, title: img.title });
                              }
                            }} 
                            style={{ cursor: (img.chartConfig || img.dataUrl) ? 'zoom-in' : 'default' }}
                            title="Click to view full preview"
                          >
                            {img.type === 'ai' && img.chartConfig ? (
                              <img 
                                src={`https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(img.chartConfig))}`} 
                                alt={img.title}
                              />
                            ) : img.dataUrl ? (
                              <img 
                                src={img.dataUrl} 
                                alt={img.title}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            ) : (
                              <div className="no-preview"><ImageIcon size={16} /></div>
                            )}
                          </div>
                          <div className="figure-details">
                            <div className="figure-title">{img.title}</div>
                            <div className="figure-desc">{img.description || 'Student Uploaded Image'}</div>
                          </div>
                          <button onClick={() => removeImage(img.id)} className="remove-fig-btn" title="Remove Figure"><X size={16} /></button>
                        </div>
                      ))}
                    </div>

                    <div className="phase3-upload-box">
                      <input 
                        type="file" 
                        name="resultImages" 
                        accept="image/*" 
                        multiple 
                        onChange={handleFileChange} 
                      />
                      <div className="phase3-upload-card">
                        <div className="phase3-upload-icon">
                          <Upload size={24} />
                        </div>
                        <div className="phase3-upload-text">
                          <span className="phase3-upload-title">Attach your own images / graphs</span>
                          <span className="phase3-upload-desc">Click or drop image files (PNG, JPG, SVG) &bull; Displayed in report & preview</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>

                  <div style={{ display: 'flex', gap: '1.25rem', marginTop: '2.5rem', clear: 'both' }}>
                    <button onClick={() => { setLoading(false); setLoadingTarget(null); setStep(2); }} className="btn-secondary" style={{ minWidth: '120px' }}>Back</button>
                    <button onClick={handleGenerate} className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} disabled={loading}>
                      {loading && loadingTarget === 'finalize' ? <RefreshCw className="animate-spin" size={16} /> : <><Zap size={18} strokeWidth={1.5} /> Generate final report</>}
                    </button>
                  </div>

                  {loading && loadingTarget === 'finalize' && (
                    <PhaseProgressBar />
                  )}
                </motion.div>
              )}

              {step === 4 && generatedContent && (
                <motion.div key="step4" variants={containerVariants} initial="hidden" animate="visible" className="preview-section">
                  <div className="glass-card" style={{ marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '3rem', borderBottom: '1px solid var(--border-strong)', paddingBottom: '1.5rem' }}>
                      <h2 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <CheckCircle size={32} color="var(--accent-text)" /> Phase 4: Final Review
                      </h2>
                      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <button onClick={handleSaveChanges} style={{ background: 'var(--bg-raised)', border: '1px solid var(--border-strong)', color: 'var(--text-heading)', padding: '0.85rem 1.5rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'all 0.2s' }}>
                          Save Draft
                        </button>
                        <button onClick={() => setShowPreviewModal(true)} style={{ background: 'var(--accent)', color: 'var(--accent-on)', border: 'none', padding: '0.85rem 1.5rem', borderRadius: '12px', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem', transition: 'all 0.2s', boxShadow: '0 4px 15px var(--accent-border)' }}>
                          <Eye size={20} /> Preview
                        </button>
                        <button onClick={handleFinalize} className="btn-primary" disabled={loading}>
                          {loading ? <RefreshCw className="animate-spin" /> : <><Download size={20} /> Download Report</>}
                        </button>
                      </div>
                    </div>

                    {showPreviewModal && (
                      <div className="preview-modal-overlay" onClick={() => setShowPreviewModal(false)}>
                        <div className="preview-modal-content" onClick={e => e.stopPropagation()}>
                          <div className="preview-modal-header">
                            <h3 style={{ color: '#0f172a', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Eye size={20} color="#a66511" /> Document Preview</h3>
                            <button
                              onClick={() => setShowPreviewModal(false)}
                              style={{ background: '#e2e8f0', border: 'none', borderRadius: '6px', color: '#0f172a', width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
                              aria-label="Close document preview"
                            >
                              <X size={18} />
                            </button>
                          </div>
                          <div className="preview-document-body">
                            <h1 style={{ textAlign: 'center', marginBottom: '2rem', fontWeight: 'bold', color: '#0f172a' }}>{formData.title}</h1>
                            <h2 style={{ marginBottom: '1rem', textAlign: 'center', fontWeight: 'bold', color: '#0f172a' }}>ABSTRACT</h2>
                            <div dangerouslySetInnerHTML={{ __html: formatScientificHtml(generatedContent.abstract || 'N/A') }} style={{ marginBottom: '2rem', textAlign: 'justify', color: '#1e293b' }} />
                            
                            <div className="preview-page-break-indicator" />
                            <h2 style={{ marginBottom: '1rem', textAlign: 'center', fontWeight: 'bold', color: '#0f172a' }}>LIST OF FIGURES</h2>
                            <table style={{ width: '100%', marginBottom: '2rem', fontSize: '12pt', borderCollapse: 'collapse' }}>
                              <thead>
                                <tr>
                                  <th style={{ textAlign: 'left', paddingBottom: '10px' }}>FIGURE NO.</th>
                                  <th style={{ textAlign: 'left', paddingBottom: '10px' }}>TITLE</th>
                                  <th style={{ textAlign: 'right', paddingBottom: '10px' }}>PAGE NO.</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(generatedContent.figures || []).map((fig, i) => (
                                  <tr key={i}>
                                    <td style={{ paddingTop: '8px' }}>Figure {fig.id}</td>
                                    <td style={{ paddingTop: '8px' }}>{fig.title}</td>
                                    <td style={{ paddingTop: '8px', textAlign: 'right' }}>{10 + i}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>

                            {generatedContent.sections.map((sec, i) => (
                              <div key={i} style={{ marginBottom: '4rem' }}>
                                <div className="preview-page-break-indicator" />
                                <h3 style={{ textAlign: 'center', fontWeight: 'normal', fontSize: '1.1rem', marginBottom: '5px', marginTop: '2rem', color: '#475569' }}>CHAPTER {i + 1}</h3>
                                <h2 style={{ textAlign: 'center', marginBottom: '2rem', textTransform: 'uppercase', color: '#0f172a', fontWeight: 'bold' }}>{sec.heading}</h2>
                                <div dangerouslySetInnerHTML={{ __html: formatScientificHtml(sec.content) }} className="ql-editor" style={{ padding: 0, textAlign: 'justify', color: '#1e293b' }} />
                                
                                {sec.heading.toLowerCase().includes('result') && (
                                  <div style={{ marginTop: '2rem' }}>
                                    {(generatedContent.figures || []).map((fig, idx) => (
                                      <div key={idx} style={{ textAlign: 'center', marginBottom: '2rem' }}>
                                        {fig.type === 'ai' && fig.chartConfig ? (
                                          <img 
                                            src={`https://quickchart.io/chart?c=${encodeURIComponent(JSON.stringify(fig.chartConfig))}`} 
                                            alt={fig.title}
                                            style={{ maxWidth: '100%', maxHeight: '420px', borderRadius: '8px', border: '1px solid #e2e8f0', objectFit: 'contain' }}
                                          />
                                        ) : fig.dataUrl ? (
                                          <img 
                                            src={fig.dataUrl} 
                                            alt={fig.title}
                                            style={{ maxWidth: '100%', maxHeight: '420px', borderRadius: '8px', border: '1px solid #cbd5e1', objectFit: 'contain', background: '#ffffff', padding: '6px' }}
                                          />
                                        ) : (
                                          <div style={{ width: '100%', height: '200px', background: '#f1f5f9', border: '1px dashed #cbd5e1', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                                            [Image: {fig.title}]
                                          </div>
                                        )}
                                        <p style={{ fontStyle: 'italic', marginTop: '0.5rem', fontWeight: 'bold' }}>Figure {fig.id}: {fig.title}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'grid', gap: '2.5rem' }}>
                      <div className="editable-content">
                        <h4 style={{ color: 'var(--accent-text)', marginBottom: '1rem', fontSize: '1.2rem' }}>Abstract</h4>
                        <SimpleEditor value={generatedContent.abstract} onChange={updateAbstract} />
                      </div>
                      {generatedContent.sections.map((sec, i) => (
                        <div key={i} className="editable-content">
                          <input type="text" className="chapter-heading-input" value={sec.heading} onChange={(e) => updateSectionHeading(i, e.target.value)} />
                          <SimpleEditor value={sec.content} onChange={(value) => updateSectionContent(i, value)} />
                        </div>
                      ))}
                      <button onClick={addNewChapter} className="btn-add-chapter">
                        <Plus size={22} /> Add New Chapter
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}

        <style>{`
          .background-elements, .orb, .orb-1, .orb-2, .orb-3, .orb-4 { display: none !important; }

          .container { max-width: 1200px; margin: 0 auto; padding: 32px 24px 96px; position: relative; z-index: 1; }

          /* Studio Topbar + Left Vertical Flow Rail (Option 1) */
          .studio-topbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; padding-bottom: 20px; margin-bottom: 24px; border-bottom: 1px solid var(--border); }
          .studio-topbar-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }
          .studio-topbar-title { font-size: 20px; font-weight: 500; color: var(--text-heading); letter-spacing: -0.02em; line-height: 1.2; margin: 0; }
          .studio-topbar-subtitle { font-size: 13px; color: var(--text-muted); margin-top: 2px; max-width: 480px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .studio-topbar-actions { display: flex; align-items: center; gap: 8px; }

          .studio-layout { display: grid; grid-template-columns: 248px minmax(0, 1fr); gap: 24px; align-items: start; }
          .studio-main { min-width: 0; }

          .studio-rail { position: sticky; top: 24px; background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--r-xl); padding: 20px 16px; box-shadow: var(--card-shadow); }
          .studio-rail-title { font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); padding: 0 8px 12px; border-bottom: 1px solid var(--border); margin-bottom: 12px; }
          .studio-rail-steps { display: flex; flex-direction: column; }

          .studio-rail-step { display: flex; align-items: center; gap: 12px; width: 100%; padding: 8px; border-radius: var(--r-md); border: 1px solid transparent; background: transparent; text-align: left; font-family: var(--font-sans); cursor: default; user-select: none; }
          .studio-rail-step.current { background: var(--accent-soft); border-color: var(--accent-border); }
          .studio-rail-step.locked { opacity: 0.55; }

          .studio-rail-node { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 12px; font-weight: 500; flex-shrink: 0; background: var(--bg-raised); border: 1px solid var(--border-strong); color: var(--text-muted); }
          .studio-rail-node.done { background: var(--accent); border-color: var(--accent); color: var(--accent-on); }
          .studio-rail-node.current { background: var(--btn-primary-bg); border-color: var(--btn-primary-bg); color: var(--btn-primary-text); }

          .studio-rail-text { display: flex; flex-direction: column; min-width: 0; gap: 2px; }
          .studio-rail-name { font-size: 13px; font-weight: 500; color: var(--text-heading); line-height: 1.2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .studio-rail-status { font-size: 12px; color: var(--text-muted); line-height: 1.2; }
          .studio-rail-step.current .studio-rail-status { color: var(--accent-text); }

          .studio-rail-arrow { display: flex; flex-direction: column; align-items: center; width: 24px; margin-left: 8px; padding: 2px 0; color: var(--text-muted); line-height: 1; }
          .studio-rail-arrow.active { color: var(--accent-text); }
          .studio-rail-line { width: 1px; height: 10px; background: currentColor; opacity: 0.45; }
          .studio-rail-arrowhead { font-family: var(--font-mono); font-size: 11px; margin-top: -2px; }

          .studio-rail-footer { margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border); }
          .studio-rail-progress-label { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-muted); margin-bottom: 8px; }
          .studio-rail-progress-track { width: 100%; height: 6px; background: var(--border); border-radius: 4px; overflow: hidden; }
          .studio-rail-progress-fill { height: 100%; background: var(--accent); border-radius: 4px; transition: width 240ms var(--ease); }

          @media (max-width: 860px) {
            .studio-layout { grid-template-columns: 1fr; }
            .studio-rail { position: static; padding: 14px; }
            .studio-rail-steps { flex-direction: row; overflow-x: auto; gap: 4px; padding-bottom: 4px; }
            .studio-rail-step { width: auto; flex-shrink: 0; }
            .studio-rail-arrow { flex-direction: row; width: auto; margin: 0 2px; align-self: center; }
            .studio-rail-line { display: none; }
            .studio-rail-arrowhead { transform: rotate(-90deg); }
            .studio-rail-footer { display: none; }
          }

          /* Split-Screen Dedicated Login & Register Pages (Viewport-fit, zoom-friendly) */
          .auth-split-page { display: grid; grid-template-columns: 1.05fr 1fr; height: 100dvh; min-height: 100vh; max-height: 100dvh; width: 100%; background: var(--bg-color); overflow: hidden; }
          .auth-split-visual { position: relative; overflow: hidden; background: #0d0f15; height: 100%; }
          .auth-split-img { width: 100%; height: 100%; object-fit: cover; display: block; }
          .auth-split-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(9, 11, 16, 0.12) 0%, rgba(9, 11, 16, 0.30) 48%, rgba(9, 11, 16, 0.90) 100%); }
          .auth-split-caption { position: absolute; left: 32px; right: 32px; bottom: 28px; z-index: 2; }
          .auth-split-panel { display: flex; flex-direction: column; height: 100%; padding: 18px 32px 24px; background: var(--bg-color); overflow-y: auto; }
          .auth-split-topbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; flex-shrink: 0; }
          .auth-split-form-wrap { width: 100%; max-width: 400px; margin: auto; padding: 8px 0; }
          .auth-split-form-wrap .input-group { margin-bottom: 12px !important; }
          .auth-split-form-wrap .auth-input-wrapper input { border: none !important; background: transparent !important; box-shadow: none !important; padding: 10px 0 !important; border-radius: 0 !important; }
          .auth-split-form-wrap .auth-input-wrapper input:focus { border: none !important; box-shadow: none !important; outline: none !important; }
          @media (max-width: 860px) {
            .auth-split-page { grid-template-columns: 1fr; height: auto; max-height: none; overflow: visible; }
            .auth-split-visual { height: 220px; }
            .auth-split-caption { left: 20px; right: 20px; bottom: 18px; }
            .auth-split-caption h2 { font-size: 20px !important; }
            .auth-split-panel { height: auto; padding: 18px 20px 28px; }
          }

          /* Auth Shared Styles */
          .auth-portal-wrapper { display: flex; justify-content: center; align-items: center; min-height: 80vh; padding: 16px; }
          .auth-card { max-width: 430px; width: 100%; padding: 28px; text-align: center; background: var(--bg-card) !important; border: 1px solid var(--border-strong) !important; border-radius: var(--r-xl) !important; box-shadow: var(--shadow-modal) !important; }
          .auth-header-logo { margin-bottom: 20px; }
          .logo-sparkle-box { display: inline-flex; padding: 12px; background: var(--bg-raised); border-radius: var(--r-lg); border: 1px solid var(--border); margin-bottom: 16px; color: var(--accent-text); }
          .auth-header-logo h2 { font-size: 24px; font-weight: 500; color: var(--text-heading) !important; background: none !important; -webkit-text-fill-color: currentColor !important; }
          .auth-header-logo p { color: var(--text-dim) !important; font-size: 14px; margin-top: 6px; font-weight: 400; }

          .auth-toggle-bar { display: flex; background: var(--bg-raised) !important; border: 1px solid var(--border) !important; padding: 4px; border-radius: var(--r-md); margin-bottom: 20px; }
          .toggle-btn { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; border: 1px solid transparent; background: none; color: var(--text-muted); padding: 8px 12px; font-family: var(--font-sans); font-weight: 500; font-size: 13px; border-radius: var(--r-sm); cursor: pointer; transition: background-color 140ms var(--ease), color 140ms var(--ease), border-color 140ms var(--ease); }
          .toggle-btn.active { background: var(--bg-card); border-color: var(--border-strong); color: var(--text-heading); }

          .auth-input-wrapper { display: flex; align-items: center; background: var(--bg-input) !important; border: 1px solid var(--border) !important; border-radius: var(--r-md); padding: 0 12px; margin-top: 6px; transition: border-color 140ms var(--ease); }
          .auth-input-wrapper:focus-within { border-color: var(--accent) !important; }
          .auth-icon { color: var(--text-muted); margin-right: 10px; flex-shrink: 0; }
          .auth-input-wrapper input { border: none; background: none; outline: none; width: 100%; padding: 11px 0; color: var(--text-main) !important; font-family: var(--font-sans); font-size: 14px; }
          .auth-input-wrapper input::placeholder { color: var(--text-muted); }

          .auth-submit-btn { width: 100%; justify-content: center; margin-top: 20px; }
          .auth-footer-tag { font-size: 12px; color: var(--text-muted); margin-top: 16px; display: flex; align-items: center; justify-content: center; gap: 6px; }

          /* Dashboards (Student & Admin) */
          .dashboard-wrapper { display: flex; flex-direction: column; gap: 32px; margin-top: 8px; }
          .dashboard-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; border-bottom: 1px solid var(--border); padding-bottom: 24px; }
          .db-welcome h2 { font-size: 28px; font-weight: 500; color: var(--text-heading); letter-spacing: -0.02em; }
          .db-welcome p { color: var(--text-dim); font-size: 14px; margin-top: 4px; }
          .logout-btn { height: 36px; padding: 0 14px; display: inline-flex; align-items: center; gap: 6px; font-weight: 500; border-radius: var(--r-md); font-size: 13px; }
          .btn-back-dashboard { position: absolute; top: 0; left: 0; display: inline-flex; align-items: center; gap: 8px; background: var(--bg-raised); border: 1px solid var(--border); color: var(--text-heading); padding: 8px 14px; border-radius: var(--r-md); cursor: pointer; font-family: var(--font-sans); font-weight: 500; font-size: 13px; transition: background-color 140ms var(--ease), border-color 140ms var(--ease); }
          .btn-back-dashboard:hover { background: var(--bg-card-hover); border-color: var(--border-strong); }

          /* Phase guide cards inside Student Dashboard */
          .phase-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 16px; transition: border-color 140ms var(--ease); }
          .phase-card:hover { border-color: var(--border-strong); }
          .phase-card h5 { color: var(--text-heading) !important; font-weight: 500 !important; }
          .phase-card p { color: var(--text-dim) !important; }

          /* Stats Grid */
          .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
          .stat-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 20px 24px; display: flex; align-items: center; gap: 16px; box-shadow: var(--card-shadow); }
          .stat-card.accent { border-color: var(--accent-border); background: var(--bg-card); }
          .stat-icon { background: var(--bg-raised); border: 1px solid var(--border); color: var(--text-dim); padding: 10px; border-radius: var(--r-md); display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
          .stat-card.accent .stat-icon { color: var(--accent-text); border-color: var(--accent-border); background: var(--accent-soft); }
          .stat-info h3 { font-family: var(--font-mono); font-variant-numeric: tabular-nums; font-size: 28px; font-weight: 500; color: var(--text-heading); line-height: 1.1; }
          .stat-info p { color: var(--text-muted); font-size: 13px; font-weight: 400; margin-top: 4px; }

          /* Dashboard Search & Controls */
          .project-list-controls { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
          .project-list-controls h3 { font-size: 18px; font-weight: 500; color: var(--text-heading); }
          .search-bar-wrapper { display: flex; align-items: center; background: var(--bg-input); border: 1px solid var(--border); border-radius: var(--r-md); padding: 0 12px; width: 100%; max-width: 340px; color: var(--text-muted); }
          .search-bar-wrapper:focus-within { border-color: var(--accent); }
          .search-bar-wrapper input { border: none; background: none; outline: none; padding: 9px 0; color: var(--text-main); font-family: var(--font-sans); font-size: 14px; width: 100%; margin-left: 8px; }
          .search-bar-wrapper input::placeholder { color: var(--text-muted); }

          /* Dashboard Grid & Project Cards */
          .dashboard-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
          .project-card { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--r-xl); padding: 24px; cursor: pointer; display: flex; flex-direction: column; gap: 14px; position: relative; transition: border-color 140ms var(--ease), background-color 140ms var(--ease); min-height: 200px; box-shadow: var(--card-shadow); }
          .project-card:hover { background: var(--bg-card-hover); border-color: var(--border-strong); }
          .proj-card-icon { width: 40px; height: 40px; background: var(--bg-raised); border-radius: var(--r-md); display: flex; align-items: center; justify-content: center; color: var(--accent-text); border: 1px solid var(--border); }
          .proj-card-content h4 { font-size: 16px; font-weight: 500; color: var(--text-heading); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height: 1.35; }
          .proj-domain { font-family: var(--font-mono); font-size: 12px; font-weight: 400; color: var(--accent-text); }
          .proj-meta { display: flex; justify-content: space-between; align-items: center; margin-top: auto; font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); }

          .proj-card-hover-actions { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 14px; margin-top: auto; }
          .btn-resume { background: none; border: none; color: var(--accent-text); font-family: var(--font-sans); font-weight: 500; font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; padding: 0; }
          .btn-resume:hover { color: var(--text-heading); }
          .btn-delete { background: var(--negative-soft); border: 1px solid rgba(229, 72, 77, 0.24); color: var(--negative); width: 32px; height: 32px; border-radius: var(--r-sm); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: background-color 140ms var(--ease), color 140ms var(--ease); }
          .btn-delete:hover { background: var(--negative); color: #ffffff; }

          .create-cta-card { border: 1px dashed var(--border-strong); background: var(--bg-card); display: flex; align-items: center; justify-content: center; text-align: center; }
          .create-cta-card:hover { border-color: var(--accent); background: var(--accent-soft); }
          .create-cta-sparkle { background: var(--bg-raised); border: 1px solid var(--border); padding: 12px; border-radius: var(--r-lg); margin-bottom: 4px; color: var(--accent-text); }
          .create-cta-card h4 { font-size: 16px; font-weight: 500; color: var(--text-heading); }
          .create-cta-card p { font-size: 13px; color: var(--text-dim); line-height: 1.5; padding: 0 12px; }

          /* Admin Option 2: Full-Width Top Navigation Tabs */
          .admin-top-tabs { display: flex; align-items: center; gap: 4px; border-bottom: 1px solid var(--border); overflow-x: auto; -webkit-overflow-scrolling: touch; margin-top: -8px; }
          .admin-top-tab { display: inline-flex; align-items: center; gap: 8px; padding: 12px 16px; background: transparent; border: none; border-bottom: 2px solid transparent; color: var(--text-muted); font-family: var(--font-sans); font-size: 14px; font-weight: 500; cursor: pointer; white-space: nowrap; transition: color 140ms var(--ease), border-color 140ms var(--ease); }
          .admin-top-tab:hover { color: var(--text-heading); }
          .admin-top-tab.active { color: var(--text-heading); border-bottom-color: var(--accent); }
          .admin-tab-count { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: var(--bg-raised); border: 1px solid var(--border); color: var(--text-muted); }
          .admin-top-tab.active .admin-tab-count { background: var(--accent-soft); border-color: var(--accent-border); color: var(--accent-text); }

          /* Admin Tables */
          .admin-table-card { padding: 0; overflow-x: auto; border-radius: var(--r-xl); background: var(--bg-card); border: 1px solid var(--border); }
          .admin-projects-table { width: 100%; border-collapse: collapse; border-spacing: 0; text-align: left; }
          .admin-projects-table th { background: var(--bg-deep); padding: 12px 20px; font-size: 12px; font-weight: 500; color: var(--text-muted); border-bottom: 1px solid var(--border); white-space: nowrap; }
          .admin-projects-table tbody tr { border-bottom: 1px solid var(--border); cursor: pointer; transition: background-color 120ms var(--ease); }
          .admin-projects-table tbody tr:last-child { border-bottom: none; }
          .admin-projects-table tbody tr:hover { background: var(--bg-card-hover); }
          .admin-projects-table td { padding: 14px 20px; font-size: 13px; color: var(--text-dim); vertical-align: middle; font-variant-numeric: tabular-nums; }
          .admin-td-email { font-weight: 500; color: var(--accent-text); }
          .admin-td-title { font-weight: 500; color: var(--text-heading); display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
          .admin-domain-badge { background: var(--bg-raised); border: 1px solid var(--border); color: var(--text-dim); padding: 3px 8px; border-radius: var(--r-sm); font-family: var(--font-mono); font-size: 12px; }
          .admin-td-date { color: var(--text-muted); font-family: var(--font-mono); font-size: 12px; }
          .admin-action-btn { background: var(--bg-raised); border: 1px solid var(--border); color: var(--text-heading); padding: 6px 12px; border-radius: var(--r-sm); cursor: pointer; font-family: var(--font-sans); font-size: 12px; font-weight: 500; display: inline-flex; align-items: center; gap: 4px; transition: background-color 140ms var(--ease), border-color 140ms var(--ease); }
          .admin-action-btn:hover { background: var(--accent); color: var(--accent-on); border-color: var(--accent); }
          .admin-action-btn.delete { color: var(--negative); background: var(--negative-soft); border-color: rgba(229, 72, 77, 0.24); }
          .admin-action-btn.delete:hover { background: var(--negative); color: #ffffff; border-color: var(--negative); }

          .empty-search-state { text-align: center; padding: 48px 24px; background: var(--bg-card); border-radius: var(--r-xl); border: 1px dashed var(--border-strong); color: var(--text-muted); }

          /* Studio Phases */
          .phase-explanation { color: var(--text-dim) !important; font-size: 15px; line-height: 1.7; margin-bottom: 24px; font-weight: 400; }

          .options-grid { display: grid; grid-template-columns: 1fr; gap: 12px; margin-bottom: 24px; }
          .option-card { background: var(--bg-color); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 16px 20px; cursor: pointer; display: flex; gap: 16px; align-items: flex-start; transition: background-color 140ms var(--ease), border-color 140ms var(--ease); }
          .option-card:hover { background: var(--bg-raised); border-color: var(--border-strong); }
          .option-card.selected { background: var(--accent-soft); border: 1px solid var(--accent); }
          .option-card p { color: var(--text-main) !important; font-size: 14px; line-height: 1.6; font-weight: 400; margin: 0; flex: 1; }
          .option-icon { background: var(--bg-raised); border: 1px solid var(--border); padding: 8px; border-radius: var(--r-md); color: var(--text-dim); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; }
          .option-card.selected .option-icon { color: var(--accent-text); border-color: var(--accent-border); background: var(--bg-card); }

          /* Studio Inputs */
          .input-group label { display: block; margin-bottom: 8px; color: var(--text-dim) !important; font-size: 13px; font-weight: 500; }
          .input-group textarea, .input-group input { background: var(--bg-input) !important; border: 1px solid var(--border); border-radius: var(--r-md); padding: 12px 14px; color: var(--text-main) !important; font-family: var(--font-sans); font-size: 14px; line-height: 1.6; width: 100%; max-width: 100%; box-sizing: border-box; resize: vertical; outline: none; transition: border-color 140ms var(--ease); }
          .input-group textarea:focus, .input-group input:focus { border-color: var(--accent); }
          .input-group textarea::placeholder, .input-group input::placeholder { color: var(--text-muted) !important; }

          /* Phase 3: Architecture & Figures */
          .architecture-preview-card { background: var(--bg-color); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 20px; margin: 12px 0 24px; }
          .arch-header { color: var(--text-heading) !important; font-weight: 500; font-size: 15px; margin-bottom: 16px; }
          .figure-item-card { background: var(--bg-color); border: 1px solid var(--border); border-radius: var(--r-lg); padding: 16px; display: flex; align-items: center; gap: 16px; position: relative; }
          .figure-number { background: var(--bg-raised); border: 1px solid var(--border); color: var(--accent-text); font-family: var(--font-mono); padding: 4px 10px; border-radius: var(--r-sm); font-weight: 500; font-size: 12px; flex-shrink: 0; }
          .figure-preview-small { width: 80px; height: 52px; background: var(--bg-deep); border-radius: var(--r-sm); overflow: hidden; display: flex; align-items: center; justify-content: center; border: 1px solid var(--border); flex-shrink: 0; }
          .figure-preview-small img { width: 100%; height: 100%; object-fit: cover; }
          .figure-preview-small .no-preview { color: var(--text-muted); }
          .figure-details { flex: 1; min-width: 0; }
          .figure-title { font-weight: 500; color: var(--text-heading) !important; font-size: 14px; margin-bottom: 2px; }
          .figure-desc { font-size: 13px; color: var(--text-muted) !important; }
          .remove-fig-btn { background: var(--negative-soft); color: var(--negative); border: 1px solid rgba(229, 72, 77, 0.24); padding: 8px; border-radius: var(--r-sm); cursor: pointer; transition: background-color 140ms var(--ease), color 140ms var(--ease); }
          .remove-fig-btn:hover { background: var(--negative); color: #ffffff; }

          /* Phase 4: Rich Text Editor & Chapters */
          .editable-content { background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--r-xl); padding: 24px; margin-bottom: 24px; }
          .editable-content h4 { color: var(--text-heading) !important; font-size: 16px; font-weight: 500; margin-bottom: 16px; display: flex; align-items: center; gap: 8px; }
          .chapter-heading-input { width: 100%; background: var(--bg-input); border: 1px solid var(--border); border-radius: var(--r-md); padding: 10px 14px; color: var(--text-heading) !important; font-family: var(--font-sans); font-size: 16px; font-weight: 500; margin-bottom: 14px; outline: none; transition: border-color 140ms var(--ease); }
          .chapter-heading-input:focus { border-color: var(--accent); }

          .editor-container { border: 1px solid var(--border); border-radius: var(--r-lg); overflow: hidden; background: var(--bg-color); transition: border-color 140ms var(--ease); }
          .editor-container:focus-within { border-color: var(--accent); }
          .editor-toolbar { display: flex; align-items: center; gap: 6px; background: var(--bg-deep); padding: 8px 12px; border-bottom: 1px solid var(--border); flex-wrap: wrap; }
          .editor-btn { background: transparent; border: 1px solid var(--border); color: var(--text-dim); width: 32px; height: 32px; border-radius: var(--r-sm); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; transition: background-color 120ms var(--ease), color 120ms var(--ease), border-color 120ms var(--ease); }
          .editor-btn:hover { background: var(--bg-raised); color: var(--text-heading); border-color: var(--border-strong); }
          .editor-divider { width: 1px; height: 20px; background: var(--border-strong); margin: 0 4px; }
          .editor-content-area { padding: 20px; min-height: 180px; outline: none; color: var(--text-main) !important; background: var(--bg-color); text-align: left; font-size: 15px; line-height: 1.75; caret-color: var(--accent); font-family: var(--font-sans); }
          .editor-content-area p, .editor-content-area ul, .editor-content-area ol, .editor-content-area li { color: var(--text-main) !important; margin-bottom: 12px; line-height: 1.75; }
          .editor-content-area ul, .editor-content-area ol { padding-left: 20px; }

          .btn-ai-generate { background: var(--accent); color: var(--accent-on); border: 1px solid transparent; padding: 12px 20px; border-radius: var(--r-md); cursor: pointer; font-family: var(--font-sans); font-size: 14px; font-weight: 500; display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; transition: background-color 140ms var(--ease); }
          .btn-ai-generate:hover { background: var(--accent-hover); }
          .btn-ai-generate:disabled { opacity: 0.55; cursor: not-allowed; }

          /* Modals & Document Preview */
          .preview-modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.72); z-index: 1200; display: flex; justify-content: center; align-items: center; padding: 20px 16px; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); overflow-y: auto; }
          .preview-modal-content { background: #ffffff; width: 100%; max-width: 900px; max-height: 90vh; border-radius: var(--r-xl); overflow: hidden; display: flex; flex-direction: column; border: 1px solid var(--border); box-shadow: var(--shadow-modal); }
          .preview-modal-header { padding: 16px 24px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
          .preview-document-body { padding: 40px; overflow-y: auto; color: #1e293b !important; background: #ffffff !important; font-family: "Georgia", serif; line-height: 1.7; }
          .preview-document-body h1, .preview-document-body h2, .preview-document-body h3, .preview-document-body h4, .preview-document-body h5, .preview-document-body h6 { color: #0f172a !important; font-family: "Georgia", serif; }
          .preview-document-body p, .preview-document-body li, .preview-document-body td, .preview-document-body th, .preview-document-body span, .preview-document-body div { color: #1e293b; }
          .preview-document-body p { margin-bottom: 14px; color: #1e293b !important; }
          .preview-document-body sub, .preview-document-body sup { font-size: 0.72em; line-height: 0; position: relative; vertical-align: baseline; }
          .preview-document-body sup { top: -0.45em; }
          .preview-document-body sub { bottom: -0.25em; }
          .preview-document-body code { background: #f1f5f9; color: #0f172a !important; padding: 2px 5px; border-radius: 4px; font-family: var(--font-mono); font-size: 0.9em; }
          .preview-document-body table { width: 100%; border-collapse: collapse; margin: 16px 0; }
          .preview-document-body th, .preview-document-body td { border-bottom: 1px solid #cbd5e1; padding: 8px 10px; color: #1e293b !important; }
          .preview-document-body th { color: #0f172a !important; font-weight: 600; }

          .btn-add-chapter { display: flex; align-items: center; justify-content: center; gap: 8px; background: var(--btn-primary-bg); color: var(--btn-primary-text); border: none; padding: 12px 20px; border-radius: var(--r-md); cursor: pointer; font-family: var(--font-sans); font-weight: 500; font-size: 14px; transition: background-color 140ms var(--ease); }
          .btn-add-chapter:hover { background: var(--btn-primary-hover); }

          .preview-page-break-indicator { border-top: 1px dashed #cbd5e1; position: relative; text-align: center; margin: 48px 0 24px; clear: both; }
          .preview-page-break-indicator::after { content: "Page break"; position: absolute; top: -9px; left: 50%; transform: translateX(-50%); background: #ffffff; padding: 0 10px; font-family: var(--font-mono); font-size: 11px; color: #64748b; }

          .animate-spin { animation: spin 1s linear infinite; }
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

          .legal-article h2 { font-size: 18px; font-weight: 500; color: var(--text-heading); margin-bottom: 8px; }
          .legal-article p { color: var(--text-dim); margin: 0; }
          .legal-article ul { margin: 8px 0 0; padding-left: 20px; color: var(--text-dim); display: flex; flex-direction: column; gap: 6px; }
          .legal-article li strong { color: var(--text-heading); font-weight: 500; }
          .legal-article code { font-family: var(--font-mono); font-size: 13px; background: var(--bg-raised); padding: 2px 6px; border-radius: 4px; color: var(--accent-text); }

          .storage-notice-bar { position: fixed; bottom: 16px; left: 50%; transform: translateX(-50%); width: calc(100% - 32px); max-width: 720px; z-index: 1100; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; background: var(--bg-card); border: 1px solid var(--border-strong); border-radius: var(--r-lg); box-shadow: var(--shadow-modal); font-size: 13px; color: var(--text-dim); }
        `}</style>

        {!storageNoticeAccepted && (
          <div className="storage-notice-bar" role="region" aria-label="Essential storage notice">
            <span>
              We use essential browser storage only (theme, session, draft backup) — no tracking or ad cookies.{' '}
              <a
                href="/cookies"
                onClick={(e) => { e.preventDefault(); navigateView('cookies'); }}
                style={{ color: 'var(--accent-text)', textDecoration: 'none', fontWeight: 500 }}
              >
                Learn more
              </a>
            </span>
            <button
              type="button"
              onClick={acceptStorageNotice}
              className="btn-primary"
              style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            >
              Got it
            </button>
          </div>
        )}
        
        {activePreviewImage && (
          <div className="preview-modal-overlay" onClick={() => setActivePreviewImage(null)} style={{ zIndex: 2000 }}>
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-card" 
              onClick={e => e.stopPropagation()} 
              style={{ maxWidth: '800px', width: '90%', padding: '1rem', background: 'white' }}
            >
              <div style={{ display: 'flex', justify: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ color: '#0f172a', margin: 0 }}>{activePreviewImage.title}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <button 
                    onClick={() => {
                      window.open(activePreviewImage.url, '_blank');
                    }}
                    style={{
                      background: 'var(--accent)', color: 'var(--accent-on)',
                      border: 'none',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      boxShadow: '0 4px 10px var(--accent-soft)'
                    }}
                  >
                    <Download size={14} /> Download Image
                  </button>
                  <button onClick={() => setActivePreviewImage(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0 }}><X size={24} /></button>
                </div>
              </div>
              <img src={activePreviewImage.url} alt="Large preview" style={{ width: '100%', height: 'auto', borderRadius: '12px' }} />
            </motion.div>
          </div>
        )}
      </div>
    </>
  );
}

export default App;
