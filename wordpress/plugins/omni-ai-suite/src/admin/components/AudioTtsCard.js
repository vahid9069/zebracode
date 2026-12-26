import { createElement, useState, useEffect, useRef } from '@wordpress/element';
import { Card, CardBody, CardHeader, Button, Spinner, Notice } from '@wordpress/components';
import { apiFetch } from '../utils/api';
import Pagination from './Pagination';

export default function AudioTtsCard() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generatingId, setGeneratingId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [settings, setSettings] = useState({
    enabled: true,
    tts_provider: 'gemini',
    gemini_model: 'gemini-2.5-flash-preview-tts',
    gemini_voice: 'Kore',
    openai_model: 'tts-1',
    openai_voice: 'nova',
    has_tts_key: false,
    s3_enabled: true,
    s3_endpoint: 'https://s3.ir-central1.arvanstorage.ir',
    s3_region: 'ir-central1',
    s3_bucket: 'zebracode-audio',
    s3_access_key: '',
    has_s3_secret: false,
    s3_secret_mask: '',
    s3_public_base: '',
  });
  const [secretInput, setSecretInput] = useState('');
  const [ttsKeyInput, setTtsKeyInput] = useState('');
  const [promptModal, setPromptModal] = useState(null);
  const [promptTab, setPromptTab] = useState('notebooklm');
  const [promptCopied, setPromptCopied] = useState(false);
  const [focusCopied, setFocusCopied] = useState(false);
  const [deepFocusCopied, setDeepFocusCopied] = useState(false);
  const [buildingSummary, setBuildingSummary] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadTrack, setUploadTrack] = useState('summary');
  const [manualUrl, setManualUrl] = useState('');
  const [manualDuration, setManualDuration] = useState('');
  const fileInputRef = useRef(null);

  const safeJson = async (res) => {
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch (_) {
      if (text.trim().startsWith('<')) {
        throw new Error(`سرور پاسخ غیرمعتبر HTML برگرداند (احتمالاً تایم‌اوت HTTP ${res.status}). از دکمه «پرامپت صوت» استفاده کنید یا دوباره امتحان کنید.`);
      }
      throw new Error(`خطا در پاسخ سرور (HTTP ${res.status})`);
    }
  };

  const fetchAudioData = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('audio');
      const data = await safeJson(res);
      if (data?.success) {
        if (data.settings) setSettings(data.settings);
        setPosts(Array.isArray(data.posts) ? data.posts : []);
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در دریافت تنظیمات صوتی' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAudioData();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiFetch('audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_settings',
          ...settings,
          s3_secret_key: secretInput.trim(),
          openai_api_key: ttsKeyInput.trim(),
        }),
      });
      const data = await res.json();
      if (data?.success) {
        setNotice({ type: 'success', message: data.message });
        setSecretInput('');
        setTtsKeyInput('');
        await fetchAudioData();
      } else {
        setNotice({ type: 'error', message: data?.message || 'خطا در ذخیره تنظیمات' });
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور' });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async (postId) => {
    setGeneratingId(postId);
    setNotice(null);
    try {
      const res = await apiFetch('audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate_audio', post_id: postId }),
      });
      const data = await safeJson(res);
      if (data?.success) {
        setNotice({
          type: 'success',
          message: `✅ ${data.message} (مدت: ${data.audio_duration} • حجم: ${data.size_kb} KB • محل ذخیره: ${data.storage === 'arvan_s3' ? 'ابر آروان' : 'هاست'})`,
        });
        await fetchAudioData();
      } else {
        setNotice({ type: 'error', message: data?.message || 'خطا در تولید صوت' });
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور' });
    } finally {
      setGeneratingId(null);
    }
  };

  const handleOpenPrompt = async (postId) => {
    setNotice(null);
    setPromptCopied(false);
    setFocusCopied(false);
    setDeepFocusCopied(false);
    setPromptTab('notebooklm');
    setUploadTrack('summary');
    try {
      const res = await apiFetch('audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_prompt', post_id: postId }),
      });
      const data = await safeJson(res);
      if (data?.success) {
        setPromptModal(data);
        setManualUrl('');
        setManualDuration(data.estimated_duration || '');
      } else {
        setNotice({ type: 'error', message: data?.message || 'خطا در ساخت پرامپت صوتی' });
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور' });
    }
  };

  const handleBuildSummaryScript = async () => {
    if (!promptModal) return;
    setBuildingSummary(true);
    setNotice(null);
    setPromptCopied(false);
    try {
      const res = await apiFetch('audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'get_summary_script', post_id: promptModal.post_id }),
      });
      const data = await safeJson(res);
      if (data?.success) {
        setPromptModal((prev) => ({
          ...(prev || {}),
          ...data,
        }));
        setManualDuration(data.estimated_duration || '');
      } else {
        setNotice({ type: 'error', message: data?.message || 'خطا در ساخت خلاصه صوتی ۳ دقیقه‌ای' });
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور' });
    } finally {
      setBuildingSummary(false);
    }
  };

  const handleSaveManualAudio = async () => {
    if (!promptModal || !manualUrl.trim()) return;
    try {
      const res = await apiFetch('audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_manual_audio',
          post_id: promptModal.post_id,
          track: uploadTrack,
          audio_url: manualUrl.trim(),
          duration: manualDuration.trim(),
        }),
      });
      const data = await safeJson(res);
      if (data?.success) {
        setNotice({ type: 'success', message: data.message });
        setManualUrl('');
        await fetchAudioData();
      } else {
        setNotice({ type: 'error', message: data?.message || 'خطا در ثبت لینک صوتی' });
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور' });
    }
  };

  const detectAudioDuration = (file) =>
    new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const audio = new Audio();
      let settled = false;
      const finish = (durStr) => {
        if (settled) return;
        settled = true;
        URL.revokeObjectURL(objectUrl);
        resolve(durStr);
      };
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        const secs = Math.round(audio.duration || 0);
        if (Number.isFinite(secs) && secs > 0) {
          const mm = String(Math.floor(secs / 60)).padStart(2, '0');
          const ss = String(secs % 60).padStart(2, '0');
          finish(`${mm}:${ss}`);
        } else {
          finish('');
        }
      };
      audio.onerror = () => finish('');
      setTimeout(() => finish(''), 2500);
      audio.src = objectUrl;
    });

  const handleUploadAudioFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !promptModal) return;
    setUploadingFile(true);
    setNotice(null);
    try {
      const detectedDur = await detectAudioDuration(file);
      const finalDuration = detectedDur || manualDuration.trim();
      if (detectedDur) {
        setManualDuration(detectedDur);
      }

      const formData = new FormData();
      formData.append('post_id', String(promptModal.post_id));
      formData.append('track', uploadTrack);
      formData.append('duration', finalDuration);
      formData.append('audio_file', file);

      const res = await apiFetch('audio/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await safeJson(res);
      if (data?.success) {
        setNotice({
          type: 'success',
          message: `✅ ${data.message} (حجم: ${data.size_kb} KB • محل ذخیره: ${data.storage === 'arvan_s3' ? 'ابر آروان' : 'هاست'})`,
        });
        setManualUrl('');
        await fetchAudioData();
      } else {
        setNotice({ type: 'error', message: data?.message || 'خطا در آپلود فایل صوتی' });
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور' });
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAudio = async (postId, track = 'summary') => {
    try {
      const res = await apiFetch('audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete_audio', post_id: postId, track }),
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setNotice({ type: 'success', message: data.message });
        await fetchAudioData();
      } else {
        setNotice({ type: 'error', message: data?.message || 'خطا در حذف فایل صوتی.' });
      }
    } catch (err) {
      setNotice({ type: 'error', message: err?.message || 'خطا در ارتباط با سرور.' });
    }
  };

  return (
    <Card style={{ marginTop: '22px', border: '1px solid #e2e8f0', borderRadius: '10px' }}>
      <CardHeader style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
        <span style={{ fontWeight: 700, fontSize: '14px', color: '#0f172a' }}>
          🎧 نسخه صوتی مقالات («به مقاله گوش بده» + ذخیره در فضای ابری آروان)
        </span>
      </CardHeader>
      <CardBody>
        {notice && (
          <Notice status={notice.type} onRemove={() => setNotice(null)} style={{ marginBottom: '14px' }}>
            {notice.message}
          </Notice>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '24px' }}>
            <Spinner />
          </div>
        ) : (
          <>
            {Boolean(window.omniAiData?.currentUser?.canManage) && (
            <form onSubmit={handleSave} style={{ marginBottom: '20px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>موتور تبدیل متن به صوت (TTS)</label>
                  <select
                    value={settings.tts_provider || 'gemini'}
                    onChange={(e) => setSettings({ ...settings, tts_provider: e.target.value })}
                    style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12.5px' }}
                  >
                    <option value="gemini">Google Gemini TTS (رایگان با کلید جمینای)</option>
                    <option value="openai">OpenAI TTS (نیازمند شارژ اکانت)</option>
                  </select>
                </div>

                {(settings.tts_provider || 'gemini') === 'gemini' ? (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>مدل Gemini TTS</label>
                      <input
                        type="text"
                        value={settings.gemini_model ?? ''}
                        placeholder="gemini-2.5-flash-preview-tts"
                        onChange={(e) => setSettings({ ...settings, gemini_model: e.target.value })}
                        style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12px', direction: 'ltr' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>صدای گوینده Gemini</label>
                      <select
                        value={settings.gemini_voice || 'Kore'}
                        onChange={(e) => setSettings({ ...settings, gemini_voice: e.target.value })}
                        style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12.5px' }}
                      >
                        <option value="Kore">Kore (زن - شفاف و حرفه‌ای)</option>
                        <option value="Puck">Puck (پرانرژی)</option>
                        <option value="Charon">Charon (مرد - بم و رسمی)</option>
                        <option value="Fenrir">Fenrir (مرد - جدی)</option>
                        <option value="Aoede">Aoede (زن - ملایم)</option>
                      </select>
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>مدل صوتی OpenAI</label>
                      <select
                        value={settings.openai_model}
                        onChange={(e) => setSettings({ ...settings, openai_model: e.target.value })}
                        style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12.5px' }}
                      >
                        <option value="tts-1">tts-1 (سریع و اقتصادی)</option>
                        <option value="tts-1-hd">tts-1-hd (کیفیت بالا)</option>
                        <option value="gpt-4o-mini-tts">gpt-4o-mini-tts (جدید)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>صدای گوینده (Voice)</label>
                      <select
                        value={settings.openai_voice}
                        onChange={(e) => setSettings({ ...settings, openai_voice: e.target.value })}
                        style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12.5px' }}
                      >
                        <option value="nova">Nova (زن - طبیعی و شفاف)</option>
                        <option value="onyx">Onyx (مرد - رسمی و بم)</option>
                        <option value="alloy">Alloy (متعادل)</option>
                        <option value="echo">Echo (مرد - ملایم)</option>
                        <option value="shimmer">Shimmer (زن - گرم)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>
                        کلید OpenAI مجزا برای صوت {settings.has_tts_key ? '(ذخیره شده)' : '(خالی = کلید اصلی پلاگین)'}
                      </label>
                      <input
                        type="password"
                        name="omni_openai_tts_key"
                        autoComplete="new-password"
                        value={ttsKeyInput}
                        onChange={(e) => setTtsKeyInput(e.target.value)}
                        placeholder="sk-..."
                        style={{ width: '100%', height: '36px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 10px', fontSize: '12px', direction: 'ltr' }}
                      />
                    </div>
                  </>
                )}
              </div>

              <div style={{ padding: '12px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', marginBottom: '12px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 700, marginBottom: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={Boolean(settings.s3_enabled)}
                    onChange={(e) => setSettings({ ...settings, s3_enabled: e.target.checked })}
                  />
                  <span>آپلود خودکار فایل MP3 در فضای ابری آروان (S3) به جای هاست وردپرس</span>
                </label>

                {settings.s3_enabled && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>Endpoint آروان</label>
                      <input
                        type="text"
                        value={settings.s3_endpoint || ''}
                        onChange={(e) => setSettings({ ...settings, s3_endpoint: e.target.value })}
                        placeholder="https://s3.ir-central1.arvanstorage.ir"
                        style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12px', direction: 'ltr' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>نام صندوقچه (Bucket)</label>
                      <input
                        type="text"
                        value={settings.s3_bucket || ''}
                        onChange={(e) => setSettings({ ...settings, s3_bucket: e.target.value })}
                        placeholder="zebracode-audio"
                        style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12px', direction: 'ltr' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>Access Key</label>
                      <input
                        type="text"
                        value={settings.s3_access_key || ''}
                        onChange={(e) => setSettings({ ...settings, s3_access_key: e.target.value })}
                        style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12px', direction: 'ltr' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                        Secret Key {settings.has_s3_secret ? `(${settings.s3_secret_mask})` : ''}
                      </label>
                      <input
                        type="password"
                        name="omni_arvan_s3_secret"
                        autoComplete="new-password"
                        value={secretInput}
                        onChange={(e) => setSecretInput(e.target.value)}
                        placeholder={settings.has_s3_secret ? 'برای حفظ کلید فعلی خالی بگذارید' : 'Secret Key...'}
                        style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12px', direction: 'ltr' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <Button variant="primary" type="submit" disabled={saving}>
                {saving ? <Spinner /> : 'ذخیره تنظیمات صوتی و آروان'}
              </Button>
            </form>
            )}

            {posts.length > 0 && (
              <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12.5px' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9', textAlign: 'right' }}>
                      <th style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0' }}>عنوان مقاله</th>
                      <th style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0' }}>وضعیت صوت</th>
                      <th style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0' }}>عملیات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {posts.slice((page - 1) * pageSize, page * pageSize).map((p) => (
                      <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 500 }}>{p.title}</td>
                        <td style={{ padding: '8px 12px' }}>
                          {!p.audio_url && !p.review_audio_url ? (
                            <span style={{ color: '#94a3b8' }}>بدون فایل صوتی</span>
                          ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {p.audio_url && (
                                <a href={p.audio_url} target="_blank" rel="noreferrer" style={{ color: '#059669', fontWeight: 600, textDecoration: 'none' }}>
                                  🎧 خلاصه مقاله ({p.audio_duration || 'MP3'})
                                </a>
                              )}
                              {p.review_audio_url && (
                                <a href={p.review_audio_url} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
                                  🔍 نقد و بررسی عمیق ({p.review_audio_duration || 'MP3'})
                                </a>
                              )}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '8px 12px' }}>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <Button
                              variant="secondary"
                              size="small"
                              disabled={generatingId === p.id}
                              onClick={() => handleGenerate(p.id)}
                            >
                              {generatingId === p.id ? 'در حال تولید...' : p.audio_url ? '🔄 بازتولید خلاصه' : '🎙️ تولید خلاصه'}
                            </Button>
                            <Button
                              variant="secondary"
                              size="small"
                              onClick={() => handleOpenPrompt(p.id)}
                            >
                              📋 پرامپت و آپلود صوت
                            </Button>
                            {p.audio_url && (
                              <Button variant="tertiary" size="small" isDestructive onClick={() => handleDeleteAudio(p.id, 'summary')}>
                                حذف خلاصه
                              </Button>
                            )}
                            {p.review_audio_url && (
                              <Button variant="tertiary" size="small" isDestructive onClick={() => handleDeleteAudio(p.id, 'review')}>
                                حذف نقد عمیق
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination currentPage={page} totalItems={posts.length} pageSize={pageSize} onPageChange={setPage} />
              </div>
            )}

            {promptModal && (
              <div style={{ marginTop: '18px', padding: '16px', background: '#f8fafc', border: '1px solid #93c5fd', borderRadius: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                  <strong style={{ fontSize: '13.5px', color: '#0f172a' }}>
                    🎧 خروجی صوتی برای: {promptModal.title}
                  </strong>
                  <Button variant="secondary" size="small" onClick={() => setPromptModal(null)}>
                    بستن
                  </Button>
                </div>

                {/* Mode Tabs */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
                  <Button
                    variant={promptTab === 'notebooklm' ? 'primary' : 'secondary'}
                    size="small"
                    onClick={() => {
                      setPromptTab('notebooklm');
                      setPromptCopied(false);
                    }}
                  >
                    🎙️ متن کامل برای NotebookLM (خلاصه + نقد عمیق)
                  </Button>
                  <Button
                    variant={promptTab === 'summary' ? 'primary' : 'secondary'}
                    size="small"
                    onClick={() => {
                      setPromptTab('summary');
                      setPromptCopied(false);
                    }}
                  >
                    ✨ خلاصه صوتی ۳ دقیقه‌ای (TTS / AI Studio)
                  </Button>
                </div>

                {promptTab === 'notebooklm' ? (
                  <>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px', alignItems: 'center' }}>
                      <Button
                        variant="primary"
                        size="small"
                        onClick={() => {
                          navigator.clipboard.writeText(promptModal.notebook_source || '');
                          setPromptCopied(true);
                          setTimeout(() => setPromptCopied(false), 2500);
                        }}
                      >
                        {promptCopied ? '✅ متن کامل کپی شد!' : '📋 کپی متن کامل برای NotebookLM'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="small"
                        onClick={() => {
                          navigator.clipboard.writeText(promptModal.notebook_focus_prompt || '');
                          setFocusCopied(true);
                          setUploadTrack('summary');
                          setTimeout(() => setFocusCopied(false), 2500);
                        }}
                      >
                        {focusCopied ? '✅ پرامپت خلاصه کپی شد!' : '🎯 پرامپت Focus خلاصه (Brief ~۲-۳ دقیقه)'}
                      </Button>
                      <Button
                        variant="secondary"
                        size="small"
                        onClick={() => {
                          navigator.clipboard.writeText(promptModal.notebook_deep_dive_prompt || '');
                          setDeepFocusCopied(true);
                          setUploadTrack('review');
                          setManualDuration('22:00');
                          setTimeout(() => setDeepFocusCopied(false), 2500);
                        }}
                      >
                        {deepFocusCopied ? '✅ پرامپت نقد عمیق کپی شد!' : '🔍 پرامپت Focus نقد عمیق (Deep Dive ~۲۲ دقیقه)'}
                      </Button>
                      <a
                        href="https://notebooklm.google.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="button button-secondary button-small"
                        style={{ textDecoration: 'none' }}
                      >
                        🌐 باز کردن NotebookLM ↗
                      </a>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={promptModal.notebook_source || ''}
                      style={{ width: '100%', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '10px', fontSize: '12px', marginBottom: '12px', background: '#ffffff' }}
                    />
                  </>
                ) : (
                  <>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px', alignItems: 'center' }}>
                      <Button
                        variant="secondary"
                        size="small"
                        disabled={buildingSummary}
                        onClick={handleBuildSummaryScript}
                      >
                        {buildingSummary ? 'در حال خلاصه‌سازی...' : '🔄 بازتولید خلاصه ۳ دقیقه‌ای'}
                      </Button>
                      <Button
                        variant="primary"
                        size="small"
                        onClick={() => {
                          navigator.clipboard.writeText(promptModal.prompt || '');
                          setPromptCopied(true);
                          setTimeout(() => setPromptCopied(false), 2500);
                        }}
                      >
                        {promptCopied ? '✅ کپی شد!' : '📋 کپی خلاصه'}
                      </Button>
                      <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                        ({promptModal.word_count} کلمه • حدود {promptModal.estimated_duration})
                      </span>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={promptModal.prompt || ''}
                      style={{ width: '100%', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '10px', fontSize: '12px', marginBottom: '12px', background: '#ffffff' }}
                    />
                  </>
                )}

                <div style={{ marginBottom: '10px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>نوع ویس برای ثبت/آپلود:</span>
                  <Button
                    variant={uploadTrack === 'summary' ? 'primary' : 'secondary'}
                    size="small"
                    onClick={() => {
                      setUploadTrack('summary');
                      setManualDuration(promptModal.estimated_duration || '03:15');
                    }}
                  >
                    🎧 ویس ۱: خلاصه مقاله
                  </Button>
                  <Button
                    variant={uploadTrack === 'review' ? 'primary' : 'secondary'}
                    size="small"
                    onClick={() => {
                      setUploadTrack('review');
                      setManualDuration('22:00');
                    }}
                  >
                    🔍 ویس ۲: نقد و بررسی عمیق (~۲۲ دقیقه)
                  </Button>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: '1 1 280px' }}>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>
                      {uploadTrack === 'review'
                        ? 'فایل یا لینک «نقد و بررسی عمیق» (NotebookLM Deep Dive) را اینجا ثبت یا آپلود کنید:'
                        : 'فایل یا لینک «خلاصه مقاله» (NotebookLM Brief یا AI Studio) را اینجا ثبت یا آپلود کنید:'}
                    </label>
                    <input
                      type="url"
                      value={manualUrl}
                      onChange={(e) => setManualUrl(e.target.value)}
                      placeholder="https://zebracode-audio.s3.ir-central1.arvanstorage.ir/..."
                      style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12px', direction: 'ltr' }}
                    />
                  </div>
                  <div style={{ width: '110px' }}>
                    <label style={{ display: 'block', fontSize: '11.5px', fontWeight: 600, marginBottom: '4px' }}>مدت (MM:SS)</label>
                    <input
                      type="text"
                      value={manualDuration}
                      onChange={(e) => setManualDuration(e.target.value)}
                      placeholder={uploadTrack === 'review' ? '22:00' : '03:15'}
                      style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '12px', direction: 'ltr' }}
                    />
                  </div>
                  <Button variant="secondary" onClick={handleSaveManualAudio}>
                    💾 ثبت لینک {uploadTrack === 'review' ? 'نقد عمیق' : 'خلاصه'}
                  </Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".mp3,.wav,.m4a,.ogg,audio/mpeg,audio/wav,audio/mp4,audio/x-m4a,audio/ogg"
                    style={{ display: 'none' }}
                    onChange={handleUploadAudioFile}
                  />
                  <Button
                    variant="primary"
                    disabled={uploadingFile}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploadingFile
                      ? 'در حال آپلود...'
                      : uploadTrack === 'review'
                        ? '📤 آپلود نقد عمیق (MP3/WAV/M4A)'
                        : '📤 آپلود خلاصه (MP3/WAV/M4A)'}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}
