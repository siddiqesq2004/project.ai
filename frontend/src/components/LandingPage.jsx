import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useScroll, useSpring, useInView } from 'framer-motion';
import {
  ArrowRight, CheckCircle2, ChevronDown,
  Cpu, BookOpen, Presentation, Shield,
  Activity, Terminal, GitBranch, BarChart3,
  Check, ArrowUp, X, CheckCheck, Atom,
  Sun, Moon, Bot, Brain, Zap, Radio,
  ShieldCheck, ScanEye, Dna, Car, Microscope, Layers
} from 'lucide-react';

const EASE_OUT = [0.22, 1, 0.36, 1];

/* Smooth animated numeric counter with tabular figures */
function AnimatedCounter({ target, suffix = '', prefix = '', duration = 1200, decimals = 0 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-40px' });

  useEffect(() => {
    if (!isInView) return;
    let startTime = null;
    let animationFrameId;

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(eased * target);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        setCount(target);
      }
    };

    animationFrameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isInView, target, duration]);

  const displayValue = decimals > 0
    ? count.toFixed(decimals)
    : Math.floor(count).toLocaleString();

  return (
    <span ref={ref} className="stat-value-animated tabular-nums">
      {prefix}{displayValue}{suffix}
    </span>
  );
}

/* Interactive Hero Workbench Domains */
const heroDomains = [
  {
    id: 'robotics',
    name: 'Autonomous Robotics',
    badge: 'Sensor Fusion · DGAT-v2',
    topology: 'Dynamic Graph Attention Network (DGAT-v2)',
    description: 'Multi-modal spatial-temporal weighting across LiDAR point clouds, 4D FMCW radar, and stereo vision.',
    metrics: [
      { label: 'Perception fidelity', value: '96.8%', sub: '+12.4% vs Kalman' },
      { label: 'Edge TPU latency', value: '11.2 ms', sub: '60 fps real-time' },
      { label: 'Gap formulations', value: '8', sub: 'IEEE baseline' }
    ],
    nodes: ['LiDAR Pts', '4D Radar', 'Stereo Vision', 'DGAT Attention', 'Fused State'],
    codeSnippet: `// DGAT-v2: Multi-Modal Spatio-Temporal Sensor Fusion
class DynamicGraphAttention(nn.Module):
    def __init__(self, in_features=128, heads=8):
        super().__init__()
        self.att = MultiHeadGraphAttention(heads, in_features)
        self.temporal_gru = nn.GRU(in_features * heads, 256)

    def forward(self, lidar_pts, radar_doppler, camera_embed):
        graph = construct_spatial_graph(lidar_pts, radar_doppler)
        node_weights = self.att(graph, camera_embed)
        return self.temporal_gru(node_weights)  # 96.8% perception fidelity`
  },
  {
    id: 'quantum',
    name: 'Post-Quantum Crypto',
    badge: 'Lattice NTT · Level 5',
    topology: 'Kyber-1024 / NTRU Lattice Ring Co-Processor',
    description: 'Hardware-accelerated Number Theoretic Transform pipeline for quantum-resistant key encapsulation.',
    metrics: [
      { label: 'Quantum security', value: '256-bit', sub: 'NIST Level 5' },
      { label: 'FPGA throughput', value: '48.2k/s', sub: 'Co-processor' },
      { label: 'Complexity proof', value: 'Ring-LWE', sub: 'Polynomial reduction' }
    ],
    nodes: ['Entropy Source', 'Sampler R_q', 'NTT-1024 Engine', 'Error Vector', 'IND-CCA2 Cipher'],
    codeSnippet: `// Kyber-1024: Post-Quantum NTT Polynomial Co-Processor
void poly_ntt_accel(poly *r, const poly *a, const int16_t zetas[128]) {
    for (int len = 128; len >= 2; len >>= 1) {
        for (int start = 0; start < 256; start += 2 * len) {
            int16_t zeta = zetas[--k];
            #pragma HLS PIPELINE II=1
            fqmul_butterfly(&r->coeffs[j], &r->coeffs[j+len], zeta);
        }
    } // Verified NIST Round 3 parameter compliance`
  },
  {
    id: 'bci',
    name: 'Neural BCI Decoding',
    badge: 'Conformer-XL · 64-Ch',
    topology: 'Spatial-Temporal Conformer (EEG-Conformer-XL)',
    description: 'Self-attentive neural decoding classifying 4-class motor imagery from 64-channel scalp potentials.',
    metrics: [
      { label: 'Motor decoding', value: '93.4%', sub: '4-class intention' },
      { label: 'Ocular filtering', value: '+14.8 dB', sub: 'Artifact attenuation' },
      { label: 'Telemetry lag', value: '8.4 ms', sub: 'Prosthetic control' }
    ],
    nodes: ['64-Ch Scalp EEG', 'CSP Filter', 'Spatial Conv2D', 'Temporal Conformer', 'Motor Intent'],
    codeSnippet: `// EEG-Conformer: Motor Imagery Neural Decoder
class EEGConformerDecoder(nn.Module):
    def __init__(self, channels=64, classes=4):
        super().__init__()
        self.spatial_conv = nn.Conv2d(1, 40, (channels, 1), bias=False)
        self.temporal_mhsa = ConformerEncoderBlock(embed_dim=40, heads=4)
        self.classifier = nn.Linear(40 * 64, classes)

    def decode(self, scalp_potentials):
        x = self.spatial_conv(scalp_potentials)
        x = self.temporal_mhsa(x)  # +14.8 dB artifact attenuation
        return F.softmax(self.classifier(x.flatten(1)), dim=-1)`
  }
];

