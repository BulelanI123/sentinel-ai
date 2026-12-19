
import { useState, useEffect } from "react";
import {
  Activity, Shield, ShieldAlert, ShieldCheck, BrainCircuit,
  LayoutDashboard, Crosshair, FileText, Settings, Bell,
  Search, Zap, Globe, ChevronRight, Clock, Menu, X,
  RefreshCw, Download, Server, Network, AlertTriangle,
  Eye, ClipboardList, SlidersHorizontal
} from "lucide-react";

import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

import "./App.css";

const API_URL = "https://sentinel-ai-api-g6w2.onrender.com";

const chartData = [
  { time: "00:00", threats: 12, events: 35 },
  { time: "04:00", threats: 18, events: 42 },
  { time: "08:00", threats: 15, events: 50 },
  { time: "12:00", threats: 34, events: 75 },
  { time: "16:00", threats: 22, events: 59 },
  { time: "20:00", threats: 45, events: 90 },
  { time: "24:00", threats: 28, events: 65 },
];

const navigation = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Threat Detection", icon: Crosshair },
  { name: "AI Analyst", icon: BrainCircuit },
  { name: "Network Monitor", icon: Globe },
  { name: "Incident Reports", icon: FileText },
];

function App() {
  const [active, setActive] = useState("Overview");
  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [analysed, setAnalysed] = useState(false);

  const [securityEvents, setSecurityEvents] = useState([]);
  const [apiStatus, setApiStatus] = useState("Connecting");
  const [loading, setLoading] = useState(false);

  const [autoRefresh, setAutoRefresh] = useState(false);
  const [minimumAlertScore, setMinimumAlertScore] = useState(35);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const [stats, setStats] = useState({
    total_events: null,
    high_risk_events: null,
    low_risk_events: null,
    average_risk_score: null,
  });

  async function loadDashboard() {
    setLoading(true);

    try {
      const [eventsResponse, statsResponse] = await Promise.all([
        fetch(`${API_URL}/api/threats`),
        fetch(`${API_URL}/api/stats`),
      ]);

      if (!eventsResponse.ok || !statsResponse.ok) {
        throw new Error("Could not retrieve dashboard data.");
      }

      const eventsData = await eventsResponse.json();
      const statsData = await statsResponse.json();

      setSecurityEvents(
        eventsData.map(event => ({
          id: `EVT-${event.id}`,
          name: (event.event_type || "unknown event").replaceAll("_", " "),
          ip: event.source_ip || "Unknown",
          severity: event.risk_level || "LOW",
          time: event.analysed_at
            ? new Date(event.analysed_at).toLocaleString()
            : "Unknown",
          riskScore: event.risk_score ?? 0,
          threats: event.threats_detected ?? [],
        }))
      );

      setStats(statsData);
      setApiStatus("Online");
    } catch (error) {
      console.error("SENTINEL API:", error);
      setApiStatus("Offline");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = window.setInterval(loadDashboard, 30000);

    return () => window.clearInterval(interval);
  }, [autoRefresh]);

  const events = securityEvents.filter(event =>
    `${event.name} ${event.ip} ${event.severity} ${event.id}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function navigateTo(page) {
    setActive(page);
    setMobileOpen(false);
    setSearch("");
  }

  return (
    <div className="app">
      <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Shield size={24} />
          </div>

          <div>
            <h1>SENTINEL<span>AI</span></h1>
            <small>SECURITY INTELLIGENCE</small>
          </div>

          <button
            className="close-menu"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>

        <div className="workspace">
          <div className="workspace-icon">S</div>
          <div>
            <strong>Security Workspace</strong>
            <small>Personal environment</small>
          </div>
        </div>

        <p className="nav-label">PLATFORM</p>

        <nav>
          {navigation.map(item => {
            const Icon = item.icon;

            return (
              <button
                key={item.name}
                className={`nav-item ${active === item.name ? "selected" : ""}`}
                onClick={() => navigateTo(item.name)}
              >
                <Icon size={18} />
                {item.name}

                {item.name === "Threat Detection" && (
                  <span className="nav-count">
                    {stats.total_events ?? 0}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <p className="nav-label management-label">MANAGEMENT</p>

        <button
          className={`nav-item ${active === "Settings" ? "selected" : ""}`}
          onClick={() => navigateTo("Settings")}
        >
          <Settings size={18} />
          Settings
        </button>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span
              className={`online-dot ${
                apiStatus === "Offline" ? "offline-dot" : ""
              }`}
            />
            <div>
              <strong>API {apiStatus}</strong>
              <small>Backend connection</small>
            </div>
          </div>

          <div className="user-profile">
            <div className="avatar">BS</div>
            <div>
              <strong>Security Admin</strong>
              <small>Administrator</small>
            </div>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-toggle"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu />
            </button>

            Workspace <span>/</span> <strong>{active}</strong>
          </div>

          <div className="top-actions">
            <span className="demo-label"><i /> DEMO ENVIRONMENT</span>

            <button
              className="bell"
              title="View security events"
              onClick={() => navigateTo("Threat Detection")}
            >
              <Bell size={19} />
            </button>

            <div className="avatar">BS</div>
          </div>
        </header>

        {active === "Overview" && (
          <Overview
            stats={stats}
            events={events}
            apiStatus={apiStatus}
            loading={loading}
            analysed={analysed}
            setAnalysed={setAnalysed}
            search={search}
            setSearch={setSearch}
            onRefresh={loadDashboard}
            onViewAll={() => navigateTo("Threat Detection")}
            onOpenAnalyst={() => navigateTo("AI Analyst")}
          />
        )}

        {active === "Threat Detection" && (
          <ThreatDetection
            events={securityEvents}
            loading={loading}
            onRefresh={loadDashboard}
          />
        )}

        {active === "AI Analyst" && (
          <AIAnalyst
            events={securityEvents}
            stats={stats}
            onRefresh={loadDashboard}
            loading={loading}
          />
        )}

        {active === "Network Monitor" && (
          <NetworkMonitor
            events={securityEvents}
            onRefresh={loadDashboard}
            loading={loading}
            minimumAlertScore={minimumAlertScore}
          />
        )}

        {active === "Incident Reports" && (
          <IncidentReports
            events={securityEvents}
            stats={stats}
            onRefresh={loadDashboard}
            loading={loading}
          />
        )}

        {active === "Settings" && (
          <SettingsPage
            autoRefresh={autoRefresh}
            setAutoRefresh={setAutoRefresh}
            minimumAlertScore={minimumAlertScore}
            setMinimumAlertScore={setMinimumAlertScore}
            notificationsEnabled={notificationsEnabled}
            setNotificationsEnabled={setNotificationsEnabled}
            apiStatus={apiStatus}
          />
        )}
      </main>
    </div>
  );
}

function Overview({
  stats, events, apiStatus, loading, analysed, setAnalysed,
  search, setSearch, onRefresh, onViewAll, onOpenAnalyst
}) {
  return (
    <div className="content">
      <section className="welcome">
        <div>
          <div className="eyebrow">SECURITY OPERATIONS CENTRE</div>
          <h2>Security <span>Overview</span></h2>
          <p>
            Monitor your environment, investigate threats and stay ahead
            of suspicious activity.
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setAnalysed(false);
            setSearch("");
            onRefresh();
          }}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh dashboard"}
        </button>
      </section>

      <section className="protection-banner">
        <div className="protection-icon">
          <ShieldCheck size={25} />
        </div>

        <div>
          <strong>
            {apiStatus === "Online"
              ? "Backend connection established"
              : apiStatus === "Offline"
                ? "Backend connection unavailable"
                : "Connecting to security backend"}
          </strong>

          <p>
            Dashboard statistics and security events are retrieved
            from your backend database.
          </p>
        </div>

        <span className="protected">
          ● {apiStatus === "Online" ? "CONNECTED" : apiStatus.toUpperCase()}
        </span>
      </section>

      <section className="stats">
        <Stat title="Security Events" value={stats.total_events} icon={Activity} color="purple" />
        <Stat title="High-Risk Threats" value={stats.high_risk_events} icon={ShieldAlert} color="red" />
        <Stat title="Low-Risk Events" value={stats.low_risk_events} icon={ShieldCheck} color="green" />
        <Stat title="Average Risk Score" value={stats.average_risk_score} icon={Zap} color="orange" />
      </section>

      <section className="middle-grid">
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <h3>Threat Activity</h3>
              <p>Illustrative security trends</p>
            </div>
            <span className="period">Demo data</span>
          </div>

          <div className="legend">
            <span>● Threats detected</span>
            <span>● Total events</span>
          </div>

          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="purpleFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9874ff" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#9874ff" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid stroke="#293044" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="time" stroke="#858da2" tickLine={false} axisLine={false} />
                <YAxis stroke="#858da2" tickLine={false} axisLine={false} />

                <Tooltip
                  contentStyle={{
                    background: "#171e2e",
                    border: "1px solid #30384b",
                    borderRadius: 8
                  }}
                />

                <Area type="monotone" dataKey="events" stroke="#42a5ff" fill="transparent" strokeWidth={2} />
                <Area type="monotone" dataKey="threats" stroke="#9874ff" fill="url(#purpleFill)" strokeWidth={2.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel ai-panel">
          <div className="ai-title">
            <BrainCircuit size={23} />
            <div>
              <h3>Security Analyst</h3>
              <small>SECURITY INTELLIGENCE</small>
            </div>
            <span>● READY</span>
          </div>

          <div className="ai-intro">
            <div className="sparkle">✦</div>
            <h3>Your security intelligence, simplified.</h3>
            <p>
              Review recorded security events and understand potential
              risks using the SENTINEL analyst module.
            </p>
          </div>

          <div className="insight">
            <small>✦ OBSERVATION</small>
            <p>
              {analysed
                ? `${stats.high_risk_events ?? 0} high-risk events are available for investigation.`
                : `${stats.total_events ?? 0} recorded security events are available for review.`}
            </p>
          </div>

          <button className="ai-button" onClick={onOpenAnalyst}>
            <BrainCircuit size={16} />
            Open security analyst
            <ChevronRight size={16} />
          </button>

          <small className="disclaimer">
            RULE-BASED ANALYST · NOT GENERATIVE AI
          </small>
        </div>
      </section>

      <section className="bottom-grid">
        <div className="panel events-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Security Events</h3>
              <p>Review detected activity</p>
            </div>

            <button className="view-all" onClick={onViewAll}>
              VIEW ALL →
            </button>
          </div>

          <div className="search-field">
            <Search size={16} />
            <input
              placeholder="Search security events..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>EVENT</th>
                  <th>SOURCE IP</th>
                  <th>SEVERITY</th>
                  <th>DETECTED</th>
                </tr>
              </thead>

              <tbody>
                {events.map(event => (
                  <tr key={event.id}>
                    <td>
                      <strong>{event.name}</strong>
                      <small>{event.id}</small>
                    </td>
                    <td className="ip">{event.ip}</td>
                    <td><SeverityBadge severity={event.severity} /></td>
                    <td className="time">
                      <Clock size={13} /> {event.time}
                    </td>
                  </tr>
                ))}

                {events.length === 0 && (
                  <tr><td colSpan="4">No matching events.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel infrastructure">
          <div className="panel-heading">
            <div>
              <h3>Infrastructure</h3>
              <p>Demonstration environment</p>
            </div>
            <Globe size={19} />
          </div>

          {[
            ["Application server", "API service"],
            ["Database", "SQLite database"],
            ["Network monitor", "Recorded event data"],
            ["Security engine", "Rule-based detection"]
          ].map(([name, detail]) => (
            <div className="infra-row" key={name}>
              <div>
                <strong>{name}</strong>
                <small>{detail}</small>
              </div>
              <span>DEMO</span>
            </div>
          ))}

          <div className="infra-footer">
            <i /> Demonstration environment active
          </div>
        </div>
      </section>

      <Footer label="SECURITY OPERATIONS" />
    </div>
  );
}

function ThreatDetection({ events, onRefresh, loading }) {
  const [severity, setSeverity] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedEvent, setSelectedEvent] = useState(null);

  const filteredEvents = events.filter(event => {
    const matchesSeverity = severity === "ALL" || event.severity === severity;
    const matchesSearch =
      `${event.name} ${event.ip} ${event.id}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesSeverity && matchesSearch;
  });

  const counts = {
    ALL: events.length,
    HIGH: events.filter(e => e.severity === "HIGH").length,
    MEDIUM: events.filter(e => e.severity === "MEDIUM").length,
    LOW: events.filter(e => e.severity === "LOW").length,
    CRITICAL: events.filter(e => e.severity === "CRITICAL").length,
  };

  return (
    <div className="content">
      <PageHeader
        eyebrow="SECURITY OPERATIONS CENTRE"
        title="Threat Detection"
        description="Investigate recorded security events and identify potential threats."
        onRefresh={onRefresh}
        loading={loading}
      />

      <section className="stats">
        <Stat title="Total Events" value={counts.ALL} icon={Activity} color="purple" />
        <Stat title="Critical Events" value={counts.CRITICAL} icon={ShieldAlert} color="red" />
        <Stat title="High-Risk Events" value={counts.HIGH} icon={ShieldAlert} color="orange" />
        <Stat title="Low-Risk Events" value={counts.LOW} icon={ShieldCheck} color="green" />
      </section>

      <section className="panel events-panel" style={{ marginTop: 24 }}>
        <div className="panel-heading">
          <div>
            <h3>Security Event Explorer</h3>
            <p>{filteredEvents.length} matching events</p>
          </div>
        </div>

        <div className="search-field">
          <Search size={16} />
          <input
            placeholder="Search event, IP address or ID..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-row">
          {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map(level => (
            <button
              key={level}
              onClick={() => setSeverity(level)}
              className={`filter-button ${severity === level ? "filter-active" : ""}`}
            >
              {level} ({counts[level]})
            </button>
          ))}
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>EVENT</th>
                <th>SOURCE IP</th>
                <th>SEVERITY</th>
                <th>RISK SCORE</th>
                <th>DETECTED</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {filteredEvents.map(event => (
                <tr key={event.id}>
                  <td>
                    <strong>{event.name}</strong>
                    <small>{event.id}</small>
                  </td>
                  <td className="ip">{event.ip}</td>
                  <td><SeverityBadge severity={event.severity} /></td>
                  <td>{event.riskScore}</td>
                  <td className="time">{event.time}</td>
                  <td>
                    <button className="ai-button" onClick={() => setSelectedEvent(event)}>
                      <Eye size={15} /> Inspect
                    </button>
                  </td>
                </tr>
              ))}

              {filteredEvents.length === 0 && (
                <tr><td colSpan="6">No matching security events found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedEvent && (
        <Modal onClose={() => setSelectedEvent(null)} title="Security Event Details">
          <p><strong>Event:</strong> {selectedEvent.name}</p>
          <p><strong>Event ID:</strong> {selectedEvent.id}</p>
          <p><strong>Source IP:</strong> {selectedEvent.ip}</p>
          <p><strong>Severity:</strong> {selectedEvent.severity}</p>
          <p><strong>Risk score:</strong> {selectedEvent.riskScore}</p>
          <p><strong>Detected:</strong> {selectedEvent.time}</p>

          <div style={{ marginTop: 20 }}>
            <strong>Detected indicators</strong>
            {selectedEvent.threats?.length > 0 ? (
              <ul>
                {selectedEvent.threats.map((threat, index) => (
                  <li key={index}>{threat}</li>
                ))}
              </ul>
            ) : (
              <p>No additional indicators recorded.</p>
            )}
          </div>

          <p className="muted">
            This record was retrieved from the SENTINEL AI security database.
            Further investigation may be required.
          </p>
        </Modal>
      )}

      <Footer label="THREAT DETECTION MODULE" />
    </div>
  );
}

