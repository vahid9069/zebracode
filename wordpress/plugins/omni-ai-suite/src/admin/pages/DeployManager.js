import { createElement, useState, useEffect, useRef } from '@wordpress/element';
import { Card, CardBody, CardHeader, Button, Spinner, Notice, TextControl, CheckboxControl } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { apiFetch } from '../utils/api';
import SocialBroadcastCard from '../components/SocialBroadcastCard';
import AudioTtsCard from '../components/AudioTtsCard';

export default function DeployManager() {
  const [subTab, setSubTab] = useState('cicd');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [triggering, setTriggering] = useState(null); // 'staging' | 'production' | null
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const [settings, setSettings] = useState({
    github_repo: '',
    has_token: false,
    masked_token: '',
    staging_workflow: 'deploy-blog-develop.yml',
    staging_branch: 'develop',
    production_workflow: 'deploy-blog-main.yml',
    production_branch: 'main',
    auto_deploy_staging: false,
    last_triggered: null,
  });

  const detectInitialEnv = () => {
    try {
      const host = (window.location.hostname || '').toLowerCase();
      if (/^(test|staging|stage|dev|beta)\./i.test(host) || host.includes('localhost') || host === '127.0.0.1' || host.endsWith('.local') || host.endsWith('.test')) {
        return 'staging';
      }
    } catch (_) {}
    return 'production';
  };

  const [environment, setEnvironment] = useState(detectInitialEnv);
  const [siteHost, setSiteHost] = useState(() => window.location.hostname || '');
  const [inputToken, setInputToken] = useState('');
  const [runs, setRuns] = useState([]);
  const [githubError, setGithubError] = useState(null);
  const [waitingForNewRun, setWaitingForNewRun] = useState(false);
  const pollTimerRef = useRef(null);
  const watchTimerRef = useRef(null);
  const previousTopRunIdRef = useRef(null);

  const [siteSettings, setSiteSettings] = useState({
    featured_mode: 'latest',
    featured_post_id: 0,
    logo_url: '',
    favicon_url: '',
    social_links: {
      telegram: 'https://t.me/zebracode_ir',
      bale: 'https://ble.ir/zebracode_ir',
      rubika: 'https://rubika.ir/zebracode_ir',
      github: '',
    },
  });
  const [sitePosts, setSitePosts] = useState([]);
  const [savingSiteSettings, setSavingSiteSettings] = useState(false);

  const isFa = document.dir === 'rtl' || (window.omniAiData?.isRtl ?? true);

  useEffect(() => {
    fetchDeployStatus(false);
    fetchSiteSettings();
    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (watchTimerRef.current) clearInterval(watchTimerRef.current);
    };
  }, []);

  const fetchSiteSettings = async () => {
    try {
      const res = await apiFetch('site-settings?mode=admin');
      const data = await res.json();
      if (data && data.success) {
        setSiteSettings({
          featured_mode: data.featured_mode || 'latest',
          featured_post_id: Number(data.featured_post_id) || 0,
          logo_url: data.logo_url || '',
          favicon_url: data.favicon_url || '',
          social_links: {
            telegram: data.social_links?.telegram ?? 'https://t.me/zebracode_ir',
            bale: data.social_links?.bale ?? 'https://ble.ir/zebracode_ir',
            rubika: data.social_links?.rubika ?? 'https://rubika.ir/zebracode_ir',
            github: data.social_links?.github ?? '',
          },
        });
        setSitePosts(Array.isArray(data.posts) ? data.posts : []);
      }
    } catch (_) {}
  };

  const handleSaveSiteSettings = async (e) => {
    e.preventDefault();
    setSavingSiteSettings(true);
    setNotice(null);
    try {
      const res = await apiFetch('site-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(siteSettings),
      });
      const data = await res.json();
      if (data && data.success) {
        setNotice({ type: 'success', message: data.message || 'تنظیمات نمایش وبلاگ ذخیره شد.' });
      } else {
        throw new Error(data?.message || 'خطا در ذخیره تنظیمات نمایش وبلاگ');
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور' });
    } finally {
      setSavingSiteSettings(false);
    }
  };

  // Auto poll every 10 seconds if any run is active (queued, in_progress, waiting, requested, pending)
  useEffect(() => {
    const activeStatuses = ['queued', 'in_progress', 'waiting', 'requested', 'pending'];
    const hasActiveRun = runs.some((r) => activeStatuses.includes(r.status));
    if (hasActiveRun) {
      if (!pollTimerRef.current) {
        pollTimerRef.current = setInterval(() => {
          fetchDeployStatus(true);
        }, 10000);
      }
    } else {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    }
  }, [runs]);

  const stopWatchPolling = () => {
    if (watchTimerRef.current) {
      clearInterval(watchTimerRef.current);
      watchTimerRef.current = null;
    }
    setWaitingForNewRun(false);
  };

  const fetchDeployStatus = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);

    try {
      const res = await apiFetch(`deploy?_ts=${Date.now()}`);
      const data = await res.json();
      if (data && data.success) {
        if (data.environment === 'staging' || data.environment === 'production') {
          setEnvironment(data.environment);
        }
        if (data.site_host) {
          setSiteHost(data.site_host);
        }
        setSettings(data.settings || {});
        const nextRuns = Array.isArray(data.runs) ? data.runs : [];
        setRuns(nextRuns);
        setGithubError(data.github_error || null);

        // If we were watching for a newly triggered run, stop fast watch once the new run ID appears
        if (watchTimerRef.current && nextRuns.length > 0) {
          const newestId = nextRuns[0]?.id;
          if (newestId && newestId !== previousTopRunIdRef.current) {
            stopWatchPolling();
          }
        }
      } else {
        throw new Error(data?.message || 'خطا در دریافت وضعیت CI/CD');
      }
    } catch (err) {
      if (!isBackground) {
        setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور وردپرس' });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleTriggerDeploy = async (target) => {
    if (!settings.github_repo || (!settings.has_token && !inputToken)) {
      setNotice({
        type: 'error',
        message: 'لطفاً ابتدا نام ریپازیتوری و توکن گیت‌هاب را در بخش تنظیمات وارد و ذخیره کنید.',
      });
      return;
    }

    if (target === 'production') {
      const confirmed = window.confirm(
        isFa
          ? 'آیا مطمئن هستید که می‌خواهید بیلد و استقرار سرور اصلی (Production) را آغاز کنید؟'
          : 'Are you sure you want to trigger production build and deployment?'
      );
      if (!confirmed) return;
    }

    setTriggering(target);
    setNotice(null);
    previousTopRunIdRef.current = runs[0]?.id || null;

    try {
      const res = await apiFetch('deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'trigger',
          target,
          reason: `1-Click trigger from Omni AI Suite Dashboard (${target})`,
        }),
      });

      const data = await res.json();
      if (data && data.success) {
        if (data.last_triggered) {
          setSettings((prev) => ({ ...prev, last_triggered: data.last_triggered }));
        }
        setNotice({
          type: 'success',
          message: data.message || `بیلد ${target === 'production' ? 'پروداکشن' : 'استیجینگ'} با موفقیت آغاز شد 🚀`,
        });

        // Poll every 4 seconds for up to 45 seconds so GitHub Actions has time to register the new run
        stopWatchPolling();
        setWaitingForNewRun(true);
        let attempts = 0;
        watchTimerRef.current = setInterval(() => {
          attempts += 1;
          fetchDeployStatus(true);
          if (attempts >= 11) {
            stopWatchPolling();
          }
        }, 4000);
        setTimeout(() => fetchDeployStatus(true), 2500);
      } else {
        throw new Error(data?.message || 'خطا در ارسال درخواست به گیت‌هاب');
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارسال فرمان بیلد به گیت‌هاب' });
    } finally {
      setTriggering(null);
    }
  };

  const handleSaveSettings = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSaving(true);
    setNotice(null);

    try {
      const res = await apiFetch('deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_settings',
          github_repo: settings.github_repo,
          github_token: inputToken || '',
          staging_workflow: settings.staging_workflow,
          staging_branch: settings.staging_branch,
          production_workflow: settings.production_workflow,
          production_branch: settings.production_branch,
          auto_deploy_staging: Boolean(settings.auto_deploy_staging),
        }),
      });

      const data = await res.json();
      if (data && data.success) {
        setSettings(data.settings || {});
        setInputToken('');
        setNotice({ type: 'success', message: data.message || 'تنظیمات CI/CD با موفقیت ذخیره شد.' });
        fetchDeployStatus(true);
      } else {
        throw new Error(data?.message || 'خطا در ذخیره تنظیمات');
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ذخیره تنظیمات' });
    } finally {
      setSaving(false);
    }
  };

  const formatRunStatus = (status, conclusion) => {
    if (status === 'queued' || status === 'waiting' || status === 'requested' || status === 'pending') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', background: '#fef3c7', color: '#92400e', fontSize: '11.5px', fontWeight: 600 }}>
          <span>⏳</span>
          <span>{isFa ? 'در صف انتظار' : 'Queued'}</span>
        </span>
      );
    }
    if (status === 'in_progress') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', background: '#e0f2fe', color: '#0369a1', fontSize: '11.5px', fontWeight: 600 }}>
          <span style={{ display: 'inline-block', animation: 'spin 1.5s linear infinite' }}>🔄</span>
          <span>{isFa ? 'در حال بیلد و آپلود' : 'In Progress'}</span>
        </span>
      );
    }
    if (conclusion === 'success') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', background: '#dcfce7', color: '#15803d', fontSize: '11.5px', fontWeight: 600 }}>
          <span>✅</span>
          <span>{isFa ? 'منتشر شد' : 'Success'}</span>
        </span>
      );
    }
    if (conclusion === 'failure') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', background: '#fee2e2', color: '#b91c1c', fontSize: '11.5px', fontWeight: 600 }}>
          <span>❌</span>
          <span>{isFa ? 'ناموفق' : 'Failed'}</span>
        </span>
      );
    }
    if (conclusion === 'cancelled') {
      return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '12px', background: '#f1f5f9', color: '#475569', fontSize: '11.5px', fontWeight: 600 }}>
          <span>⚠️</span>
          <span>{isFa ? 'لغو شد' : 'Cancelled'}</span>
        </span>
      );
    }
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '3px 9px', borderRadius: '12px', background: '#f8fafc', color: '#64748b', fontSize: '11.5px' }}>
        <span>{status || 'Unknown'}</span>
      </span>
    );
  };

  const formatTimeAgo = (isoString) => {
    if (!isoString) return '-';
    try {
      const date = new Date(isoString);
      const diffMs = Date.now() - date.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      if (diffMin < 1) return isFa ? 'چند لحظه پیش' : 'Just now';
      if (diffMin < 60) return isFa ? `${diffMin} دقیقه پیش` : `${diffMin}m ago`;
      const diffHours = Math.floor(diffMin / 60);
      if (diffHours < 24) return isFa ? `${diffHours} ساعت پیش` : `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return isFa ? `${diffDays} روز پیش` : `${diffDays}d ago`;
    } catch {
      return isoString;
    }
  };

  return (
    <div className="omni-deploy-manager" style={{ maxWidth: '100%' }}>
      {/* Notice Banner */}
      {notice && (
        <div style={{ marginBottom: '18px' }}>
          <Notice status={notice.type} isDismissible onDismiss={() => setNotice(null)}>
            {notice.message}
          </Notice>
        </div>
      )}

      {/* Segmented Sub-Tab Switcher */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
        <div className="omni-segmented-control" style={{ flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className={`omni-segmented-btn ${subTab === 'cicd' ? 'active' : ''}`}
            onClick={() => setSubTab('cicd')}
          >
            <span>🚀 بیلد و CI/CD</span>
          </button>
          <button
            type="button"
            className={`omni-segmented-btn ${subTab === 'appearance' ? 'active' : ''}`}
            onClick={() => setSubTab('appearance')}
          >
            <span>🎨 ظاهر و لینک‌های وبلاگ</span>
          </button>
          <button
            type="button"
            className={`omni-segmented-btn ${subTab === 'social' ? 'active' : ''}`}
            onClick={() => setSubTab('social')}
          >
            <span>📢 شبکه‌های اجتماعی</span>
          </button>
          <button
            type="button"
            className={`omni-segmented-btn ${subTab === 'audio' ? 'active' : ''}`}
            onClick={() => setSubTab('audio')}
          >
            <span>🎧 نسخه صوتی مقالات</span>
          </button>
        </div>
      </div>

      {subTab === 'cicd' && (
        <>
          {/* Top 1-Click Action Bar */}
      <Card style={{ marginBottom: '24px', border: '1px solid #e2e8f0', background: 'linear-gradient(to bottom, #ffffff, #f8fafc)' }}>
        <CardBody style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 6px 0', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span>🚀 بیلد و استقرار وبلاگ (GitHub Actions CI/CD)</span>
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 600,
                    padding: '3px 10px',
                    borderRadius: '999px',
                    background: environment === 'staging' ? '#e0f2fe' : '#dcfce7',
                    color: environment === 'staging' ? '#0369a1' : '#15803d',
                    border: `1px solid ${environment === 'staging' ? '#bae6fd' : '#bbf7d0'}`,
                  }}
                >
                  {environment === 'staging' ? '🧪 سامانه تست (Staging)' : '🌐 سامانه اصلی (Production)'}
                  {siteHost ? ` • ${siteHost}` : ''}
                </span>
              </h2>
              <p style={{ margin: 0, fontSize: '13px', color: '#64748b', lineHeight: 1.6 }}>
                اجرای آنی بیلد Next.js وبلاگ و آپلود امن استاتیک در سرور از طریق صف متوالی گیت‌هاب اکشنز (بدون تداخل FTP).
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <Button
                variant="secondary"
                onClick={() => fetchDeployStatus(true)}
                disabled={loading || refreshing}
                style={{ height: '40px', fontSize: '13px', borderRadius: '8px' }}
                title="بروزرسانی زنده وضعیت گردش‌های کار"
              >
                {refreshing ? <Spinner /> : <span className="dashicons dashicons-update" style={{ marginLeft: '4px', fontSize: '16px', width: '16px', height: '16px' }} />}
                <span>بروزرسانی وضعیت</span>
              </Button>

              {environment === 'staging' ? (
                <Button
                  key="btn-deploy-staging"
                  variant="primary"
                  onClick={() => handleTriggerDeploy('staging')}
                  disabled={triggering !== null || loading}
                  style={{
                    height: '40px',
                    fontSize: '13px',
                    borderRadius: '8px',
                    background: '#0284c7',
                    borderColor: '#0284c7',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {triggering === 'staging' ? <Spinner key="spin-staging" /> : <span key="ico-staging">🧪</span>}
                  <span>بیلد سرور تست (Staging)</span>
                </Button>
              ) : (
                <Button
                  key="btn-deploy-production"
                  variant="primary"
                  onClick={() => handleTriggerDeploy('production')}
                  disabled={triggering !== null || loading}
                  style={{
                    height: '40px',
                    fontSize: '13px',
                    borderRadius: '8px',
                    background: '#059669',
                    borderColor: '#059669',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {triggering === 'production' ? <Spinner key="spin-prod" /> : <span key="ico-prod">🌐</span>}
                  <span>بیلد سرور اصلی (Production)</span>
                </Button>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* GitHub Error Notice */}
      {githubError && (
        <div style={{ marginBottom: '20px' }}>
          <Notice status="warning" isDismissible={false}>
            <strong>هشدار ارتباط با گیت‌هاب:</strong> {githubError}
            <div style={{ marginTop: '4px', fontSize: '12px' }}>
              لطفاً نام ریپازیتوری (مانند username/zebracode) و توکن دسترسی شخصی (PAT) معتبر با دسترسی‌های Actions/Contents را در فرم زیر وارد کنید.
            </div>
          </Notice>
        </div>
      )}

      {/* Live GitHub Actions Queue Table */}
      <Card style={{ marginBottom: '24px' }}>
        <CardHeader style={{ padding: '14px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '15px' }}>📋</span>
            <strong style={{ fontSize: '14px', color: '#0f172a' }}>
              {isFa
                ? `صف و وضعیت آخرین بیلدهای ${environment === 'staging' ? 'سرور تست' : 'سرور اصلی'} در GitHub Actions`
                : 'GitHub Actions Workflow Runs & Queue'}
            </strong>
            <span style={{ fontSize: '12px', padding: '2px 8px', borderRadius: '12px', background: '#e2e8f0', color: '#475569', fontWeight: 600 }}>
              {runs.length} اجرا
            </span>
            {waitingForNewRun && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', padding: '2px 9px', borderRadius: '12px', background: '#fef3c7', color: '#92400e', fontWeight: 600 }}>
                <Spinner />
                <span>در حال دریافت وضعیت بیلد جدید از گیت‌هاب...</span>
              </span>
            )}
          </div>

          {settings.last_triggered && (
            <span style={{ fontSize: '12px', color: '#64748b' }}>
              آخرین فرمان ارسالی: {settings.last_triggered.target === 'production' ? '🌐 سرور اصلی' : '🧪 سرور تست'} ({formatTimeAgo(settings.last_triggered.timestamp)})
            </span>
          )}
        </CardHeader>

        <CardBody style={{ padding: 0 }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
              <Spinner />
              <p style={{ marginTop: '12px', fontSize: '13px' }}>در حال بررسی وضعیت گیت‌هاب اکشنز...</p>
            </div>
          ) : runs.length === 0 ? (
            <div style={{ padding: '40px 20px', textAlign: 'center', color: '#64748b' }}>
              <span className="dashicons dashicons-info" style={{ fontSize: '28px', width: '28px', height: '28px', color: '#94a3b8', marginBottom: '8px' }} />
              <p style={{ margin: '4px 0', fontSize: '14px', fontWeight: 600, color: '#334155' }}>
                هیچ اجرای فعالی در گیت‌هاب اکشنز یافت نشد.
              </p>
              <p style={{ margin: '4px 0 16px', fontSize: '12.5px', color: '#64748b' }}>
                پس از ذخیره توکن معتبر و فشردن دکمه بیلد، وضعیت صف و پیشرفت انتشار در اینجا نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="widefat striped" style={{ border: 'none', width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                    <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12.5px', fontWeight: 600 }}>گردش کار / عنوان</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12.5px', fontWeight: 600 }}>شاخه (Branch)</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12.5px', fontWeight: 600 }}>وضعیت</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12.5px', fontWeight: 600 }}>رویداد (Event)</th>
                    <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: '12.5px', fontWeight: 600 }}>زمان اجرا</th>
                    <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '12.5px', fontWeight: 600 }}>مشاهده در گیت‌هاب</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((run) => (
                    <tr key={run.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '13px' }}>
                          {run.name || 'Build Workflow'}
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>
                          #{run.run_number}: {run.display_title || 'Commit'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle' }}>
                        <code style={{ fontSize: '11.5px', background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px', color: '#0f172a' }}>
                          {run.head_branch || '-'}
                        </code>
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle' }}>
                        {formatRunStatus(run.status, run.conclusion)}
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle', fontSize: '12px', color: '#475569' }}>
                        {run.event === 'workflow_dispatch' ? 'دستی / پلاگین' : (run.event === 'repository_dispatch' ? 'پلاگین (Dispatch)' : run.event)}
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle', fontSize: '12px', color: '#64748b' }}>
                        {formatTimeAgo(run.created_at)}
                      </td>
                      <td style={{ padding: '12px 16px', verticalAlign: 'middle', textAlign: 'left' }}>
                        {run.html_url ? (
                          <a
                            href={run.html_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              fontSize: '12px',
                              color: '#2563eb',
                              textDecoration: 'none',
                              fontWeight: 500,
                            }}
                          >
                            <span>لاگ گیت‌هاب</span>
                            <span aria-hidden="true">↗</span>
                          </a>
                        ) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      {/* CI/CD Settings Configuration Form */}
      <Card>
        <CardHeader style={{ padding: '14px 20px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <strong style={{ fontSize: '14px', color: '#0f172a' }}>
            ⚙️ تنظیمات اتصال به GitHub Actions و شاخه‌ها
          </strong>
        </CardHeader>
        <CardBody style={{ padding: '20px' }}>
          <form onSubmit={handleSaveSettings}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: '#334155' }}>
                  نام ریپازیتوری گیت‌هاب (owner/repo):
                </label>
                <input
                  type="text"
                  value={settings.github_repo || ''}
                  onChange={(e) => setSettings({ ...settings, github_repo: e.target.value })}
                  placeholder="e.g. your-username/zebracode"
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 12px', fontSize: '13px' }}
                />
                <span style={{ display: 'block', fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
                  مثال: username/zebracode (نام سازمان یا کاربر و نام مخزن)
                </span>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: '#334155' }}>
                  توکن دسترسی شخصی گیت‌هاب (Personal Access Token - PAT):
                </label>
                <input
                  type="password"
                  name="omni_github_pat"
                  autoComplete="new-password"
                  value={inputToken}
                  onChange={(e) => setInputToken(e.target.value)}
                  placeholder={settings.has_token ? settings.masked_token : 'ghp_xxxxxxxxxxxxxxxxxxxx'}
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 12px', fontSize: '13px', direction: 'ltr' }}
                />
                <span style={{ display: 'block', fontSize: '11.5px', color: '#64748b', marginTop: '4px' }}>
                  {settings.has_token
                    ? 'توکن قبلاً ذخیره شده است. برای تغییر توکن مقدار جدید را وارد کنید.'
                    : 'نیاز به دسترسی repo یا حداقل workflow در ساخت توکن PAT گیت‌هاب دارد.'}
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: '#334155' }}>
                  فایل ورک‌فلو سرور تست (Staging Workflow):
                </label>
                <input
                  type="text"
                  value={settings.staging_workflow ?? ''}
                  placeholder="deploy-blog-develop.yml"
                  onChange={(e) => setSettings({ ...settings, staging_workflow: e.target.value })}
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 12px', fontSize: '13px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: '#334155' }}>
                  شاخه سرور تست (Staging Branch):
                </label>
                <input
                  type="text"
                  value={settings.staging_branch ?? ''}
                  placeholder="develop"
                  onChange={(e) => setSettings({ ...settings, staging_branch: e.target.value })}
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 12px', fontSize: '13px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: '#334155' }}>
                  فایل ورک‌فلو سرور اصلی (Production Workflow):
                </label>
                <input
                  type="text"
                  value={settings.production_workflow ?? ''}
                  placeholder="deploy-blog-main.yml"
                  onChange={(e) => setSettings({ ...settings, production_workflow: e.target.value })}
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 12px', fontSize: '13px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px', color: '#334155' }}>
                  شاخه سرور اصلی (Production Branch):
                </label>
                <input
                  type="text"
                  value={settings.production_branch ?? ''}
                  placeholder="main"
                  onChange={(e) => setSettings({ ...settings, production_branch: e.target.value })}
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 12px', fontSize: '13px', direction: 'ltr' }}
                />
              </div>
            </div>

            <div style={{ padding: '14px 16px', background: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '20px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: '#0f172a', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={Boolean(settings.auto_deploy_staging)}
                  onChange={(e) => setSettings({ ...settings, auto_deploy_staging: e.target.checked })}
                  style={{ width: '16px', height: '16px' }}
                />
                <span>بیلد خودکار سرور تست (Staging) بلافاصله پس از ایجاد یا واردسازی مقاله در استودیو محتوا</span>
              </label>
              <p style={{ margin: '4px 24px 0 0', fontSize: '12px', color: '#64748b', lineHeight: 1.5 }}>
                با فعال‌سازی این گزینه، هر زمان مقاله‌ای از طریق استودیو محتوا (تولید با هوش مصنوعی یا درج دستی) ذخیره شود، فرآیند بیلد استیجینگ بدون نیاز به کلیک دستی اجرا می‌شود.
              </p>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <Button
                variant="primary"
                type="submit"
                disabled={saving}
                style={{ height: '38px', padding: '0 20px', borderRadius: '6px', fontSize: '13px' }}
              >
                {saving ? <Spinner key="save-spin" /> : <span key="save-label">ذخیره تنظیمات CI/CD</span>}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
        </>
      )}

      {subTab === 'appearance' && (
      <Card style={{ border: '1px solid #e2e8f0', borderRadius: '10px' }}>
        <CardHeader style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
          <span style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
            🎨 تنظیمات نمایش وبلاگ (مقاله برگزیده، لوگو و فاوآیکن)
          </span>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSaveSiteSettings}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                  نحوه انتخاب مقاله برگزیده:
                </label>
                <select
                  value={siteSettings.featured_mode}
                  onChange={(e) => setSiteSettings({ ...siteSettings, featured_mode: e.target.value })}
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '13px' }}
                >
                  <option value="latest">خودکار (جدیدترین مقاله منتشرشده)</option>
                  <option value="custom">انتخاب یک مقاله خاص</option>
                </select>
              </div>

              {siteSettings.featured_mode === 'custom' && (
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                    مقاله برگزیده دلخواه:
                  </label>
                  <select
                    value={String(siteSettings.featured_post_id || 0)}
                    onChange={(e) => setSiteSettings({ ...siteSettings, featured_post_id: Number(e.target.value) || 0 })}
                    style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '13px' }}
                  >
                    <option value="0">-- انتخاب کنید --</option>
                    {sitePosts.map((p) => (
                      <option key={p.id} value={String(p.id)}>{p.title}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                  آدرس تصویر لوگو (Logo URL):
                </label>
                <input
                  type="url"
                  value={siteSettings.logo_url}
                  onChange={(e) => setSiteSettings({ ...siteSettings, logo_url: e.target.value })}
                  placeholder="https://.../logo.png (خالی = لوگوی پیش‌فرض)"
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '12.5px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                  آدرس فاوآیکن (Favicon URL):
                </label>
                <input
                  type="url"
                  value={siteSettings.favicon_url}
                  onChange={(e) => setSiteSettings({ ...siteSettings, favicon_url: e.target.value })}
                  placeholder="https://.../favicon.ico (خالی = پیش‌فرض)"
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '12.5px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                  لینک کانال تلگرام:
                </label>
                <input
                  type="url"
                  value={siteSettings.social_links?.telegram || ''}
                  onChange={(e) => setSiteSettings({ ...siteSettings, social_links: { ...siteSettings.social_links, telegram: e.target.value } })}
                  placeholder="https://t.me/zebracode_ir"
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '12.5px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                  لینک کانال بله:
                </label>
                <input
                  type="url"
                  value={siteSettings.social_links?.bale || ''}
                  onChange={(e) => setSiteSettings({ ...siteSettings, social_links: { ...siteSettings.social_links, bale: e.target.value } })}
                  placeholder="https://ble.ir/zebracode_ir"
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '12.5px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                  لینک کانال روبیکا:
                </label>
                <input
                  type="url"
                  value={siteSettings.social_links?.rubika || ''}
                  onChange={(e) => setSiteSettings({ ...siteSettings, social_links: { ...siteSettings.social_links, rubika: e.target.value } })}
                  placeholder="https://rubika.ir/zebracode_ir"
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '12.5px', direction: 'ltr' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '12.5px', marginBottom: '6px', color: '#334155' }}>
                  لینک گیت‌هاب (اختیاری):
                </label>
                <input
                  type="url"
                  value={siteSettings.social_links?.github || ''}
                  onChange={(e) => setSiteSettings({ ...siteSettings, social_links: { ...siteSettings.social_links, github: e.target.value } })}
                  placeholder="https://github.com/..."
                  style={{ width: '100%', height: '38px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '12.5px', direction: 'ltr' }}
                />
              </div>
            </div>

            <Button variant="primary" type="submit" disabled={savingSiteSettings} style={{ height: '36px', padding: '0 18px', borderRadius: '6px' }}>
              {savingSiteSettings ? <Spinner /> : 'ذخیره تنظیمات نمایش وبلاگ'}
            </Button>
          </form>
        </CardBody>
      </Card>
      )}

      {subTab === 'social' && <SocialBroadcastCard />}
      {subTab === 'audio' && <AudioTtsCard />}
    </div>
  );
}