/* Engineering domains marquee — Lucide line icons, zero emojis */
const marqueeItems = [
  { label: 'Autonomous robotics and sensor fusion', Icon: Bot },
  { label: 'Post-quantum lattice cryptography', Icon: Atom },
  { label: 'Brain-computer interface EEG decoding', Icon: Brain },
  { label: 'Smart grid and microgrid energy IoT', Icon: Zap },
  { label: 'Satellite constellations and 6G beamforming', Icon: Radio },
  { label: 'Zero-trust cyber-physical architecture', Icon: ShieldCheck },
  { label: 'Edge AI and TensorRT neural acceleration', Icon: ScanEye },
  { label: 'Deep genomic and protein sequence analysis', Icon: Dna },
  { label: 'Connected autonomous vehicles (V2X)', Icon: Car },
  { label: 'Finite element nanomaterial dynamics', Icon: Microscope }
];

/* Comparison matrix */
const comparisonPoints = [
  {
    feature: 'Thesis document structuring',
    traditional: 'Disjointed conversational text with shallow bullet points',
    projectAi: 'Full 8-chapter academic format with formal technical phrasing'
  },
  {
    feature: 'Mathematical and algorithmic rigor',
    traditional: 'Unverified equations and missing complexity analysis',
    projectAi: 'Structured formulations with explicit algorithmic complexity bounds'
  },
  {
    feature: 'Architecture flowcharts and topologies',
    traditional: 'No vector diagrams or hardware pipeline schematics',
    projectAi: 'Native SVG vector flowcharts and Graphviz node architectures'
  },
  {
    feature: 'Simulation and quantitative benchmarks',
    traditional: 'Static prose without reproducible benchmark curves',
    projectAi: 'Synthetic benchmark generation with multi-scenario charts'
  },
  {
    feature: 'Presentation and report deliverables',
    traditional: 'Manual copy-pasting into blank slides and documents',
    projectAi: 'One-click Word report (.doc), defense deck (.pptx), and code ZIP'
  }
];