function AIAnalyst({ events, stats, onRefresh, loading }) {
  const [analysis, setAnalysis] = useState(null);
  const [analysing, setAnalysing] = useState(false);
  const [error, setError] = useState("");

  async function runAnalysis() {
    if (!events.length) {
      setError("No security events are available to analyse.");
      return;
    }

    setAnalysing(true);
    setError("");
    setAnalysis(null);

    try {
      const reports = await Promise.all(
        events.map(async event => {
          const eventId = Number(
            String(event.id).replace(/^EVT-/, "")
          );

          if (!Number.isInteger(eventId) || eventId <= 0) {
            throw new Error(`Invalid event ID: ${event.id}`);
          }

          const response = await fetch(
            `${API_URL}/api/analyst/analyse/${eventId}`,
            { method: "POST" }
          );

          if (!response.ok) {
            throw new Error(
              `Analysis failed for ${event.id}: HTTP ${response.status}`
            );
          }

          return response.json();
        })
      );

      const high = reports.filter(
        r => ["HIGH", "CRITICAL"].includes(r.risk_level)
      ).length;

      const medium = reports.filter(
        r => r.risk_level === "MEDIUM"
      ).length;

      const low = reports.filter(
        r => r.risk_level === "LOW"
      ).length;

      setAnalysis({
        generatedAt: new Date().toLocaleString(),
        total: reports.length,
        high,
        medium,
        low,
        reports,
        indicators: [
          ...new Set(
            reports.flatMap(r => r.threats_identified || [])
          )
        ],
        recommendations: [
          ...new Set(
            reports.flatMap(r => r.recommendations || [])
          )
        ]
      });
    } catch (err) {
      console.error("SENTINEL Analyst:", err);
      setError(err.message || "Unable to generate analysis.");
    } finally {
      setAnalysing(false);
    }
  }

  return (
    <div className="content">
      <PageHeader
        eyebrow="SECURITY INTELLIGENCE"
        title="AI Analyst"
        description="Investigate recorded security events using the SENTINEL backend analyst."
        onRefresh={onRefresh}
        loading={loading}
      />

      <div className="panel analyst-hero">
        <div className="analyst-icon">
          <BrainCircuit size={34} />
        </div>

        <div>
          <h3>Security Analysis Workspace</h3>
          <p>
            Review individual security assessments, identify indicators
            and prioritise investigations.
          </p>
          <span className="demo-label">
            <i /> BACKEND ANALYST · RULE-BASED ENGINE
          </span>
        </div>

        <button
          className="primary-button"
          onClick={runAnalysis}
          disabled={analysing || loading || events.length === 0}
        >
          <BrainCircuit size={17} />
          {analysing ? "Analysing..." : "Generate analysis"}
        </button>
      </div>

      {error && (
        <div className="panel">
          <p>{error}</p>
        </div>
      )}

      <section className="stats">
        <Stat title="Events Analysed" value={analysis?.total ?? stats.total_events} icon={Activity} color="purple" />
        <Stat title="High Risk" value={analysis?.high ?? stats.high_risk_events} icon={ShieldAlert} color="red" />
        <Stat title="Medium Risk" value={analysis?.medium ?? "—"} icon={AlertTriangle} color="orange" />
        <Stat title="Low Risk" value={analysis?.low ?? stats.low_risk_events} icon={ShieldCheck} color="green" />
      </section>

      {analysis ? (
        <div className="panel analysis-results">
          <div className="panel-heading">
            <div>
              <h3>Analysis Results</h3>
              <p>Generated {analysis.generatedAt}</p>
            </div>
            <span className="period">COMPLETED</span>
          </div>

          <h4>Security observations</h4>
          <p>
            The backend analyst reviewed {analysis.total} events:
            {" "}{analysis.high} high or critical,
            {" "}{analysis.medium} medium and
            {" "}{analysis.low} low risk.
          </p>

          <h4>Individual Event Assessments</h4>

          {analysis.reports.map(report => (
            <div className="analysis-event" key={report.event_id}>
              <h4>
                Event #{report.event_id} · {report.risk_level}
              </h4>
              <p>{report.assessment}</p>
              <p><strong>Source IP:</strong> {report.source_ip}</p>
              <p><strong>Risk score:</strong> {report.risk_score}/100</p>
              <p><strong>Priority:</strong> {report.priority}</p>
              <p>
                <strong>Human review required:</strong>{" "}
                {report.requires_human_review ? "Yes" : "No"}
              </p>
            </div>
          ))}

          <h4>Recorded Indicators</h4>
          {analysis.indicators.length > 0 ? (
            <ul>
              {analysis.indicators.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p>No additional indicators recorded.</p>
          )}

          <h4>Recommended Actions</h4>
          {analysis.recommendations.length > 0 ? (
            <ul>
              {analysis.recommendations.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p>No additional recommendations.</p>
          )}

          <p className="muted">
            Analysis is produced by the internal rule-based analyst.
            It is not a generative AI assessment and requires human review.
          </p>
        </div>
      ) : (
        <div className="panel empty-panel">
          <BrainCircuit size={35} />
          <h3>Ready to analyse security events</h3>
          <p>
            Generate an assessment for every recorded event.
          </p>
          <button
            className="ai-button"
            onClick={runAnalysis}
            disabled={analysing || loading || events.length === 0}
          >
            {analysing ? "Analysing..." : "Generate analysis"}
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      <Footer label="SECURITY ANALYST MODULE" />
    </div>
  );
}

function NetworkMonitor({ events, onRefresh, loading, minimumAlertScore }) {
  const [search, setSearch] = useState("");

  const ipGroups = events.reduce((groups, event) => {
    const ip = event.ip || "Unknown";

    if (!groups[ip]) {
      groups[ip] = {
        ip,
        total: 0,
        high: 0,
        latest: event.time,
        highestScore: 0,
      };
    }

    groups[ip].total += 1;

    if (["HIGH", "CRITICAL"].includes(event.severity)) {
      groups[ip].high += 1;
    }

    groups[ip].highestScore = Math.max(
      groups[ip].highestScore,
      event.riskScore || 0
    );

    return groups;
  }, {});

  const networkEntries = Object.values(ipGroups).filter(entry =>
    entry.ip.toLowerCase().includes(search.toLowerCase())
  );

  const flaggedEvents = events.filter(
    event => (event.riskScore || 0) >= minimumAlertScore
  );

  return (
    <div className="content">
      <PageHeader
        eyebrow="NETWORK INTELLIGENCE"
        title="Network Monitor"
        description="Explore source IP addresses and network-related security events recorded by the backend."
        onRefresh={onRefresh}
        loading={loading}
      />

      <section className="protection-banner">
        <div className="protection-icon">
          <Network size={24} />
        </div>
        <div>
          <strong>Recorded event monitoring</strong>
          <p>
            This module summarises source IP addresses from stored
            security events. It does not capture live network traffic.
          </p>
        </div>
        <span className="protected">DEMO DATA</span>
      </section>

      <section className="stats">
        <Stat title="Unique IP Addresses" value={Object.keys(ipGroups).length} icon={Globe} color="purple" />
        <Stat title="Recorded Events" value={events.length} icon={Activity} color="green" />
        <Stat title="Flagged Events" value={flaggedEvents.length} icon={ShieldAlert} color="red" />
        <Stat title="High-Risk Events" value={events.filter(e => ["HIGH", "CRITICAL"].includes(e.severity)).length} icon={AlertTriangle} color="orange" />
      </section>

      <section className="panel events-panel" style={{ marginTop: 24 }}>
        <div className="panel-heading">
          <div>
            <h3>Source IP Explorer</h3>
            <p>Grouped view of recorded source addresses</p>
          </div>
        </div>

        <div className="search-field">
          <Search size={16} />
          <input
            placeholder="Search IP addresses..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>SOURCE IP</th>
                <th>TOTAL EVENTS</th>
                <th>HIGH-RISK EVENTS</th>
                <th>HIGHEST SCORE</th>
                <th>LATEST EVENT</th>
              </tr>
            </thead>

            <tbody>
              {networkEntries.map(entry => (
                <tr key={entry.ip}>
                  <td className="ip">{entry.ip}</td>
                  <td>{entry.total}</td>
                  <td>{entry.high}</td>
                  <td>{entry.highestScore}</td>
                  <td className="time">{entry.latest}</td>
                </tr>
              ))}

              {networkEntries.length === 0 && (
                <tr><td colSpan="5">No matching IP addresses found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel events-panel" style={{ marginTop: 24 }}>
        <div className="panel-heading">
          <div>
            <h3>Flagged Network Events</h3>
            <p>Events with risk scores of {minimumAlertScore} or higher</p>
          </div>
        </div>

        <EventTable events={flaggedEvents} />
      </section>

      <Footer label="NETWORK EVENT MONITOR" />
    </div>
  );
}

function IncidentReports({ events, stats, onRefresh, loading }) {
  const [report, setReport] = useState(null);

  function generateReport() {
    const high = events.filter(
      event => ["HIGH", "CRITICAL"].includes(event.severity)
    );

    const medium = events.filter(event => event.severity === "MEDIUM");
    const low = events.filter(event => event.severity === "LOW");

    setReport({
      generatedAt: new Date().toLocaleString(),
      total: events.length,
      high: high.length,
      medium: medium.length,
      low: low.length,
      events: [...events],
      averageRisk: stats.average_risk_score ?? 0,
    });
  }

  function downloadReport() {
    if (!report) return;

    const lines = [
      "SENTINEL AI - SECURITY INCIDENT REPORT",
      `Generated: ${report.generatedAt}`,
      "",
      "SUMMARY",
      `Total events: ${report.total}`,
      `High/Critical events: ${report.high}`,
      `Medium events: ${report.medium}`,
      `Low events: ${report.low}`,
      `Average risk score: ${report.averageRisk}`,
      "",
      "RECORDED EVENTS",
      ...report.events.map(event =>
        `${event.id} | ${event.name} | ${event.ip} | ${event.severity} | Score: ${event.riskScore} | ${event.time}`
      ),
      "",
      "This report is generated from the SENTINEL AI demonstration database.",
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "sentinel-ai-incident-report.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  return (
    <div className="content">
      <PageHeader
        eyebrow="SECURITY DOCUMENTATION"
        title="Incident Reports"
        description="Generate and export summaries of recorded security events."
        onRefresh={onRefresh}
        loading={loading}
      />

      <div className="panel report-generator">
        <div className="report-icon">
          <ClipboardList size={30} />
        </div>

        <div>
          <h3>Security Incident Report Generator</h3>
          <p>
            Create a summary using the events currently stored in
            your SENTINEL AI database.
          </p>
        </div>

        <button className="primary-button" onClick={generateReport}>
          <FileText size={16} />
          Generate report
        </button>
      </div>

      {report ? (
        <div className="panel report-results">
          <div className="panel-heading">
            <div>
              <h3>Security Incident Report</h3>
              <p>Generated {report.generatedAt}</p>
            </div>

            <button className="ai-button" onClick={downloadReport}>
              <Download size={16} />
              Download report
            </button>
          </div>

          <section className="stats">
            <Stat title="Total Events" value={report.total} icon={Activity} color="purple" />
            <Stat title="High/Critical" value={report.high} icon={ShieldAlert} color="red" />
            <Stat title="Medium Risk" value={report.medium} icon={AlertTriangle} color="orange" />
            <Stat title="Low Risk" value={report.low} icon={ShieldCheck} color="green" />
          </section>

          <div className="report-summary">
            <h4>Executive Summary</h4>
            <p>
              This report contains {report.total} recorded security events.
              There are {report.high} high or critical events,
              {` ${report.medium} medium-risk events`} and
              {` ${report.low} low-risk events`}.
              The average recorded risk score is {report.averageRisk}.
            </p>

            <h4>Event Register</h4>
            <EventTable events={report.events} />
          </div>

          <p className="muted">
            This report reflects the information available in the
            demonstration database at the time of generation.
          </p>
        </div>
      ) : (
        <div className="panel empty-panel">
          <FileText size={35} />
          <h3>No report generated yet</h3>
          <p>
            Generate a report to view a summary of your recorded
            security events and export it as a text file.
          </p>
        </div>
      )}

      <Footer label="INCIDENT REPORTING MODULE" />
    </div>
  );
}

function SettingsPage({
  autoRefresh, setAutoRefresh,
  minimumAlertScore, setMinimumAlertScore,
  notificationsEnabled, setNotificationsEnabled,
  apiStatus
}) {
  return (
    <div className="content">
      <PageHeader
        eyebrow="WORKSPACE MANAGEMENT"
        title="Settings"
        description="Configure local dashboard preferences and monitoring thresholds."
      />

      <div className="panel settings-panel">
        <div className="panel-heading">
          <div>
            <h3>Dashboard Preferences</h3>
            <p>These preferences apply to this browser session.</p>
          </div>
          <SlidersHorizontal size={20} />
        </div>

        <div className="setting-row">
          <div>
            <strong>Automatic dashboard refresh</strong>
            <p>Refresh dashboard data every 30 seconds.</p>
          </div>

          <label className="setting-toggle">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={e => setAutoRefresh(e.target.checked)}
            />
            <span>{autoRefresh ? "Enabled" : "Disabled"}</span>
          </label>
        </div>

        <div className="setting-row">
          <div>
            <strong>High-risk alert display</strong>
            <p>Enable or disable the dashboard notification preference.</p>
          </div>

          <label className="setting-toggle">
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={e => setNotificationsEnabled(e.target.checked)}
            />
            <span>{notificationsEnabled ? "Enabled" : "Disabled"}</span>
          </label>
        </div>

        <div className="setting-row">
          <div>
            <strong>Minimum risk score</strong>
            <p>
              Set the threshold used by the Network Monitor flagged-event view.
            </p>
          </div>

          <select
            className="settings-select"
            value={minimumAlertScore}
            onChange={e => setMinimumAlertScore(Number(e.target.value))}
          >
            <option value={20}>20 - Low</option>
            <option value={35}>35 - Medium</option>
            <option value={50}>50 - Elevated</option>
            <option value={70}>70 - High</option>
          </select>
        </div>
      </div>

      <div className="panel settings-panel">
        <div className="panel-heading">
          <div>
            <h3>System Information</h3>
            <p>Current application configuration</p>
          </div>
          <Server size={20} />
        </div>

        <div className="infra-row">
          <div>
            <strong>Application</strong>
            <small>SENTINEL AI</small>
          </div>
          <span>VERSION 1.0</span>
        </div>

        <div className="infra-row">
          <div>
            <strong>Backend API</strong>
            <small>{API_URL}</small>
          </div>
          <span>{apiStatus.toUpperCase()}</span>
        </div>

        <div className="infra-row">
          <div>
            <strong>Database</strong>
            <small>SQLite local database</small>
          </div>
          <span>CONFIGURED</span>
        </div>

        <div className="infra-row">
          <div>
            <strong>Detection engine</strong>
            <small>Rule-based event analysis</small>
          </div>
          <span>ACTIVE</span>
        </div>
      </div>

      <div className="panel settings-panel">
        <h3>About SENTINEL AI</h3>
        <p>
          SENTINEL AI is a cybersecurity demonstration platform for
          recording, analysing and reviewing security events.
        </p>
        <p className="muted">
          Dashboard preferences are temporary and reset when the
          application session is restarted. These settings do not change
          backend security policies.
        </p>
      </div>

      <Footer label="WORKSPACE SETTINGS" />
    </div>
  );
}

function EventTable({ events }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>EVENT</th>
            <th>SOURCE IP</th>
            <th>SEVERITY</th>
            <th>RISK SCORE</th>
            <th>DETECTED</th>
          </tr>
        </thead>

        <tbody>
          {events.map(event => (
            <tr key={event.id}>
              <td>
                <strong>{event.name}</strong>
                <small>{event.id}</small>
              </td>
              <td className="ip">{event.ip}</td>
              <td><SeverityBadge severity={event.severity} /></td>
              <td>{event.riskScore}</td>
              <td className="time">{event.time}</td>
            </tr>
          ))}

          {events.length === 0 && (
            <tr><td colSpan="5">No recorded events available.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function Stat({ title, value, icon: Icon, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={21} />
      </div>

      <div>
        <p>{title}</p>
        <h3>{value === null || value === undefined ? "—" : value}</h3>
      </div>
    </div>
  );
}

function SeverityBadge({ severity }) {
  return (
    <span className={`severity ${(severity || "low").toLowerCase()}`}>
      {severity || "LOW"}
    </span>
  );
}

function PageHeader({ eyebrow, title, description, onRefresh, loading }) {
  return (
    <section className="welcome">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      {onRefresh && (
        <button
          className="primary-button"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh data"}
        </button>
      )}
    </section>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="panel modal-panel"
        onClick={e => e.stopPropagation()}
      >
        <div className="panel-heading">
          <div>
            <h3>{title}</h3>
          </div>

          <button
            className="bell"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>

        {children}

        <button className="primary-button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

function Footer({ label }) {
  return (
    <footer>
      © 2026 SENTINEL AI
      <span>{label}</span>
    </footer>
  );
}

export default App;
