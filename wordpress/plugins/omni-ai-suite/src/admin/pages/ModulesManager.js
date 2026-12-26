import { createElement, useState, useEffect } from '@wordpress/element';
import { Card, CardBody, CardHeader, ToggleControl, Button, Spinner, Notice } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { apiFetch } from '../utils/api';

export default function ModulesManager() {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState(null);

  const [previewLoading, setPreviewLoading] = useState(false);
  const [applyingRename, setApplyingRename] = useState(false);
  const [renameItems, setRenameItems] = useState(null);
  const [renameResult, setRenameResult] = useState(null);

  useEffect(() => {
    fetchModules();
  }, []);

  const fetchModules = async () => {
    try {
      const res = await apiFetch('modules');
      const data = await res.json();
      setModules(data.modules || []);
    } catch (err) {
      setNotice({ type: 'error', message: 'Failed to load modules list.' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (moduleId, currentState) => {
    setUpdatingId(moduleId);
    setNotice(null);

    const newState = !currentState;
    try {
      const res = await apiFetch('modules', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          module_id: moduleId,
          active: newState,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setModules(data.modules || []);
        setNotice({
          type: 'success',
          message: newState
            ? `${__('Module enabled:', 'omni-ai-suite')} ${moduleId}`
            : `${__('Module disabled:', 'omni-ai-suite')} ${moduleId}`,
        });
      } else {
        throw new Error(data.message || 'Failed to update module state.');
      }
    } catch (err) {
      setNotice({ type: 'error', message: err.message });
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePreviewRenameImages = async () => {
    setPreviewLoading(true);
    setRenameResult(null);
    setNotice(null);
    try {
      const res = await apiFetch('media/rename-existing?limit=100');
      const data = await res.json();
      if (res.ok && data.success) {
        setRenameItems(Array.isArray(data.items) ? data.items : []);
      } else {
        throw new Error(data?.message || 'خطا در بررسی تصاویر قبلی');
      }
    } catch (err) {
      setNotice({ type: 'error', message: err.message || 'خطا در بررسی تصاویر قبلی' });
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleApplyRenameImages = async () => {
    const confirmed = window.confirm(
      'آیا مطمئن هستید؟ نام فایل تصاویر قبلی پست‌ها روی سرور به فرمت انگلیسی استاندارد تغییر می‌کند و لینک‌های داخل محتوای پست‌ها نیز به صورت خودکار بروزرسانی می‌شوند.'
    );
    if (!confirmed) return;

    setApplyingRename(true);
    setNotice(null);
    try {
      const res = await apiFetch('media/rename-existing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ limit: 50 }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setRenameResult(data);
        setNotice({
          type: 'success',
          message: `${data.message}${data.remaining > 0 ? ` (${data.remaining} تصویر دیگر باقی مانده؛ می‌توانید دوباره اجرا کنید)` : ''} — پس از اتمام، یک بار بیلد وبلاگ را اجرا کنید تا آدرس‌های جدید در نسخه استاتیک ثبت شوند.`,
        });
        // Refresh preview list
        handlePreviewRenameImages();
      } else {
        throw new Error(data?.message || 'خطا در اصلاح نام تصاویر');
      }
    } catch (err) {
      setNotice({ type: 'error', message: err.message || 'خطا در اصلاح نام تصاویر' });
    } finally {
      setApplyingRename(false);
    }
  };

  return (
    <div style={{ maxWidth: '900px' }}>
      {notice && (
        <div style={{ marginBottom: '16px' }}>
          <Notice status={notice.type} onDismiss={() => setNotice(null)}>
            {notice.message}
          </Notice>
        </div>
      )}

      <Card style={{ marginBottom: '20px' }}>
        <CardHeader>
          <div>
            <strong>{__('Modular System Controls', 'omni-ai-suite')}</strong>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#646970' }}>
              {__(
                'Strict performance rule: Every inactive module is completely detached. Inactive modules register ZERO actions, filters, or script handles in WordPress.',
                'omni-ai-suite'
              )}
            </p>
          </div>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '30px' }}>
              <Spinner />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {modules.map((m) => (
                <div key={m.id} className="omni-ai-module-card">
                  <div className="omni-ai-module-info">
                    <h4>{m.title}</h4>
                    <p>{m.description}</p>
                    <span style={{ fontSize: '11px', color: '#8c8f94', fontFamily: 'monospace' }}>
                      ID: {m.id}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {updatingId === m.id && <Spinner />}
                    <ToggleControl
                      checked={m.active}
                      onChange={() => handleToggle(m.id, m.active)}
                      disabled={updatingId === m.id}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Bulk Rename Existing Post Images Tool */}
      <Card>
        <CardHeader>
          <div>
            <strong>🖼️ اصلاح نام فایل تصاویر قبلی پست‌ها (نام‌گذاری انگلیسی استاندارد)</strong>
            <p style={{ margin: '4px 0 0', fontSize: '12.5px', color: '#646970' }}>
              تصاویر جدیدی که از صفحه ایجاد یا ویرایش پست آپلود می‌شوند به صورت خودکار با نام انگلیسی و مشخص‌کننده بخش (مانند <code>post-slug-content-1.webp</code>) ذخیره می‌شوند. از این ابزار می‌توانید برای اصلاح نام تصاویر قبلی و بروزرسانی خودکار لینک‌ها داخل محتوای پست‌ها استفاده کنید.
            </p>
          </div>
        </CardHeader>
        <CardBody>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '14px' }}>
            <Button
              variant="secondary"
              onClick={handlePreviewRenameImages}
              disabled={previewLoading || applyingRename}
            >
              {previewLoading ? <Spinner key="preview-spin" /> : <span key="preview-label">🔍 بررسی و پیش‌نمایش تصاویر قبلی</span>}
            </Button>

            {Array.isArray(renameItems) && renameItems.length > 0 && (
              <Button
                variant="primary"
                onClick={handleApplyRenameImages}
                disabled={applyingRename || previewLoading}
              >
                {applyingRename ? <Spinner key="apply-spin" /> : <span key="apply-label">{`✨ اجرای اصلاح نام (${Math.min(renameItems.length, 50)} تصویر)`}</span>}
              </Button>
            )}
          </div>

          {Array.isArray(renameItems) && renameItems.length === 0 && (
            <div style={{ padding: '14px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', color: '#166534', fontSize: '13px' }}>
              ✅ تمام تصاویر متصل به پست‌ها دارای نام انگلیسی استاندارد هستند و نیازی به تغییر ندارند.
            </div>
          )}

          {Array.isArray(renameItems) && renameItems.length > 0 && (
            <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
              <table className="widefat striped" style={{ border: 'none' }}>
                <thead>
                  <tr>
                    <th style={{ padding: '10px 12px', fontSize: '12px' }}>پست مرتبط</th>
                    <th style={{ padding: '10px 12px', fontSize: '12px' }}>بخش</th>
                    <th style={{ padding: '10px 12px', fontSize: '12px' }}>نام / عنوان فعلی</th>
                    <th style={{ padding: '10px 12px', fontSize: '12px' }}>نام و عنوان جدید</th>
                  </tr>
                </thead>
                <tbody>
                  {renameItems.map((item) => (
                    <tr key={item.attachment_id}>
                      <td style={{ padding: '8px 12px', fontSize: '12px' }}>
                        {item.post_title} <span style={{ color: '#64748b' }}>(#{item.post_id})</span>
                      </td>
                      <td style={{ padding: '8px 12px', fontSize: '12px' }}>
                        {item.role === 'featured' ? '⭐ تصویر شاخص' : '📝 محتوای پست'}
                        {item.title_only && (
                          <div style={{ fontSize: '10.5px', color: '#0369a1', marginTop: '2px' }}>فقط اصلاح عنوان</div>
                        )}
                      </td>
                      <td style={{ padding: '8px 12px', fontSize: '11.5px', direction: 'ltr', textAlign: 'left', color: '#b91c1c' }}>
                        <code>{item.title_only ? (item.old_title || '-') : item.old_basename}</code>
                      </td>
                      <td style={{ padding: '8px 12px', fontSize: '11.5px', direction: 'ltr', textAlign: 'left', color: '#15803d' }}>
                        <code>{item.title_only ? item.new_title : item.new_basename}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {renameResult && renameResult.error_count > 0 && (
            <div style={{ marginTop: '12px', padding: '10px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', color: '#991b1b', fontSize: '12.5px' }}>
              تعداد {renameResult.error_count} تصویر به دلیل محدودیت دسترسی فایل تغییر نام نیافتند.
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