export default function LandingPage({ onOpenAuth, isLoggedIn, onOpenStudio, theme = 'dark', onToggleTheme, onNavigateLegal }) {
  const [activePhase, setActivePhase] = useState(0);
  const [openFaq, setOpenFaq] = useState(null);
  const [activeDomain, setActiveDomain] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 32,
    restDelta: 0.001
  });

  const handleDomainChange = (index) => {
    if (index === activeDomain) return;
    setIsSimulating(true);
    setActiveDomain(index);
    setTimeout(() => setIsSimulating(false), 320);
  };

  const phases = [
    {
      num: '01',
      tag: 'Phase 01',
      title: 'Problem gap identification',
      summary: 'Structured literature gap analysis, scope boundaries, and domain benchmark baselines.',
      details: [
        'Formulates 5 to 8 scoped problem statements tailored to the domain',
        'Defines theoretical constraints and practical deployment limits',
        'Aligns phrasing with IEEE and university thesis standards'
      ],
      sampleOutput: {
        title: 'Sensor fusion under atmospheric attenuation',
        code: `// Theoretical boundary formulation
const targetTolerance = 0.0024;  // 99.7% confidence interval
const attenuationIndex = alpha * Math.exp(-lambda * z);
return solveOptimalFiltering(lidar, radar, camera);`
      }
    },
    {
      num: '02',
      tag: 'Phase 02',
      title: 'Methodology and architecture',
      summary: 'Algorithmic pipelines, formal specifications, and step-by-step system blueprints.',
      details: [
        'Selects graph topologies or classical estimation pipelines',
        'Documents algorithmic complexity and runtime bounds',
        'Produces complete architectural specifications for implementation'
      ],
      sampleOutput: {
        title: 'Dynamic Graph Attention Network (DGAT)',
        code: `digraph Architecture {
  rankdir=LR;
  SensorArray -> GraphConstruction;
  GraphConstruction -> GATEncoder;
  GATEncoder -> DynamicAttention -> FusionOutput;
}`
      }
    },
    {
      num: '03',
      tag: 'Phase 03',
      title: 'Simulation and performance graphs',
      summary: 'Multi-scenario benchmark simulations, chart configs, and architecture flowcharts.',
      details: [
        'Simulates accuracy, latency, and error margins across conditions',
        'Generates Chart.js bar, radar, and line plot configurations',
        'Renders clean architecture diagrams embedded into the report'
      ],
      sampleOutput: {
        title: 'Perception accuracy across weather scenarios',
        code: `Benchmark metrics:
- Clear conditions:  96.8% accuracy  (142 ms latency)
- Heavy rain:        89.7% accuracy  (138 ms latency)
- Dense fog:         91.5% accuracy  (141 ms latency)`
      }
    },
    {
      num: '04',
      tag: 'Phase 04',
      title: 'Synthesis and multi-format export',
      summary: 'Chapter compilation, defense presentation slides, and source code ZIP packaging.',
      details: [
        'Compiles 7 to 8 structured technical chapters with inline editing',
        'Builds formatted PowerPoint defense decks (.pptx) automatically',
        'Bundles Word report, slide deck, diagrams, and code into one ZIP'
      ],
      sampleOutput: {
        title: 'Deliverable package manifest',
        code: `Output archive contents:
[ok] Report.doc             (8 chapters, styled, with figures)
[ok] Presentation.pptx      (8 defense slides)
[ok] Source_Code.zip        (Simulation modules)`
      }
    }
  ];

  const faqs = [
    {
      q: 'What format are the final research deliverables provided in?',
      a: 'Project AI compiles a formatted Microsoft Word document (.doc) with structured headings, styling, and embedded figures, alongside an 8-slide PowerPoint (.pptx) defense deck and boilerplate source code inside a single downloadable ZIP archive.'
    },
    {
      q: 'How does the 4-phase academic pipeline ensure structure and rigor?',
      a: 'Instead of generating disconnected text in one prompt, the workbench moves sequentially through problem formulation, methodology selection, simulation data, and chapter synthesis so every section shares consistent context.'
    },
    {
      q: 'Is my research idea and project data private?',
      a: 'Your projects and session tokens are stored in a dedicated relational database with authentication checks. Student drafts are isolated per account.'
    },
    {
      q: 'Can I edit the generated chapters and figures before exporting?',
      a: 'Yes. The studio includes an inline rich-text editor, image upload controls, and per-chapter regeneration so you can adjust every section to match your supervisor requirements.'
    },
    {
      q: 'How are API credits and token costs tracked?',
      a: 'Each student account includes a configurable institutional credit limit. The admin dashboard tracks input tokens, output tokens, and exact USD spend per user in real time.'
    }
  ];

  return (
    <div style={{ position: 'relative', overflowX: 'hidden', background: 'var(--bg-color)', color: 'var(--text-main)' }}>
      {/* Top Scroll Progress Hairline */}
      <motion.div className="scroll-progress-bar" style={{ scaleX }} />

      {/* Sticky Navigation */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="nav-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <img src="/logo.png" alt="Project AI" className="nav-brand-img" />
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span className="nav-brand-title">Project AI</span>
              <span className="nav-brand-tag">Research Workbench</span>
            </div>
          </div>

          <nav className="nav-links" aria-label="Primary">
            <a href="#how-it-works">Pipeline</a>
            <a href="#features">Capabilities</a>
            <a href="#comparison">Compare</a>
            <a href="#faq">FAQ</a>
            <a href="#institutional">Security</a>
          </nav>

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

            {isLoggedIn ? (
              <button className="btn-primary" onClick={onOpenStudio}>
                <span>Open studio</span>
                <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            ) : (
              <>
                <button className="btn-ghost" onClick={() => onOpenAuth('login')}>
                  <span>Sign in</span>
                </button>
                <button className="btn-primary" onClick={() => onOpenAuth('signup')}>
                  <span>Get started</span>
                  <ArrowRight size={15} strokeWidth={1.5} />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EASE_OUT }}
          className="hero-eyebrow"
        >
          <span className="hero-eyebrow-dot" />
          <span>00 · Academic research and thesis synthesis workbench</span>
        </motion.div>

        <motion.h1
          className="hero-title"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.05, ease: EASE_OUT }}
        >
          Structured research synthesis for engineering scholars
        </motion.h1>

        <motion.p
          className="hero-subtitle"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.1, ease: EASE_OUT }}
        >
          Formulate research gaps, select system methodologies, compile benchmark figures, and export formatted Word reports, defense slide decks, and simulation code.
        </motion.p>

        <motion.div
          className="hero-cta-row"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.15, ease: EASE_OUT }}
        >
          {isLoggedIn ? (
            <button className="btn-primary" onClick={onOpenStudio}>
              <span>Continue to studio</span>
              <ArrowRight size={16} strokeWidth={1.5} />
            </button>
          ) : (
            <>
              <button className="btn-primary" onClick={() => onOpenAuth('signup')}>
                <span>Start research project</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
              <a href="#how-it-works" className="btn-secondary">
                <span>View 4-phase pipeline</span>
              </a>
            </>
          )}
        </motion.div>

        {/* Interactive Research Workbench Preview */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: 0.2, ease: EASE_OUT }}
        >
          <div className="hero-sim-card">
            <div className="hero-sim-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--border-strong)', display: 'inline-block' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--border-strong)', display: 'inline-block' }} />
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--border-strong)', display: 'inline-block' }} />
                </div>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  project.rademics.ai/sandbox/{heroDomains[activeDomain].id}
                </span>
              </div>

              <div className="hero-sim-tabs">
                {heroDomains.map((dom, idx) => (
                  <button
                    key={dom.id}
                    type="button"
                    className={`hero-sim-tab ${activeDomain === idx ? 'active' : ''}`}
                    onClick={() => handleDomainChange(idx)}
                  >
                    {idx === 0 && <Cpu size={14} strokeWidth={1.5} />}
                    {idx === 1 && <Atom size={14} strokeWidth={1.5} />}
                    {idx === 2 && <Activity size={14} strokeWidth={1.5} />}
                    <span>{dom.name}</span>
                  </button>
                ))}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: isSimulating ? 'var(--warning)' : 'var(--positive)',
                    display: 'inline-block'
                  }}
                />
                <span>{isSimulating ? 'Updating preview' : 'Interactive sample'}</span>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeDomain}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="hero-sim-body"
              >
                {/* Left Panel: Topology & Metrics */}
                <div className="hero-sim-panel">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                      <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--accent-text)' }}>
                        {heroDomains[activeDomain].badge}
                      </span>
                      <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--positive)' }}>
                        Verified schema
                      </span>
                    </div>

                    <h3 style={{ fontSize: 18, color: 'var(--text-heading)', fontWeight: 500, margin: 0 }}>
                      {heroDomains[activeDomain].topology}
                    </h3>
                    <p style={{ fontSize: 14, color: 'var(--text-dim)', margin: 0, lineHeight: 1.55 }}>
                      {heroDomains[activeDomain].description}
                    </p>

                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--r-md)', padding: 12 }}>
                      <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: 8 }}>
                        Pipeline vector nodes
                      </div>
                      <div className="sim-flow-container">
                        {heroDomains[activeDomain].nodes.map((node, nIdx) => (
                          <React.Fragment key={nIdx}>
                            <div className={`sim-flow-node ${nIdx === 3 ? 'active-node' : ''}`}>
                              {nIdx === 3 && <Layers size={12} strokeWidth={1.5} style={{ color: 'var(--accent-text)' }} />}
                              <span>{node}</span>
                            </div>
                            {nIdx < heroDomains[activeDomain].nodes.length - 1 && (
                              <span className="sim-flow-arrow">→</span>
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="hero-sim-metric-row">
                    {heroDomains[activeDomain].metrics.map((m, mIdx) => (
                      <div key={mIdx} className="hero-sim-metric-pill">
                        <div className="hero-sim-metric-val">{m.value}</div>
                        <div className="hero-sim-metric-lbl">{m.label}</div>
                        <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--accent-text)', marginTop: 4 }}>{m.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Panel: Code Kernel & Export Bar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
                  <div style={{ background: 'var(--bg-deep)', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', padding: 16, flex: 1, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 10, marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Terminal size={14} strokeWidth={1.5} style={{ color: 'var(--text-muted)' }} />
                        <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-dim)' }}>Synthesized core kernel</span>
                      </div>
                      <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--positive)' }}>Sample pass</span>
                    </div>
                    <pre style={{ margin: 0, color: 'var(--text-main)', fontFamily: 'var(--font-mono)', fontSize: 12, lineHeight: 1.65, overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                      {heroDomains[activeDomain].codeSnippet}
                    </pre>
                  </div>

                  <div style={{ background: 'var(--bg-color)', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <CheckCheck size={16} strokeWidth={1.5} style={{ color: 'var(--positive)', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-heading)' }}>Deliverable bundle ready</div>
                        <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Report.doc · Presentation.pptx · Source_Code.zip</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ height: 34, padding: '0 14px', fontSize: 13 }}
                      onClick={() => (isLoggedIn ? onOpenStudio() : onOpenAuth('signup'))}
                    >
                      <span>Simulate</span>
                      <ArrowRight size={13} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      </section>

      {/* Engineering Domains Marquee */}
      <section className="marquee-wrapper" aria-label="Supported research domains">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems].map(({ label, Icon }, idx) => (
            <div key={idx} className="marquee-item">
              <span className="marquee-icon-dot">
                <Icon size={14} strokeWidth={1.5} />
              </span>
              <span>{label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Stats Strip (Numbers only) */}
      <section className="container" style={{ paddingTop: 0, paddingBottom: 48 }}>
        <div className="stats-strip-modern">
          <div className="stat-card-modern">
            <AnimatedCounter target={4} suffix="-phase" />
            <div className="stat-label-modern">Structured pipeline</div>
          </div>
          <div className="stat-card-modern">
            <AnimatedCounter target={8} />
            <div className="stat-label-modern">Chapters per report</div>
          </div>
          <div className="stat-card-modern">
            <AnimatedCounter target={3} />
            <div className="stat-label-modern">Export formats (.doc/.pptx/.zip)</div>
          </div>
          <div className="stat-card-modern">
            <AnimatedCounter target={15} suffix="+" />
            <div className="stat-label-modern">Engineering domains</div>
          </div>
          <div className="stat-card-modern">
            <AnimatedCounter target={0} />
            <div className="stat-label-modern">Ad trackers</div>
          </div>
        </div>
      </section>

      {/* 01 · Interactive 4-Phase Pipeline */}
      <section id="how-it-works" className="container" style={{ paddingTop: 64, paddingBottom: 64 }}>
        <div className="section-header">
          <span className="section-tag">01 · Methodology</span>
          <h2 className="section-title">The 4-phase academic pipeline</h2>
          <p className="section-desc">
            Rather than outputting unstructured text in a single turn, Project AI guides researchers through four sequential stages.
          </p>
        </div>

        <div className="roadmap-container">
          <div className="roadmap-tabs">
            {phases.map((p, idx) => (
              <button
                key={idx}
                type="button"
                className={`roadmap-tab-btn ${activePhase === idx ? 'active' : ''}`}
                onClick={() => setActivePhase(idx)}
              >
                <div className="tab-phase-num">{p.tag}</div>
                <div className="tab-phase-title">{p.title}</div>
                <div className="tab-phase-summary">{p.summary}</div>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activePhase}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE_OUT }}
              className="roadmap-preview-card"
            >
              <div style={{ display: 'grid', gap: 24 }}>
                <div>
                  <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--accent-text)', marginBottom: 8 }}>
                    {phases[activePhase].tag} · Active stage
                  </div>
                  <h3 style={{ fontSize: 24, fontWeight: 500, marginBottom: 8, color: 'var(--text-heading)' }}>
                    {phases[activePhase].title}
                  </h3>
                  <p style={{ color: 'var(--text-dim)', fontSize: 15, marginBottom: 20, lineHeight: 1.6 }}>
                    {phases[activePhase].summary}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {phases[activePhase].details.map((d, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <Check size={16} strokeWidth={1.5} style={{ color: 'var(--accent-text)', marginTop: 3, flexShrink: 0 }} />
                        <span style={{ fontSize: 14, color: 'var(--text-dim)' }}>{d}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ background: 'var(--bg-deep)', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', padding: 20, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: 10, marginBottom: 12, gap: 12 }}>
                    <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-heading)' }}>
                      {phases[activePhase].sampleOutput.title}
                    </span>
                    <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>Sample output</span>
                  </div>
                  <pre style={{ margin: 0, color: 'var(--text-dim)', fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.65, overflowX: 'auto', whiteSpace: 'pre-wrap' }}>
                    {phases[activePhase].sampleOutput.code}
                  </pre>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 02 · Capabilities Grid */}
      <section id="features" className="container" style={{ paddingTop: 48, paddingBottom: 64 }}>
        <div className="section-header">
          <span className="section-tag">02 · Capabilities</span>
          <h2 className="section-title">Built for publication-grade documentation</h2>
          <p className="section-desc">
            Tools for engineering students, postgraduate scholars, and research labs preparing thesis reports and defense decks.
          </p>
        </div>

        <div className="bento-grid">
          <div className="bento-card col-span-2">
            <div className="bento-icon-wrapper">
              <BookOpen size={18} strokeWidth={1.5} />
            </div>
            <h3 className="bento-title">Full 8-chapter academic synthesis</h3>
            <p className="bento-desc">
              Generates structured technical chapters from literature review and problem formulation to methodology, implementation, experimental results, and future work.
            </p>
            <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              <span>IEEE phrasing</span>
              <span>·</span>
              <span>Inline rich-text editor</span>
              <span>·</span>
              <span>Per-chapter regeneration</span>
            </div>
          </div>

          <div className="bento-card">
            <div className="bento-icon-wrapper">
              <GitBranch size={18} strokeWidth={1.5} />
            </div>
            <h3 className="bento-title">Architecture flowcharts</h3>
            <p className="bento-desc">
              Renders vector diagrams and Graphviz topologies illustrating data streams, sensor pipelines, and system modules.
            </p>
          </div>

          <div className="bento-card">
            <div className="bento-icon-wrapper">
              <BarChart3 size={18} strokeWidth={1.5} />
            </div>
            <h3 className="bento-title">Simulation benchmarks</h3>
            <p className="bento-desc">
              Produces structured accuracy, latency, and comparative performance datasets alongside uploaded experimental figures.
            </p>
          </div>

          <div className="bento-card col-span-2">
            <div className="bento-icon-wrapper">
              <Presentation size={18} strokeWidth={1.5} />
            </div>
            <h3 className="bento-title">Automated defense presentation (.pptx)</h3>
            <p className="bento-desc">
              Compiles an 8-slide PowerPoint deck formatted for project vivas, academic defenses, and reviews with concise talking points and key figures.
            </p>
            <div style={{ marginTop: 16, display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
              <span>Native .pptx XML</span>
              <span>·</span>
              <span>8 structured slides</span>
              <span>·</span>
              <span>One-click ZIP export</span>
            </div>
          </div>

          <div className="bento-card">
            <div className="bento-icon-wrapper">
              <Shield size={18} strokeWidth={1.5} />
            </div>
            <h3 className="bento-title">Isolated SQLite storage</h3>
            <p className="bento-desc">
              Projects, accounts, and usage logs run on a dedicated relational database with token-authenticated sessions.
            </p>
          </div>

          <div className="bento-card col-span-2">
            <div className="bento-icon-wrapper">
              <Cpu size={18} strokeWidth={1.5} />
            </div>
            <h3 className="bento-title">Real-time token and credit tracking</h3>
            <p className="bento-desc">
              Logs input tokens, output tokens, and exact USD spend per student account so institutional API budgets remain predictable.
            </p>
          </div>
        </div>
      </section>

      {/* 03 · Comparison Matrix */}
      <section id="comparison" className="comparison-section">
        <div className="section-header">
          <span className="section-tag">03 · Comparison</span>
          <h2 className="section-title">Generic chatbots vs Project AI</h2>
          <p className="section-desc">
            Conversational tools stop at unstructured prose. Project AI manages the entire deliverable pipeline from gap selection to packaged files.
          </p>
        </div>

        <div className="comparison-grid">
          <div className="comparison-card-basic">
            <div style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--negative)', marginBottom: 12 }}>
              Conversational LLMs
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 500, color: 'var(--text-heading)', marginBottom: 6 }}>
              Generic chatbots
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 20 }}>
              Built for short Q&A and brainstorming, not structured thesis deliverables.
            </p>

            <div>
              {comparisonPoints.map((pt, idx) => (
                <div key={idx} className="comparison-item">
                  <X size={16} strokeWidth={1.5} style={{ color: 'var(--negative)', marginTop: 3, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-heading)', marginBottom: 2 }}>{pt.feature}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{pt.traditional}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="comparison-card-highlight">
            <div className="comparison-badge-pro">
              <span>Project AI Engine</span>
            </div>
            <h3 style={{ fontSize: 20, fontWeight: 500, color: 'var(--text-heading)', marginBottom: 6 }}>
              Academic research workbench
            </h3>
            <p style={{ fontSize: 14, color: 'var(--text-dim)', marginBottom: 20 }}>
              Four-phase structured workflow producing formatted reports, slides, and code.
            </p>

            <div>
              {comparisonPoints.map((pt, idx) => (
                <div key={idx} className="comparison-item">
                  <CheckCheck size={16} strokeWidth={1.5} style={{ color: 'var(--positive)', marginTop: 3, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-heading)', marginBottom: 2 }}>{pt.feature}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-dim)', lineHeight: 1.5 }}>{pt.projectAi}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 24 }}>
              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%' }}
                onClick={() => (isLoggedIn ? onOpenStudio() : onOpenAuth('signup'))}
              >
                <span>Open research studio</span>
                <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 04 · FAQ */}
      <section id="faq" className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        <div className="section-header">
          <span className="section-tag">04 · Questions</span>
          <h2 className="section-title">Frequently asked questions</h2>
          <p className="section-desc">
            Key details on deliverable formats, privacy, editing controls, and token limits.
          </p>
        </div>

        <div className="faq-container">
          {faqs.map((f, index) => {
            const isOpen = openFaq === index;
            return (
              <div key={index} className="faq-item">
                <button
                  type="button"
                  className="faq-question"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  aria-expanded={isOpen}
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    size={16}
                    strokeWidth={1.5}
                    style={{
                      color: 'var(--text-muted)',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
                      flexShrink: 0
                    }}
                  />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                      className="faq-answer"
                    >
                      {f.a}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* Final CTA */}
      <section className="container" style={{ paddingTop: 0, paddingBottom: 32 }}>
        <div className="cta-banner">
          <h2 style={{ fontSize: 'clamp(28px, 3.4vw, 38px)', fontWeight: 500, marginBottom: 12, color: 'var(--text-heading)' }}>
            Start your next research report
          </h2>
          <p style={{ color: 'var(--text-dim)', fontSize: 16, maxWidth: 540, margin: '0 auto 24px', lineHeight: 1.6 }}>
            Go from topic title and domain to structured chapters, defense slides, and source code in one workspace.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            {isLoggedIn ? (
              <button type="button" className="btn-primary" onClick={onOpenStudio}>
                <span>Open project studio</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => onOpenAuth('signup')}>
                <span>Create student account</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer id="institutional" className="landing-footer">
        <div className="footer-inner-wrapper">
          <div className="footer-grid">
            <div className="footer-col-brand">
              <div className="footer-brand" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} style={{ cursor: 'pointer' }}>
                <img src="/logo.png" alt="Project AI" className="nav-brand-img" />
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span className="nav-brand-title">Project AI</span>
                  <span className="nav-brand-tag">Rademics</span>
                </div>
              </div>

              <p className="footer-brand-desc">
                Academic research and synthesis workbench for scholars, engineering candidates, and research labs.
              </p>

              <div className="footer-status-pill">
                <span className="footer-status-dot" />
                <span className="footer-status-text">All systems operational</span>
              </div>
            </div>

            <div className="footer-col">
              <div className="footer-col-title">Pipeline</div>
              <ul className="footer-links">
                <li><a href="#how-it-works" onClick={() => setActivePhase(0)}>01 Problem formulation</a></li>
                <li><a href="#how-it-works" onClick={() => setActivePhase(1)}>02 Methodology</a></li>
                <li><a href="#how-it-works" onClick={() => setActivePhase(2)}>03 Simulation and plots</a></li>
                <li><a href="#how-it-works" onClick={() => setActivePhase(3)}>04 Synthesis and export</a></li>
              </ul>
            </div>

            <div className="footer-col">
              <div className="footer-col-title">Domains</div>
              <ul className="footer-links">
                <li><span>Computer science and AI</span></li>
                <li><span>Robotics and autonomy</span></li>
                <li><span>Biomedical engineering</span></li>
                <li><span>Embedded systems and IoT</span></li>
              </ul>
            </div>

            <div className="footer-col">
              <div className="footer-col-title">Legal &amp; privacy</div>
              <ul className="footer-links">
                <li><a href="/privacy" onClick={(e) => { e.preventDefault(); onNavigateLegal && onNavigateLegal('privacy'); }}>Privacy policy</a></li>
                <li><a href="/terms" onClick={(e) => { e.preventDefault(); onNavigateLegal && onNavigateLegal('terms'); }}>Terms &amp; conditions</a></li>
                <li><a href="/cookies" onClick={(e) => { e.preventDefault(); onNavigateLegal && onNavigateLegal('cookies'); }}>Cookies policy</a></li>
                <li><a href="/refund-policy" onClick={(e) => { e.preventDefault(); onNavigateLegal && onNavigateLegal('refund'); }}>Refund policy</a></li>
              </ul>
            </div>
          </div>

          <div className="footer-badges-row">
            <div className="footer-badge">
              <Shield size={14} strokeWidth={1.5} className="footer-badge-icon" />
              <span>HTTPS / TLS encrypted</span>
            </div>
            <div className="footer-badge">
              <CheckCircle2 size={14} strokeWidth={1.5} className="footer-badge-icon" />
              <span>DPDP Act 2023 aligned</span>
            </div>
            <div className="footer-badge">
              <span>A product of <strong>RAD Group of Companies Pvt Ltd</strong> · Coimbatore, Tamil Nadu, India · <a href="mailto:info@rademics.ai" style={{ color: 'var(--accent-text)', textDecoration: 'none' }}>info@rademics.ai</a></span>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <div className="footer-copyright">
              © {new Date().getFullYear()} Rademics Research AI · A product of RAD Group of Companies Pvt Ltd
            </div>

            <div className="footer-bottom-links">
              <a href="#how-it-works">Pipeline</a>
              <span className="footer-dot-sep">·</span>
              <a href="#features">Capabilities</a>
              <span className="footer-dot-sep">·</span>
              <a href="#faq">FAQ</a>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="footer-back-to-top"
              >
                <span>Back to top</span>
                <ArrowUp size={13} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
