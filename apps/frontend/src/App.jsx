import { useEffect, useState } from "react";

import { api } from "./lib/api.js";

const emptyAuthForm = {
  companyName: "",
  companySlug: "",
  name: "",
  email: "",
  password: "",
};

function formatCurrency(value) {
  if (!value) {
    return "N/A";
  }

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function App() {
  const [mode, setMode] = useState("login");
  const [health, setHealth] = useState(null);
  const [authForm, setAuthForm] = useState(emptyAuthForm);
  const [session, setSession] = useState(null);
  const [summary, setSummary] = useState(null);
  const [leads, setLeads] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [selectedPluginKey, setSelectedPluginKey] = useState("");
  const [payloadText, setPayloadText] = useState("{}");
  const [filters, setFilters] = useState({ search: "", status: "", source: "" });
  const [pageLoading, setPageLoading] = useState(true);
  const [leadLoading, setLeadLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  const [deletingLeadId, setDeletingLeadId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadDashboard(nextFilters = filters) {
    if (!api.getToken()) {
      setPageLoading(false);
      return;
    }

    setPageLoading(true);
    setError("");

    try {
      const [sessionData, summaryData, leadData, integrationData] = await Promise.all([
        api.session(),
        api.dashboard(),
        api.leads(nextFilters),
        api.integrations(),
      ]);

      setSession(sessionData);
      setSummary(summaryData);
      setLeads(leadData.leads || []);
      setIntegrations(integrationData.integrations || []);

      if (!selectedPluginKey && integrationData.integrations?.length) {
        const plugin = integrationData.integrations[0];
        setSelectedPluginKey(plugin.key);
        setPayloadText(JSON.stringify(plugin.samplePayload, null, 2));
      }
    } catch (loadError) {
      api.clearToken();
      setSession(null);
      setError(loadError.message);
    } finally {
      setPageLoading(false);
    }
  }

  async function loadLeads(nextFilters = filters) {
    if (!api.getToken()) {
      return;
    }

    setLeadLoading(true);

    try {
      const data = await api.leads(nextFilters);
      setLeads(data.leads || []);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLeadLoading(false);
    }
  }

  useEffect(() => {
    async function bootstrap() {
      try {
        const data = await api.health();
        setHealth(data);

        if (data?.demoCredentials) {
          setAuthForm((current) => ({
            ...current,
            companySlug: data.demoCredentials.companySlug,
            email: data.demoCredentials.email,
            password: data.demoCredentials.password,
          }));
        }
      } catch {
        setHealth({ mode: "unknown" });
      }

      if (api.getToken()) {
        await loadDashboard();
      } else {
        setPageLoading(false);
      }
    }

    bootstrap();
  }, []);

  useEffect(() => {
    loadLeads(filters);
  }, [filters.search, filters.status, filters.source]);

  function updateAuthForm(event) {
    const { name, value } = event.target;
    setAuthForm((current) => ({ ...current, [name]: value }));
  }

  function updateFilters(event) {
    const { name, value } = event.target;
    setFilters((current) => ({ ...current, [name]: value }));
  }

  function selectPlugin(pluginKey) {
    setSelectedPluginKey(pluginKey);
    const plugin = integrations.find((item) => item.key === pluginKey);

    if (plugin) {
      setPayloadText(JSON.stringify(plugin.samplePayload, null, 2));
    }
  }

  function useDemoCredentials() {
    if (!health?.demoCredentials) {
      return;
    }

    setMode("login");
    setAuthForm((current) => ({
      ...current,
      companySlug: health.demoCredentials.companySlug,
      email: health.demoCredentials.email,
      password: health.demoCredentials.password,
    }));
  }

  async function submitAuth(event) {
    event.preventDefault();
    setAuthLoading(true);
    setError("");
    setMessage("");

    try {
      const response =
        mode === "login" ? await api.login(authForm) : await api.register(authForm);

      api.setToken(response.token);
      setSession({ user: response.user, tenant: response.tenant });
      await loadDashboard();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function updateLeadStatus(leadId, status) {
    setError("");
    setMessage("");

    try {
      await api.updateLead(leadId, { status });
      setMessage("Lead updated.");
      await loadDashboard();
    } catch (updateError) {
      setError(updateError.message);
    }
  }

  async function sendTestLead() {
    setSendLoading(true);
    setError("");
    setMessage("");

    try {
      const parsedPayload = JSON.parse(payloadText);
      await api.sendTestLead(selectedPluginKey, parsedPayload);
      setMessage("Raw lead stored in MongoDB and structured lead stored in Supabase.");
      await loadDashboard();
    } catch (sendError) {
      setError(sendError.message);
    } finally {
      setSendLoading(false);
    }
  }

  async function removeLead(leadId, leadName) {
    const confirmed = window.confirm(`Delete ${leadName || "this lead"}?`);

    if (!confirmed) {
      return;
    }

    setDeletingLeadId(leadId);
    setError("");
    setMessage("");

    try {
      await api.deleteLead(leadId);
      setMessage("Lead deleted from structured CRM data.");
      await loadDashboard();
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setDeletingLeadId("");
    }
  }

  function logout() {
    api.clearToken();
    setSession(null);
    setSummary(null);
    setLeads([]);
    setIntegrations([]);
    setError("");
    setMessage("");
  }

  const selectedPlugin = integrations.find((item) => item.key === selectedPluginKey);

  if (!session) {
    return (
      <div className="page">
        <div className="auth-layout">
          <section className="card hero-card">
            <h1>KodeMelon Lead Pipeline</h1>
            <p className="muted">
              Simple multi-tenant system where raw leads go to MongoDB and structured data goes to
              Supabase.
            </p>
            <div className="list-box">
              <div>1. Login with JWT</div>
              <div>2. Capture raw lead from an integration</div>
              <div>3. Save structured lead automatically</div>
              <div>4. Keep future scraper support open</div>
            </div>
            <p className="muted">
              Mode: <span className="mode-pill">{health?.mode || "loading"}</span>
            </p>
          </section>

          <section className="card form-card">
            <div className="row">
              <button
                type="button"
                className={mode === "login" ? "primary" : ""}
                onClick={() => setMode("login")}
              >
                Login
              </button>
              <button
                type="button"
                className={mode === "register" ? "primary" : ""}
                onClick={() => setMode("register")}
              >
                Register
              </button>
            </div>

            <form className="form" onSubmit={submitAuth}>
              {mode === "register" ? (
                <>
                  <label>
                    <span>Company Name</span>
                    <input
                      name="companyName"
                      value={authForm.companyName}
                      onChange={updateAuthForm}
                      placeholder="KodeMelon"
                      required
                    />
                  </label>
                  <label>
                    <span>Company Slug</span>
                    <input
                      name="companySlug"
                      value={authForm.companySlug}
                      onChange={updateAuthForm}
                      placeholder="kodemelon"
                    />
                  </label>
                  <label>
                    <span>Your Name</span>
                    <input
                      name="name"
                      value={authForm.name}
                      onChange={updateAuthForm}
                      required
                    />
                  </label>
                </>
              ) : (
                <label>
                  <span>Company Slug</span>
                  <input
                    name="companySlug"
                    value={authForm.companySlug}
                    onChange={updateAuthForm}
                    placeholder="kodemelon"
                  />
                </label>
              )}

              <label>
                <span>Email</span>
                <input
                  type="email"
                  name="email"
                  value={authForm.email}
                  onChange={updateAuthForm}
                  required
                />
              </label>

              <label>
                <span>Password</span>
                <input
                  type="password"
                  name="password"
                  value={authForm.password}
                  onChange={updateAuthForm}
                  required
                />
              </label>

              <button type="submit" className="primary" disabled={authLoading}>
                {authLoading ? "Please wait..." : mode === "login" ? "Login" : "Create tenant"}
              </button>
            </form>

            {health?.demoCredentials ? (
              <div className="helper-box">
                <p className="small">Demo: admin@kodemelon.test / Password123!</p>
                <button type="button" onClick={useDemoCredentials}>
                  Use demo credentials
                </button>
              </div>
            ) : null}

            {error ? <div className="notice error">{error}</div> : null}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <section className="card header-card">
        <div className="row wrap">
          <div>
            <h1>{session.tenant?.name}</h1>
            <p className="muted">
              Logged in as {session.user?.email} |{" "}
              <span className="mode-pill">{health?.mode === "demo" ? "Demo mode" : "Live mode"}</span>
            </p>
          </div>
          <div className="row">
            <button type="button" onClick={() => loadDashboard()}>
              Refresh
            </button>
            <button type="button" onClick={logout}>
              Logout
            </button>
          </div>
        </div>
      </section>

      {error ? <div className="notice error">{error}</div> : null}
      {message ? <div className="notice success">{message}</div> : null}

      <section className="stats">
        <div className="card stat">
          <strong>{summary?.metrics?.rawLeads ?? 0}</strong>
          <span>Raw Leads in MongoDB</span>
        </div>
        <div className="card stat">
          <strong>{summary?.metrics?.structuredLeads ?? 0}</strong>
          <span>Structured Leads in Supabase</span>
        </div>
        <div className="card stat">
          <strong>{summary?.metrics?.integrations ?? 0}</strong>
          <span>Integration Plugins</span>
        </div>
        <div className="card stat">
          <strong>{summary?.metrics?.futureScraperReady ? "Yes" : "No"}</strong>
          <span>Scraper Ready</span>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card main-card">
          <div className="row wrap">
            <h2>Structured Leads</h2>
            <div className="filters">
              <input
                name="search"
                value={filters.search}
                onChange={updateFilters}
                placeholder="Search"
              />
              <select name="status" value={filters.status} onChange={updateFilters}>
                <option value="">All Status</option>
                <option value="new">new</option>
                <option value="contacted">contacted</option>
                <option value="qualified">qualified</option>
                <option value="won">won</option>
              </select>
              <select name="source" value={filters.source} onChange={updateFilters}>
                <option value="">All Source</option>
                {integrations.map((integration) => (
                  <option key={integration.key} value={integration.key}>
                    {integration.key}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Source</th>
                  <th>Budget</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pageLoading || leadLoading ? (
                  <tr>
                    <td colSpan="5">Loading...</td>
                  </tr>
                ) : leads.length ? (
                  leads.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <div>{lead.name}</div>
                        <div className="small muted">{lead.city || "-"}</div>
                      </td>
                      <td>{lead.sourceName}</td>
                      <td>{formatCurrency(lead.budget)}</td>
                      <td>
                        <select
                          value={lead.status}
                          onChange={(event) => updateLeadStatus(lead.id, event.target.value)}
                        >
                          <option value="new">new</option>
                          <option value="contacted">contacted</option>
                          <option value="qualified">qualified</option>
                          <option value="won">won</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="danger"
                          onClick={() => removeLead(lead.id, lead.name)}
                          disabled={deletingLeadId === lead.id}
                        >
                          {deletingLeadId === lead.id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5">No leads found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card side-card">
          <h2>Integration Test</h2>
          <p className="small muted">
            Sending a test lead saves the raw payload in MongoDB and the structured lead in
            Supabase.
          </p>

          <label>
            <span>Lead Source</span>
            <select value={selectedPluginKey} onChange={(event) => selectPlugin(event.target.value)}>
              {integrations.map((integration) => (
                <option key={integration.key} value={integration.key}>
                  {integration.label}
                </option>
              ))}
            </select>
          </label>

          {selectedPlugin ? (
            <p className="small muted">Webhook: {selectedPlugin.webhookUrl}</p>
          ) : null}

          <label>
            <span>Payload</span>
            <textarea value={payloadText} onChange={(event) => setPayloadText(event.target.value)} />
          </label>

          <button type="button" className="primary" onClick={sendTestLead} disabled={sendLoading}>
            {sendLoading ? "Sending..." : "Send test lead"}
          </button>
        </section>
      </div>

      <section className="card info-card">
        <h2>System Behaviour</h2>
        <div className="simple-list">
          <div className="list-item">Raw payload is stored first in MongoDB.</div>
          <div className="list-item">Normalized lead is stored in Supabase.</div>
          <div className="list-item">Plugin architecture is ready for future scraper input.</div>
          <div className="list-item">
            Available plugins: {integrations.map((integration) => integration.label).join(", ")}
          </div>
        </div>
      </section>
    </div>
  );
}
