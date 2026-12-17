<?php
namespace OmniAI\Modules;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Social Broadcast Module: Auto-publishes newly deployed articles to Telegram and Bale channels.
 * Supports post-deploy webhooks, manual 1-click broadcast, and optional delete-on-draft cleanup.
 */
class Social_Broadcast implements Module_Interface {
    public const OPTION_SETTINGS = 'omni_ai_social_settings';
    public const META_POSTED     = '_omni_ai_social_posted';
    public const META_MESSAGES   = '_omni_ai_social_messages';
    public const META_LAST_HASH  = '_omni_ai_social_last_hash';

    public function get_id(): string {
        return 'social_broadcast';
    }

    public function get_title(): string {
        $is_fa = str_starts_with(get_user_locale(), 'fa') || is_rtl();
        return $is_fa ? 'انتشار خودکار در تلگرام، بله و روبیکا' : 'Social Broadcast (Telegram, Bale & Rubika)';
    }

    public function get_description(): string {
        $is_fa = str_starts_with(get_user_locale(), 'fa') || is_rtl();
        return $is_fa
            ? 'ارسال خودکار مقالات جدید پس از بیلد موفق وبلاگ به کانال‌های تلگرام، بله و روبیکا، با امکان ارسال تستی، دستی و حذف خودکار هنگام پیش‌نویس شدن.'
            : 'Automatically broadcast newly deployed blog articles to Telegram, Bale, and Rubika channels with test send, manual trigger, and optional delete-on-draft.';
    }

    public function is_active(): bool {
        $states = get_option('omni_ai_modules', []);
        return !isset($states[$this->get_id()]) || (bool) $states[$this->get_id()];
    }

    public function register(): void {
        add_action('transition_post_status', [$this, 'on_post_status_transition'], 10, 3);
        add_action('save_post_post', [$this, 'on_post_updated'], 20, 3);
    }

    /**
     * Get settings with defaults and auto-generated webhook secret.
     */
    public static function get_settings(): array {
        $saved = get_option(self::OPTION_SETTINGS, []);
        if (!is_array($saved)) {
            $saved = [];
        }

        if (empty($saved['webhook_secret'])) {
            $saved['webhook_secret'] = wp_generate_password(32, false, false);
            update_option(self::OPTION_SETTINGS, $saved, false);
        }

        return wp_parse_args($saved, [
            'webhook_secret'                  => '',
            'blog_base_url'                   => 'https://blog.zebracode.ir',
            'telegram_enabled'                => false,
            'telegram_bot_token'              => '',
            'telegram_chat_id'                => '',
            'bale_enabled'                    => false,
            'bale_bot_token'                  => '',
            'bale_chat_id'                    => '',
            'rubika_enabled'                  => false,
            'rubika_bot_token'                => '',
            'rubika_chat_id'                  => '',
            'delete_on_draft'                 => false,
            'sync_on_update'                  => true,
            'verify_live_url'                 => true,
            'daily_reminder_enabled'          => false,
            'daily_reminder_time'             => '20:00',
            'daily_reminder_telegram'         => true,
            'daily_reminder_bale'             => false,
            'daily_reminder_telegram_chat_id' => '',
            'daily_reminder_bale_chat_id'     => '',
        ]);
    }

    /**
     * Handle post status transitions: optionally delete channel message when a published post moves back to draft/trash.
     */
    public function on_post_status_transition(string $new_status, string $old_status, \WP_Post $post): void {
        if ($post->post_type !== 'post') {
            return;
        }

        if ($old_status === 'publish' && in_array($new_status, ['draft', 'pending', 'private', 'trash'], true)) {
            $settings = self::get_settings();
            if (empty($settings['delete_on_draft'])) {
                return;
            }

            $messages = get_post_meta($post->ID, self::META_MESSAGES, true);
            if (!is_array($messages) || empty($messages)) {
                return;
            }

            if (!empty($messages['telegram']['message_id']) && !empty($settings['telegram_bot_token'])) {
                $chat_id = $messages['telegram']['chat_id'] ?? $settings['telegram_chat_id'];
                self::delete_from_channel('telegram', $settings['telegram_bot_token'], (string) $chat_id, (int) $messages['telegram']['message_id']);
            }

            if (!empty($messages['bale']['message_id']) && !empty($settings['bale_bot_token'])) {
                $chat_id = $messages['bale']['chat_id'] ?? $settings['bale_chat_id'];
                self::delete_from_channel('bale', $settings['bale_bot_token'], (string) $chat_id, (int) $messages['bale']['message_id']);
            }

            if (!empty($messages['rubika']['message_id']) && !empty($settings['rubika_bot_token'])) {
                $chat_id = $messages['rubika']['chat_id'] ?? $settings['rubika_chat_id'];
                self::delete_from_rubika($settings['rubika_bot_token'], (string) $chat_id, (string) $messages['rubika']['message_id']);
            }

            delete_post_meta($post->ID, self::META_POSTED);
            delete_post_meta($post->ID, self::META_MESSAGES);
            delete_post_meta($post->ID, self::META_LAST_HASH);
        }
    }

    /**
     * Automatically sync existing Telegram/Bale channel messages when a published post is updated.
     */
    public function on_post_updated(int $post_id, \WP_Post $post, bool $update): void {
        if (!$update || $post->post_status !== 'publish') {
            return;
        }
        if (defined('DOING_AUTOSAVE') && DOING_AUTOSAVE) {
            return;
        }
        if (wp_is_post_revision($post_id) || wp_is_post_autosave($post_id)) {
            return;
        }

        $settings = self::get_settings();
        if (empty($settings['sync_on_update'])) {
            return;
        }

        $messages = get_post_meta($post_id, self::META_MESSAGES, true);
        if (!is_array($messages) || empty($messages)) {
            return;
        }

        $article_url = self::get_article_url($post, $settings['blog_base_url']);
        $thumb_id = get_post_thumbnail_id($post_id);
        $photo_url = $thumb_id ? (string) wp_get_attachment_image_url($thumb_id, 'large') : '';
        $sample_caption = self::format_caption($post, $article_url);
        $fingerprint = md5($post->post_title . '|' . $photo_url . '|' . $sample_caption);
        $last_hash = (string) get_post_meta($post_id, self::META_LAST_HASH, true);

        if ($last_hash === $fingerprint) {
            return;
        }

        self::update_existing_broadcast($post_id);
    }

    /**
     * Build public Next.js article URL for a post.
     */
    public static function get_article_url(\WP_Post $post, string $blog_base_url): string {
        $base = rtrim(trim($blog_base_url), '/');
        if (empty($base)) {
            $base = 'https://blog.zebracode.ir';
        }
        $slug = rawurlencode($post->post_name);
        return "{$base}/{$slug}/";
    }

    /**
     * Verify that the live static page returns HTTP 200 before broadcasting.
     */
    public static function is_url_live(string $url): bool {
        $res = wp_safe_remote_head($url, [
            'timeout'     => 10,
            'redirection' => 3,
            'sslverify'   => apply_filters('https_ssl_verify', true),
        ]);

        if (is_wp_error($res)) {
            return false;
        }

        $code = (int) wp_remote_retrieve_response_code($res);
        if ($code === 405) {
            $get_res = wp_safe_remote_get($url, [
                'timeout'     => 10,
                'redirection' => 3,
                'sslverify'   => apply_filters('https_ssl_verify', true),
            ]);
            if (is_wp_error($get_res)) {
                return false;
            }
            $code = (int) wp_remote_retrieve_response_code($get_res);
        }

        return $code >= 200 && $code < 300;
    }

    /**
     * Convert Latin digits to Persian digits for clean Persian social copy.
     */
    private static function to_persian_digits(string $value): string {
        return strtr($value, [
            '0' => '۰', '1' => '۱', '2' => '۲', '3' => '۳', '4' => '۴',
            '5' => '۵', '6' => '۶', '7' => '۷', '8' => '۸', '9' => '۹',
        ]);
    }

    /**
     * Trim text cleanly at a word boundary so Persian words are never chopped mid-word.
     */
    private static function trim_words_clean(string $text, int $max_chars): string {
        if (mb_strlen($text, 'UTF-8') <= $max_chars) {
            return $text;
        }
        $slice = mb_substr($text, 0, $max_chars - 1, 'UTF-8');
        $last_space = mb_strrpos($slice, ' ', 0, 'UTF-8');
        if ($last_space !== false && $last_space > (int) ($max_chars * 0.55)) {
            $slice = mb_substr($slice, 0, $last_space, 'UTF-8');
        }
        return rtrim($slice, " \t\n\r\0\x0B،؛:,.-") . '…';
    }

    /**
     * Extract structured highlights (category, reading time, key points, hashtags) from a post.
     */
    private static function extract_caption_details(\WP_Post $post): array {
        $title = trim(wp_strip_all_tags($post->post_title));

        $raw_desc = (string) get_post_meta($post->ID, '_omni_ai_meta_description', true);
        if (empty($raw_desc)) {
            $raw_desc = (string) get_post_meta($post->ID, 'rank_math_description', true);
        }
        if (empty($raw_desc)) {
            $raw_desc = has_excerpt($post) ? $post->post_excerpt : wp_strip_all_tags($post->post_content);
        }
        $clean_desc = self::trim_words_clean(trim(preg_replace('/\s+/u', ' ', wp_strip_all_tags($raw_desc))), 210);

        // Primary category
        $category_name = '';
        $cats = get_the_category($post->ID);
        if (is_array($cats)) {
            foreach ($cats as $cat) {
                $name = trim((string) ($cat->name ?? ''));
                if ($name !== '' && !in_array(mb_strtolower($name, 'UTF-8'), ['uncategorized', 'دسته‌بندی نشده', 'دسته بندی نشده'], true)) {
                    $category_name = $name;
                    break;
                }
            }
        }

        // Estimated reading time
        $plain_body = trim(preg_replace('/\s+/u', ' ', wp_strip_all_tags((string) $post->post_content)));
        $words = $plain_body !== '' ? count(preg_split('/\s+/u', $plain_body)) : 0;
        $reading_minutes = max(2, (int) ceil($words / 180));

        // Key highlights: prefer bullet list under "نکات کلیدی", fallback to top H2 headings
        $highlights = [];
        $content = (string) $post->post_content;
        if (preg_match('/<h[23][^>]*>[^<]*نکات\s*کلیدی[^<]*<\/h[23]>\s*(?:<!--[^>]*-->\s*)*<ul[^>]*>([\s\S]*?)<\/ul>/iu', $content, $ul_match)) {
            if (preg_match_all('/<li[^>]*>([\s\S]*?)<\/li>/iu', $ul_match[1], $li_matches)) {
                foreach (array_slice($li_matches[1], 0, 3) as $li_html) {
                    $item = trim(preg_replace('/\s+/u', ' ', html_entity_decode(wp_strip_all_tags($li_html), ENT_QUOTES, 'UTF-8')));
                    if ($item !== '') {
                        $highlights[] = self::trim_words_clean($item, 90);
                    }
                }
            }
        }

        if (empty($highlights) && preg_match_all('/<h2[^>]*>([\s\S]*?)<\/h2>/iu', $content, $h2_matches)) {
            foreach ($h2_matches[1] as $h2_html) {
                $heading = trim(preg_replace('/\s+/u', ' ', html_entity_decode(wp_strip_all_tags($h2_html), ENT_QUOTES, 'UTF-8')));
                if ($heading === '' || preg_match('/نکات\s*کلیدی|جمع[\s\u200c]*بندی|پرسش[\s\u200c]*های\s*متداول|سوالات\s*متداول|منابع/iu', $heading)) {
                    continue;
                }
                $highlights[] = self::trim_words_clean($heading, 80);
                if (count($highlights) >= 3) {
                    break;
                }
            }
        }

        // Smart hashtags (tags + fallback from category & focus keyword)
        $tags = wp_get_post_tags($post->ID, ['fields' => 'names']);
        $hashtags = [];
        $add_tag = function (string $raw) use (&$hashtags): void {
            $t = preg_replace('/[^\p{L}\p{N}_]+/u', '_', trim($raw));
            $t = trim((string) $t, '_');
            if ($t !== '' && mb_strlen($t, 'UTF-8') <= 28) {
                $hashtags[] = '#' . $t;
            }
        };

        if (is_array($tags)) {
            foreach (array_slice($tags, 0, 4) as $tag) {
                $add_tag((string) $tag);
            }
        }
        if (count($hashtags) < 2 && $category_name !== '') {
            $add_tag($category_name);
        }
        if (count($hashtags) < 3) {
            $focus_kw = (string) get_post_meta($post->ID, '_omni_ai_focus_keyword', true);
            if ($focus_kw === '') {
                $focus_kw = (string) get_post_meta($post->ID, 'rank_math_focus_keyword', true);
            }
            if ($focus_kw !== '' && preg_match_all('/[a-zA-Z0-9]{2,}/', $focus_kw, $en_tags)) {
                foreach (array_slice($en_tags[0], 0, 2) as $en_tag) {
                    $add_tag($en_tag);
                }
            }
        }
        $hashtags[] = '#زبراکد';
        $hashtags = array_values(array_unique($hashtags));

        return [
            'title'           => $title,
            'desc'            => $clean_desc,
            'category'        => $category_name,
            'reading_minutes' => $reading_minutes,
            'highlights'      => $highlights,
            'hashtags'        => implode(' ', array_slice($hashtags, 0, 5)),
        ];
    }

    /**
     * Build rich HTML-formatted caption for Telegram (stays safely under Telegram's 1024-char photo caption limit).
     * Prefixes lines with RLM (\u{200F}) so lines starting with English terms stay cleanly right-aligned in RTL.
     */
    public static function format_caption(\WP_Post $post, string $utm_url): string {
        $rlm = "\u{200F}";
        $d = self::extract_caption_details($post);
        $title = esc_html($d['title']);
        $safe_desc = esc_html($d['desc']);
        $reading_fa = self::to_persian_digits((string) $d['reading_minutes']);

        $meta_parts = [];
        if ($d['category'] !== '') {
            $meta_parts[] = '📂 ' . esc_html($d['category']);
        }
        $meta_parts[] = "⏱ {$reading_fa} دقیقه مطالعه";
        $meta_line = implode('  |  ', $meta_parts);

        $caption = "{$rlm}📢 <b>{$title}</b>\n\n";
        $caption .= "{$rlm}{$meta_line}\n\n";
        if ($safe_desc !== '') {
            $caption .= "{$rlm}{$safe_desc}\n\n";
        }

        if (!empty($d['highlights'])) {
            $bullets = "{$rlm}📌 <b>در این مقاله می‌خوانید:</b>\n";
            foreach ($d['highlights'] as $point) {
                $bullets .= "{$rlm}▪️ " . esc_html($point) . "\n";
            }
            $bullets .= "\n";
            if (mb_strlen(wp_strip_all_tags($caption . $bullets), 'UTF-8') < 860) {
                $caption .= $bullets;
            }
        }

        $caption .= "{$rlm}🔗 <a href=\"" . esc_url($utm_url) . "\">مطالعه مقاله کامل در وبلاگ زبراکد</a>\n\n";
        $caption .= $rlm . esc_html($d['hashtags']);

        return $caption;
    }

    /**
     * Build clean plain-text RTL caption for Bale and Rubika (neither supports Telegram HTML tags).
     */
    public static function format_plain_caption(\WP_Post $post, string $utm_url): string {
        $rlm = "\u{200F}";
        $d = self::extract_caption_details($post);
        $reading_fa = self::to_persian_digits((string) $d['reading_minutes']);

        $meta_parts = [];
        if ($d['category'] !== '') {
            $meta_parts[] = '📂 ' . $d['category'];
        }
        $meta_parts[] = "⏱ {$reading_fa} دقیقه مطالعه";

        $text = "{$rlm}📢 {$d['title']}\n\n";
        $text .= $rlm . implode('  |  ', $meta_parts) . "\n\n";
        if ($d['desc'] !== '') {
            $text .= "{$rlm}{$d['desc']}\n\n";
        }
        if (!empty($d['highlights'])) {
            $bullets = "{$rlm}📌 در این مقاله می‌خوانید:\n";
            foreach ($d['highlights'] as $point) {
                $bullets .= "{$rlm}▪️ {$point}\n";
            }
            $bullets .= "\n";
            if (mb_strlen($text . $bullets, 'UTF-8') < 860) {
                $text .= $bullets;
            }
        }
        $text .= "{$rlm}🔗 مطالعه مقاله کامل در وبلاگ زبراکد:\n{$utm_url}\n\n";
        $text .= $rlm . $d['hashtags'];

        return $text;
    }

    /**
     * Send message (with featured image via requestSendFile -> upload -> sendFile when available) via Rubika Bot API v3.
     */
    public static function send_to_rubika(string $token, string $chat_id, string $text, string $photo_url = '', int $post_id = 0): array {
        $token = trim($token);
        $chat_id = trim($chat_id);
        if (empty($token) || empty($chat_id)) {
            return ['success' => false, 'error' => 'توکن یا شناسه کانال روبیکا تنظیم نشده است.'];
        }

        // Attempt 3-step image upload + caption (requestSendFile -> multipart upload -> sendFile) when a featured image exists
        if ($photo_url !== '' || $post_id > 0) {
            try {
                $img_res = self::send_photo_to_rubika($token, $chat_id, $text, $photo_url, $post_id);
                if (!empty($img_res['success'])) {
                    return $img_res;
                }
            } catch (\Throwable $e) {
                // Fall back safely to text-only sendMessage
            }
        }

        $url = "https://botapi.rubika.ir/v3/{$token}/sendMessage";
        $res = wp_remote_post($url, [
            'timeout' => 20,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode([
                'chat_id' => $chat_id,
                'text'    => $text,
            ]),
        ]);

        if (is_wp_error($res)) {
            return ['success' => false, 'error' => $res->get_error_message()];
        }

        $body = json_decode(wp_remote_retrieve_body($res), true);
        $status = $body['status'] ?? '';
        $msg_id = $body['data']['message_id'] ?? ($body['result']['message_id'] ?? '');

        if ($status === 'OK' || !empty($msg_id)) {
            return [
                'success'    => true,
                'message_id' => (string) $msg_id,
                'chat_id'    => $chat_id,
                'method'     => 'rubika_sendMessage',
            ];
        }

        $raw_body = wp_remote_retrieve_body($res);
        $err = $body['status_det'] ?? ($body['dev_message'] ?? ($body['message'] ?? ($body['error'] ?? ($status ?: ('HTTP ' . wp_remote_retrieve_response_code($res) . ': ' . mb_substr($raw_body, 0, 150))))));
        if ((string) $err === 'INVALID_INPUT') {
            $err = 'INVALID_INPUT — شناسه کانال (chat_id) برای Bot API v3 روبیکا معتبر نیست. شناسه c0 اکانت شخصی با chat_id ربات متفاوت است؛ ربات را ادمین کانال کنید، یک پیام در کانال بفرستید و از دکمه «تشخیص خودکار» استفاده کنید.';
        }
        return ['success' => false, 'error' => (string) $err];
    }

    /**
     * Upload a featured image and send it with caption via Rubika Bot API v3 (requestSendFile -> upload -> sendFile).
     */
    private static function send_photo_to_rubika(string $token, string $chat_id, string $caption, string $photo_url = '', int $post_id = 0): array {
        $local_path = '';
        $temp_files = [];

        if ($post_id > 0) {
            $thumb_id = get_post_thumbnail_id($post_id);
            if ($thumb_id) {
                $attached = get_attached_file($thumb_id);
                if (is_string($attached) && $attached !== '' && file_exists($attached) && is_readable($attached)) {
                    $local_path = $attached;
                }
            }
        }

        if ($local_path === '' && $photo_url !== '') {
            $dl = wp_remote_get($photo_url, ['timeout' => 20]);
            if (!is_wp_error($dl) && (int) wp_remote_retrieve_response_code($dl) === 200) {
                $bytes = wp_remote_retrieve_body($dl);
                if ($bytes !== '') {
                    $tmp = @tempnam(sys_get_temp_dir(), 'omni_rubika_');
                    if ($tmp && file_put_contents($tmp, $bytes) !== false) {
                        $local_path = $tmp;
                        $temp_files[] = $tmp;
                    }
                }
            }
        }

        if ($local_path === '' || !file_exists($local_path)) {
            return ['success' => false, 'error' => 'تصویر شاخص در دسترس نیست.'];
        }

        $cleanup = function () use (&$temp_files): void {
            foreach ($temp_files as $f) {
                if (is_string($f) && $f !== '' && file_exists($f)) {
                    @unlink($f);
                }
            }
        };

        // Convert WebP to JPEG if GD supports it so Rubika Image uploader always accepts the file
        $ext_lower = strtolower((string) pathinfo($local_path, PATHINFO_EXTENSION));
        $upload_path = $local_path;
        $upload_mime = 'image/jpeg';
        $upload_name = 'cover.jpg';

        if ($ext_lower === 'webp' && function_exists('imagecreatefromwebp') && function_exists('imagejpeg')) {
            $im = @imagecreatefromwebp($local_path);
            if ($im) {
                $jpg_tmp = @tempnam(sys_get_temp_dir(), 'omni_rubika_jpg_');
                if ($jpg_tmp && @imagejpeg($im, $jpg_tmp, 88)) {
                    $upload_path = $jpg_tmp;
                    $temp_files[] = $jpg_tmp;
                }
                imagedestroy($im);
            } else {
                $upload_mime = 'image/webp';
                $upload_name = 'cover.webp';
            }
        } elseif ($ext_lower === 'png') {
            $upload_mime = 'image/png';
            $upload_name = 'cover.png';
        } elseif ($ext_lower === 'webp') {
            $upload_mime = 'image/webp';
            $upload_name = 'cover.webp';
        }

        $file_bytes = @file_get_contents($upload_path);
        if ($file_bytes === false || $file_bytes === '') {
            $cleanup();
            return ['success' => false, 'error' => 'خطا در خواندن فایل تصویر.'];
        }

        // Step 1: requestSendFile
        $req_res = wp_remote_post("https://botapi.rubika.ir/v3/{$token}/requestSendFile", [
            'timeout' => 20,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode(['type' => 'Image']),
        ]);
        if (is_wp_error($req_res)) {
            $cleanup();
            return ['success' => false, 'error' => $req_res->get_error_message()];
        }
        $req_body = json_decode(wp_remote_retrieve_body($req_res), true);
        $upload_url = (string) ($req_body['data']['upload_url'] ?? ($req_body['upload_url'] ?? ''));
        if ($upload_url === '') {
            $cleanup();
            return ['success' => false, 'error' => 'لینک آپلود از روبیکا دریافت نشد.'];
        }

        // Step 2: Upload binary file as multipart/form-data (field name: file)
        $boundary = '----OmniRubikaBoundary' . wp_generate_password(16, false, false);
        $multipart_body = "--{$boundary}\r\n"
            . "Content-Disposition: form-data; name=\"file\"; filename=\"{$upload_name}\"\r\n"
            . "Content-Type: {$upload_mime}\r\n\r\n"
            . $file_bytes . "\r\n"
            . "--{$boundary}--\r\n";

        $up_res = wp_remote_post($upload_url, [
            'timeout' => 30,
            'headers' => ['Content-Type' => 'multipart/form-data; boundary=' . $boundary],
            'body'    => $multipart_body,
        ]);
        $cleanup();

        if (is_wp_error($up_res)) {
            return ['success' => false, 'error' => $up_res->get_error_message()];
        }
        $up_body = json_decode(wp_remote_retrieve_body($up_res), true);
        $file_id = (string) ($up_body['data']['file_id'] ?? ($up_body['file_id'] ?? ''));
        if ($file_id === '') {
            return ['success' => false, 'error' => 'شناسه file_id پس از آپلود تصویر در روبیکا دریافت نشد.'];
        }

        // Step 3: sendFile with Image + caption
        $send_res = wp_remote_post("https://botapi.rubika.ir/v3/{$token}/sendFile", [
            'timeout' => 20,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode([
                'chat_id' => $chat_id,
                'file_id' => $file_id,
                'type'    => 'Image',
                'text'    => $caption,
            ]),
        ]);
        if (is_wp_error($send_res)) {
            return ['success' => false, 'error' => $send_res->get_error_message()];
        }

        $send_body = json_decode(wp_remote_retrieve_body($send_res), true);
        $status = (string) ($send_body['status'] ?? '');
        $msg_id = (string) ($send_body['data']['message_id'] ?? ($send_body['result']['message_id'] ?? ''));

        if ($status === 'OK' || $msg_id !== '') {
            return [
                'success'    => true,
                'message_id' => $msg_id,
                'chat_id'    => $chat_id,
                'method'     => 'rubika_sendFile',
            ];
        }

        return ['success' => false, 'error' => (string) ($send_body['status_det'] ?? ($send_body['message'] ?? $status ?: 'sendFile failed'))];
    }

    /**
     * Discover valid Rubika Bot API v3 chat_id values via getUpdates.
     */
    public static function discover_rubika_chats(string $token): array {
        $token = trim($token);
        if (empty($token)) {
            return ['success' => false, 'error' => 'ابتدا توکن ربات روبیکا را وارد یا ذخیره کنید.'];
        }

        $url = "https://botapi.rubika.ir/v3/{$token}/getUpdates";
        $res = wp_remote_post($url, [
            'timeout' => 20,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode(['limit' => 50]),
        ]);

        if (is_wp_error($res)) {
            return ['success' => false, 'error' => $res->get_error_message()];
        }

        $raw_body = wp_remote_retrieve_body($res);
        $body = json_decode($raw_body, true);
        if (!is_array($body)) {
            return ['success' => false, 'error' => 'پاسخ نامعتبر از سرور روبیکا: ' . mb_substr($raw_body, 0, 150)];
        }

        $status = (string) ($body['status'] ?? '');
        if ($status !== '' && $status !== 'OK') {
            $err = (string) ($body['status_det'] ?? ($body['dev_message'] ?? ($body['message'] ?? $status)));
            return ['success' => false, 'error' => "خطای روبیکا: {$err}"];
        }

        $updates = $body['data']['updates'] ?? ($body['updates'] ?? []);
        if (!is_array($updates)) {
            $updates = [];
        }

        $chats = [];
        foreach ($updates as $u) {
            if (!is_array($u)) {
                continue;
            }
            $cid = trim((string) (
                $u['chat_id']
                ?? ($u['new_message']['chat_id'] ?? '')
                ?? ($u['updated_message']['chat_id'] ?? '')
                ?? ($u['chat']['chat_id'] ?? '')
            ));
            if ($cid === '') {
                continue;
            }
            $preview = trim((string) (
                $u['new_message']['text']
                ?? ($u['updated_message']['text'] ?? '')
                ?? ($u['type'] ?? '')
            ));
            $chats[$cid] = [
                'chat_id' => $cid,
                'type'    => (string) ($u['type'] ?? ($u['chat']['chat_type'] ?? '')),
                'preview' => mb_substr($preview, 0, 60, 'UTF-8'),
            ];
        }

        $chat_list = array_values($chats);
        if (empty($chat_list)) {
            return [
                'success' => false,
                'chats'   => [],
                'error'   => 'هیچ آپدیتی در getUpdates ربات یافت نشد. ربات را با دسترسی ارسال پیام ادمین کانال کنید، یک پیام آزمایشی در کانال بفرستید و بلافاصله دوباره روی «تشخیص خودکار» کلیک کنید.',
            ];
        }

        return [
            'success' => true,
            'chats'   => $chat_list,
            'message' => sprintf('%d شناسه معتبر از ربات روبیکا دریافت شد.', count($chat_list)),
        ];
    }

    /**
     * Delete message via Rubika Bot API v3.
     */
    public static function delete_from_rubika(string $token, string $chat_id, string $message_id): bool {
        $token = trim($token);
        $chat_id = trim($chat_id);
        if (empty($token) || empty($chat_id) || empty($message_id)) {
            return false;
        }

        $url = "https://botapi.rubika.ir/v3/{$token}/deleteMessage";
        $res = wp_remote_post($url, [
            'timeout' => 15,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode([
                'chat_id'    => $chat_id,
                'message_id' => $message_id,
            ]),
        ]);

        if (is_wp_error($res)) {
            return false;
        }

        $body = json_decode(wp_remote_retrieve_body($res), true);
        return ($body['status'] ?? '') === 'OK';
    }

    /**
     * Send article message (with photo if available, falling back to text) to Telegram or Bale.
     */
    public static function send_to_channel(
        string $platform,
        string $token,
        string $chat_id,
        string $photo_url,
        string $caption,
        string $utm_url
    ): array {
        $token = trim($token);
        $chat_id = trim($chat_id);
        if (empty($token) || empty($chat_id)) {
            return ['success' => false, 'error' => 'توکن یا شناسه کانال تنظیم نشده است.'];
        }

        $encoded_token = rawurlencode($token);
        $api_base = ($platform === 'bale')
            ? "https://tapi.bale.ai/bot{$encoded_token}/"
            : "https://api.telegram.org/bot{$encoded_token}/";

        $reply_markup = [
            'inline_keyboard' => [
                [
                    [
                        'text' => 'مطالعه مقاله کامل 🔗',
                        'url'  => $utm_url,
                    ],
                ],
            ],
        ];

        $is_bale = ($platform === 'bale');

        // 1. Try sendPhoto if featured image exists
        if (!empty($photo_url)) {
            $photo_payload = [
                'chat_id'      => $chat_id,
                'photo'        => $photo_url,
                'caption'      => $caption,
                'reply_markup' => $reply_markup,
            ];
            if (!$is_bale) {
                $photo_payload['parse_mode'] = 'HTML';
            }

            $res = wp_remote_post($api_base . 'sendPhoto', [
                'timeout' => 20,
                'headers' => ['Content-Type' => 'application/json'],
                'body'    => wp_json_encode($photo_payload),
            ]);

            if (!is_wp_error($res)) {
                $body = json_decode(wp_remote_retrieve_body($res), true);
                if (!empty($body['ok']) && !empty($body['result']['message_id'])) {
                    return [
                        'success'    => true,
                        'message_id' => (int) $body['result']['message_id'],
                        'chat_id'    => $chat_id,
                        'method'     => 'sendPhoto',
                    ];
                }
            }
        }

        // 2. Fallback to sendMessage
        $msg_payload = [
            'chat_id'                  => $chat_id,
            'text'                     => $caption,
            'disable_web_page_preview' => false,
            'reply_markup'             => $reply_markup,
        ];
        if (!$is_bale) {
            $msg_payload['parse_mode'] = 'HTML';
        }

        $res = wp_remote_post($api_base . 'sendMessage', [
            'timeout' => 20,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode($msg_payload),
        ]);

        if (is_wp_error($res)) {
            return ['success' => false, 'error' => $res->get_error_message()];
        }

        $body = json_decode(wp_remote_retrieve_body($res), true);
        if (!empty($body['ok']) && !empty($body['result']['message_id'])) {
            return [
                'success'    => true,
                'message_id' => (int) $body['result']['message_id'],
                'chat_id'    => $chat_id,
                'method'     => 'sendMessage',
            ];
        }

        $err_desc = $body['description'] ?? ('HTTP ' . wp_remote_retrieve_response_code($res));
        return ['success' => false, 'error' => $err_desc];
    }

    /**
     * Delete an existing message from Telegram or Bale channel.
     */
    public static function delete_from_channel(string $platform, string $token, string $chat_id, int $message_id): bool {
        $token = trim($token);
        $chat_id = trim($chat_id);
        if (empty($token) || empty($chat_id) || $message_id <= 0) {
            return false;
        }

        $api_base = ($platform === 'bale')
            ? "https://tapi.bale.ai/bot{$token}/"
            : "https://api.telegram.org/bot{$token}/";

        $res = wp_remote_post($api_base . 'deleteMessage', [
            'timeout' => 15,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode([
                'chat_id'    => $chat_id,
                'message_id' => $message_id,
            ]),
        ]);

        if (is_wp_error($res)) {
            return false;
        }

        $body = json_decode(wp_remote_retrieve_body($res), true);
        return !empty($body['ok']);
    }

    /**
     * Edit an existing Telegram or Bale channel message (media + caption, caption only, or text).
     */
    public static function edit_channel_message(
        string $platform,
        string $token,
        string $chat_id,
        int $message_id,
        string $photo_url,
        string $caption,
        string $button_url,
        string $prev_method = 'sendPhoto',
        string $prev_photo_url = ''
    ): array {
        $token = trim($token);
        $chat_id = trim($chat_id);
        if (empty($token) || empty($chat_id) || $message_id <= 0) {
            return ['success' => false, 'error' => 'شناسه پیام یا تنظیمات کانال نامعتبر است.'];
        }

        $api_base = ($platform === 'bale')
            ? "https://tapi.bale.ai/bot{$token}/"
            : "https://api.telegram.org/bot{$token}/";

        $reply_markup = [
            'inline_keyboard' => [
                [
                    [
                        'text' => '🔗 مطالعه مقاله کامل',
                        'url'  => $button_url,
                    ],
                ],
            ],
        ];

        $is_bale = ($platform === 'bale');
        $is_photo_msg = ($prev_method !== 'sendMessage');

        // 1. If photo message and featured image changed (or unknown previous photo), try editMessageMedia
        if ($is_photo_msg && !empty($photo_url) && $photo_url !== $prev_photo_url) {
            $media_obj = [
                'type'    => 'photo',
                'media'   => $photo_url,
                'caption' => $caption,
            ];
            if (!$is_bale) {
                $media_obj['parse_mode'] = 'HTML';
            }
            $media_payload = [
                'chat_id'      => $chat_id,
                'message_id'   => $message_id,
                'media'        => $media_obj,
                'reply_markup' => $reply_markup,
            ];

            $res = wp_remote_post($api_base . 'editMessageMedia', [
                'timeout' => 20,
                'headers' => ['Content-Type' => 'application/json'],
                'body'    => wp_json_encode($media_payload),
            ]);

            if (!is_wp_error($res)) {
                $body = json_decode(wp_remote_retrieve_body($res), true);
                $desc = (string) ($body['description'] ?? '');
                if (!empty($body['ok']) || stripos($desc, 'message is not modified') !== false) {
                    return [
                        'success' => true,
                        'method'  => 'editMessageMedia',
                    ];
                }
            }
        }

        // 2. Edit caption for photo messages
        if ($is_photo_msg) {
            $caption_payload = [
                'chat_id'      => $chat_id,
                'message_id'   => $message_id,
                'caption'      => $caption,
                'reply_markup' => $reply_markup,
            ];
            if (!$is_bale) {
                $caption_payload['parse_mode'] = 'HTML';
            }

            $res = wp_remote_post($api_base . 'editMessageCaption', [
                'timeout' => 20,
                'headers' => ['Content-Type' => 'application/json'],
                'body'    => wp_json_encode($caption_payload),
            ]);

            if (!is_wp_error($res)) {
                $body = json_decode(wp_remote_retrieve_body($res), true);
                $desc = (string) ($body['description'] ?? '');
                if (!empty($body['ok']) || stripos($desc, 'message is not modified') !== false) {
                    return [
                        'success' => true,
                        'method'  => 'editMessageCaption',
                    ];
                }
                if (stripos($desc, 'there is no caption') === false) {
                    return ['success' => false, 'error' => $desc ?: ('HTTP ' . wp_remote_retrieve_response_code($res))];
                }
            }
        }

        // 3. Edit text for text-only messages (or fallback when original message had no photo)
        $text_payload = [
            'chat_id'                  => $chat_id,
            'message_id'               => $message_id,
            'text'                     => $caption,
            'disable_web_page_preview' => false,
            'reply_markup'             => $reply_markup,
        ];
        if (!$is_bale) {
            $text_payload['parse_mode'] = 'HTML';
        }

        $res = wp_remote_post($api_base . 'editMessageText', [
            'timeout' => 20,
            'headers' => ['Content-Type' => 'application/json'],
            'body'    => wp_json_encode($text_payload),
        ]);

        if (is_wp_error($res)) {
            return ['success' => false, 'error' => $res->get_error_message()];
        }

        $body = json_decode(wp_remote_retrieve_body($res), true);
        $desc = (string) ($body['description'] ?? '');
        if (!empty($body['ok']) || stripos($desc, 'message is not modified') !== false) {
            return [
                'success' => true,
                'method'  => 'editMessageText',
            ];
        }

        return ['success' => false, 'error' => $desc ?: ('HTTP ' . wp_remote_retrieve_response_code($res))];
    }

    /**
     * Update already-broadcasted Telegram/Bale messages for a published post in place.
     */
    public static function update_existing_broadcast(int $post_id): array {
        $post = get_post($post_id);
        if (!$post || $post->post_type !== 'post' || $post->post_status !== 'publish') {
            return ['success' => false, 'message' => 'فقط مقالات منتشرشده قابل به‌روزرسانی در کانال هستند.'];
        }

        $existing_msgs = get_post_meta($post_id, self::META_MESSAGES, true);
        if (!is_array($existing_msgs) || empty($existing_msgs)) {
            return ['success' => false, 'message' => 'این مقاله هنوز در کانالی منتشر نشده است تا ویرایش شود.'];
        }

        $lock_key = 'omni_ai_bc_upd_lock_' . $post_id;
        if (get_transient($lock_key)) {
            return ['success' => false, 'skipped' => true, 'message' => 'به‌روزرسانی پیام کانال هم‌اکنون در حال انجام است.'];
        }
        set_transient($lock_key, 1, 15);

        $settings = self::get_settings();
        $article_url = self::get_article_url($post, $settings['blog_base_url']);
        $thumb_id = get_post_thumbnail_id($post_id);
        $photo_url = $thumb_id ? (string) wp_get_attachment_image_url($thumb_id, 'large') : '';

        $results = [];
        $any_updated = false;

        if (!empty($existing_msgs['telegram']['message_id']) && !empty($settings['telegram_bot_token'])) {
            $tg_meta = $existing_msgs['telegram'];
            $tg_chat_id = (string) ($tg_meta['chat_id'] ?? $settings['telegram_chat_id']);
            $tg_url = add_query_arg(['utm_source' => 'telegram', 'utm_medium' => 'social'], $article_url);
            $tg_caption = self::format_caption($post, $tg_url);
            $tg_prev_method = (string) ($tg_meta['method'] ?? 'sendPhoto');

            // Telegram cannot convert a text-only message into a photo message via editMessageMedia.
            // If the old message was text-only and now we have a photo, delete the old one and send a fresh photo message.
            if ($tg_prev_method === 'sendMessage' && !empty($photo_url)) {
                self::delete_from_channel('telegram', $settings['telegram_bot_token'], $tg_chat_id, (int) $tg_meta['message_id']);
                $tg_res = self::send_to_channel('telegram', $settings['telegram_bot_token'], $tg_chat_id, $photo_url, $tg_caption, $tg_url);
                $results['telegram'] = $tg_res;
                if (!empty($tg_res['success'])) {
                    $any_updated = true;
                    $existing_msgs['telegram'] = [
                        'chat_id'    => $tg_res['chat_id'],
                        'message_id' => $tg_res['message_id'],
                        'method'     => $tg_res['method'] ?? 'sendPhoto',
                        'photo_url'  => $photo_url,
                        'sent_at'    => $tg_meta['sent_at'] ?? current_time('mysql'),
                        'updated_at' => current_time('mysql'),
                    ];
                }
            } else {
                $tg_res = self::edit_channel_message(
                    'telegram',
                    $settings['telegram_bot_token'],
                    $tg_chat_id,
                    (int) $tg_meta['message_id'],
                    $photo_url,
                    $tg_caption,
                    $tg_url,
                    $tg_prev_method,
                    (string) ($tg_meta['photo_url'] ?? '')
                );
                // If Telegram reports the old message had no media/caption (was actually text-only) and we now have a photo, replace it cleanly
                if (empty($tg_res['success']) && !empty($photo_url) && stripos((string) ($tg_res['error'] ?? ''), 'message to edit not found') === false && stripos((string) ($tg_res['error'] ?? ''), 'there is no caption') !== false) {
                    self::delete_from_channel('telegram', $settings['telegram_bot_token'], $tg_chat_id, (int) $tg_meta['message_id']);
                    $tg_res = self::send_to_channel('telegram', $settings['telegram_bot_token'], $tg_chat_id, $photo_url, $tg_caption, $tg_url);
                    if (!empty($tg_res['success'])) {
                        $existing_msgs['telegram']['message_id'] = $tg_res['message_id'];
                        $existing_msgs['telegram']['method'] = $tg_res['method'] ?? 'sendPhoto';
                    }
                }
                $results['telegram'] = $tg_res;
                if (!empty($tg_res['success'])) {
                    $any_updated = true;
                    $existing_msgs['telegram']['photo_url'] = $photo_url;
                    $existing_msgs['telegram']['updated_at'] = current_time('mysql');
                }
            }
        }

        if (!empty($existing_msgs['bale']['message_id']) && !empty($settings['bale_bot_token'])) {
            $bale_meta = $existing_msgs['bale'];
            $bale_chat_id = (string) ($bale_meta['chat_id'] ?? $settings['bale_chat_id']);
            $bale_url = add_query_arg(['utm_source' => 'bale', 'utm_medium' => 'social'], $article_url);
            $bale_caption = self::format_plain_caption($post, $bale_url);
            $bale_prev_method = (string) ($bale_meta['method'] ?? 'sendPhoto');

            if ($bale_prev_method === 'sendMessage' && !empty($photo_url)) {
                self::delete_from_channel('bale', $settings['bale_bot_token'], $bale_chat_id, (int) $bale_meta['message_id']);
                $bale_res = self::send_to_channel('bale', $settings['bale_bot_token'], $bale_chat_id, $photo_url, $bale_caption, $bale_url);
                $results['bale'] = $bale_res;
                if (!empty($bale_res['success'])) {
                    $any_updated = true;
                    $existing_msgs['bale'] = [
                        'chat_id'    => $bale_res['chat_id'],
                        'message_id' => $bale_res['message_id'],
                        'method'     => $bale_res['method'] ?? 'sendPhoto',
                        'photo_url'  => $photo_url,
                        'sent_at'    => $bale_meta['sent_at'] ?? current_time('mysql'),
                        'updated_at' => current_time('mysql'),
                    ];
                }
            } else {
                $bale_res = self::edit_channel_message(
                    'bale',
                    $settings['bale_bot_token'],
                    $bale_chat_id,
                    (int) $bale_meta['message_id'],
                    $photo_url,
                    $bale_caption,
                    $bale_url,
                    $bale_prev_method,
                    (string) ($bale_meta['photo_url'] ?? '')
                );
                $results['bale'] = $bale_res;
                if (!empty($bale_res['success'])) {
                    $any_updated = true;
                    $existing_msgs['bale']['photo_url'] = $photo_url;
                    $existing_msgs['bale']['updated_at'] = current_time('mysql');
                }
            }
        }

        if (!empty($settings['rubika_enabled']) && !empty($settings['rubika_bot_token']) && !empty($settings['rubika_chat_id'])) {
            $rubika_meta = $existing_msgs['rubika'] ?? null;
            $rubika_chat_id = (string) ($rubika_meta['chat_id'] ?? $settings['rubika_chat_id']);
            $rubika_url = add_query_arg(['utm_source' => 'rubika', 'utm_medium' => 'social'], $article_url);
            $rubika_text = self::format_plain_caption($post, $rubika_url);

            if (!empty($rubika_meta['message_id'])) {
                self::delete_from_rubika($settings['rubika_bot_token'], $rubika_chat_id, (string) $rubika_meta['message_id']);
            }
            $rubika_res = self::send_to_rubika($settings['rubika_bot_token'], $rubika_chat_id, $rubika_text, $photo_url, $post_id);
            $results['rubika'] = $rubika_res;
            if (!empty($rubika_res['success'])) {
                $any_updated = true;
                $existing_msgs['rubika'] = [
                    'chat_id'    => $rubika_res['chat_id'],
                    'message_id' => $rubika_res['message_id'],
                    'method'     => $rubika_res['method'] ?? 'rubika_sendFile',
                    'photo_url'  => $photo_url,
                    'sent_at'    => $rubika_meta['sent_at'] ?? current_time('mysql'),
                    'updated_at' => current_time('mysql'),
                ];
            }
        }

        if ($any_updated) {
            update_post_meta($post_id, self::META_MESSAGES, $existing_msgs);
            $sample_caption = self::format_caption($post, $article_url);
            update_post_meta($post_id, self::META_LAST_HASH, md5($post->post_title . '|' . $photo_url . '|' . $sample_caption));
            delete_transient($lock_key);
            return [
                'success' => true,
                'post_id' => $post_id,
                'title'   => $post->post_title,
                'results' => $results,
                'message' => "پیام کانال برای مقاله «{$post->post_title}» با موفقیت به‌روزرسانی شد.",
            ];
        }

        delete_transient($lock_key);
        return [
            'success' => false,
            'post_id' => $post_id,
            'title'   => $post->post_title,
            'results' => $results,
            'message' => 'به‌روزرسانی پیام در کانال انجام نشد (ممکن است پیام قبلی حذف شده یا قابل ویرایش نباشد).',
        ];
    }

    /**
     * Broadcast a single published post to all enabled channels.
     */
    public static function broadcast_single_post(int $post_id, bool $force = false, ?bool $verify_live_override = null): array {
        $post = get_post($post_id);
        if (!$post || $post->post_type !== 'post' || $post->post_status !== 'publish') {
            return ['success' => false, 'message' => 'فقط مقالات منتشرشده (publish) قابل ارسال به کانال هستند.'];
        }

        if (!$force && !empty(get_post_meta($post_id, self::META_POSTED, true))) {
            return ['success' => false, 'skipped' => true, 'message' => 'این مقاله قبلاً ارسال شده است.'];
        }

        $lock_key = 'omni_ai_bc_lock_' . $post_id;
        if (get_transient($lock_key)) {
            return ['success' => false, 'skipped' => true, 'message' => 'ارسال این مقاله هم‌اکنون در حال انجام است.'];
        }
        set_transient($lock_key, 1, 60);

        $settings = self::get_settings();
        $tg_active = !empty($settings['telegram_enabled']) && !empty($settings['telegram_bot_token']) && !empty($settings['telegram_chat_id']);
        $bale_active = !empty($settings['bale_enabled']) && !empty($settings['bale_bot_token']) && !empty($settings['bale_chat_id']);
        $rubika_active = !empty($settings['rubika_enabled']) && !empty($settings['rubika_bot_token']) && !empty($settings['rubika_chat_id']);

        if (!$tg_active && !$bale_active && !$rubika_active) {
            delete_transient($lock_key);
            return ['success' => false, 'message' => 'هیچ کانال فعالی (تلگرام، بله یا روبیکا) تنظیم نشده است.'];
        }

        $article_url = self::get_article_url($post, $settings['blog_base_url']);
        $should_verify = $verify_live_override !== null ? $verify_live_override : !empty($settings['verify_live_url']);

        if ($should_verify && !self::is_url_live($article_url)) {
            delete_transient($lock_key);
            return [
                'success' => false,
                'not_live' => true,
                'message' => "آدرس مقاله هنوز روی سایت اصلی در دسترس نیست (404): {$article_url}",
            ];
        }

        $photo_url = '';
        $thumb_id = get_post_thumbnail_id($post_id);
        if ($thumb_id) {
            $photo_url = (string) wp_get_attachment_image_url($thumb_id, 'large');
        }

        $existing_msgs = get_post_meta($post_id, self::META_MESSAGES, true);
        if (!is_array($existing_msgs)) {
            $existing_msgs = [];
        }

        $results = [];
        $any_sent = false;

        if ($tg_active) {
            $tg_url = add_query_arg(['utm_source' => 'telegram', 'utm_medium' => 'social'], $article_url);
            $tg_caption = self::format_caption($post, $tg_url);
            $tg_meta = $existing_msgs['telegram'] ?? null;
            $tg_done = false;

            if ($force && is_array($tg_meta) && !empty($tg_meta['message_id'])) {
                $tg_chat = (string) ($tg_meta['chat_id'] ?? $settings['telegram_chat_id']);
                $tg_prev_method = (string) ($tg_meta['method'] ?? 'sendPhoto');
                if ($tg_prev_method === 'sendMessage' && !empty($photo_url)) {
                    self::delete_from_channel('telegram', $settings['telegram_bot_token'], $tg_chat, (int) $tg_meta['message_id']);
                } else {
                    $tg_edit = self::edit_channel_message(
                        'telegram',
                        $settings['telegram_bot_token'],
                        $tg_chat,
                        (int) $tg_meta['message_id'],
                        $photo_url,
                        $tg_caption,
                        $tg_url,
                        $tg_prev_method,
                        (string) ($tg_meta['photo_url'] ?? '')
                    );
                    if (!empty($tg_edit['success'])) {
                        $tg_done = true;
                        $any_sent = true;
                        $results['telegram'] = $tg_edit;
                        $existing_msgs['telegram']['photo_url'] = $photo_url;
                        $existing_msgs['telegram']['updated_at'] = current_time('mysql');
                    }
                }
            }

            if (!$tg_done) {
                $tg_res = self::send_to_channel('telegram', $settings['telegram_bot_token'], $settings['telegram_chat_id'], $photo_url, $tg_caption, $tg_url);
                $results['telegram'] = $tg_res;
                if (!empty($tg_res['success'])) {
                    $any_sent = true;
                    $existing_msgs['telegram'] = [
                        'chat_id'    => $tg_res['chat_id'],
                        'message_id' => $tg_res['message_id'],
                        'method'     => $tg_res['method'] ?? 'sendPhoto',
                        'photo_url'  => $photo_url,
                        'sent_at'    => current_time('mysql'),
                    ];
                }
            }
        }

        if ($bale_active) {
            $bale_url = add_query_arg(['utm_source' => 'bale', 'utm_medium' => 'social'], $article_url);
            $bale_caption = self::format_plain_caption($post, $bale_url);
            $bale_meta = $existing_msgs['bale'] ?? null;
            $bale_done = false;

            if ($force && is_array($bale_meta) && !empty($bale_meta['message_id'])) {
                $bale_chat = (string) ($bale_meta['chat_id'] ?? $settings['bale_chat_id']);
                $bale_prev_method = (string) ($bale_meta['method'] ?? 'sendPhoto');
                if ($bale_prev_method === 'sendMessage' && !empty($photo_url)) {
                    self::delete_from_channel('bale', $settings['bale_bot_token'], $bale_chat, (int) $bale_meta['message_id']);
                } else {
                    $bale_edit = self::edit_channel_message(
                        'bale',
                        $settings['bale_bot_token'],
                        $bale_chat,
                        (int) $bale_meta['message_id'],
                        $photo_url,
                        $bale_caption,
                        $bale_url,
                        $bale_prev_method,
                        (string) ($bale_meta['photo_url'] ?? '')
                    );
                    if (!empty($bale_edit['success'])) {
                        $bale_done = true;
                        $any_sent = true;
                        $results['bale'] = $bale_edit;
                        $existing_msgs['bale']['photo_url'] = $photo_url;
                        $existing_msgs['bale']['updated_at'] = current_time('mysql');
                    }
                }
            }

            if (!$bale_done) {
                $bale_res = self::send_to_channel('bale', $settings['bale_bot_token'], $settings['bale_chat_id'], $photo_url, $bale_caption, $bale_url);
                $results['bale'] = $bale_res;
                if (!empty($bale_res['success'])) {
                    $any_sent = true;
                    $existing_msgs['bale'] = [
                        'chat_id'    => $bale_res['chat_id'],
                        'message_id' => $bale_res['message_id'],
                        'method'     => $bale_res['method'] ?? 'sendPhoto',
                        'photo_url'  => $photo_url,
                        'sent_at'    => current_time('mysql'),
                    ];
                }
            }
        }

        if ($rubika_active) {
            $rubika_meta = $existing_msgs['rubika'] ?? null;
            $rubika_prev_method = is_array($rubika_meta) ? (string) ($rubika_meta['method'] ?? 'rubika_sendMessage') : '';
            $needs_photo_upgrade = $force && is_array($rubika_meta) && !empty($rubika_meta['message_id']) && $rubika_prev_method !== 'rubika_sendFile' && !empty($photo_url);

            if ($force && !empty($rubika_meta['message_id']) && !$needs_photo_upgrade) {
                $results['rubika'] = ['success' => true, 'skipped' => true];
                $any_sent = true;
            } else {
                if ($needs_photo_upgrade) {
                    $old_chat = (string) ($rubika_meta['chat_id'] ?? $settings['rubika_chat_id']);
                    self::delete_from_rubika($settings['rubika_bot_token'], $old_chat, (string) $rubika_meta['message_id']);
                }
                $rubika_url = add_query_arg(['utm_source' => 'rubika', 'utm_medium' => 'social'], $article_url);
                $rubika_text = self::format_plain_caption($post, $rubika_url);
                $rubika_res = self::send_to_rubika($settings['rubika_bot_token'], $settings['rubika_chat_id'], $rubika_text, $photo_url, $post_id);
                $results['rubika'] = $rubika_res;
                if (!empty($rubika_res['success'])) {
                    $any_sent = true;
                    $existing_msgs['rubika'] = [
                        'chat_id'    => $rubika_res['chat_id'],
                        'message_id' => $rubika_res['message_id'],
                        'method'     => $rubika_res['method'] ?? 'rubika_sendMessage',
                        'photo_url'  => $photo_url,
                        'sent_at'    => current_time('mysql'),
                    ];
                }
            }
        }

        if ($any_sent) {
            update_post_meta($post_id, self::META_POSTED, current_time('mysql'));
            update_post_meta($post_id, self::META_MESSAGES, $existing_msgs);
            $sample_caption = self::format_caption($post, $article_url);
            update_post_meta($post_id, self::META_LAST_HASH, md5($post->post_title . '|' . $photo_url . '|' . $sample_caption));
            delete_transient($lock_key);
            return [
                'success' => true,
                'post_id' => $post_id,
                'title'   => $post->post_title,
                'results' => $results,
            ];
        }

        delete_transient($lock_key);
        return [
            'success' => false,
            'post_id' => $post_id,
            'title'   => $post->post_title,
            'results' => $results,
            'message' => 'ارسال به کانال‌ها با خطا مواجه شد.',
        ];
    }

    /**
     * Broadcast all newly published posts that haven't been sent yet.
     */
    public static function broadcast_pending_posts(int $limit = 10): array {
        $posts = get_posts([
            'post_type'      => 'post',
            'post_status'    => 'publish',
            'posts_per_page' => $limit,
            'orderby'        => 'date',
            'order'          => 'ASC',
            'meta_query'     => [
                [
                    'key'     => self::META_POSTED,
                    'compare' => 'NOT EXISTS',
                ],
            ],
        ]);

        if (empty($posts)) {
            return [
                'success' => true,
                'sent'    => 0,
                'failed'  => 0,
                'details' => [],
                'message' => 'هیچ مقاله جدیدِ ارسال‌نشده‌ای یافت نشد.',
            ];
        }

        $sent = 0;
        $failed = 0;
        $details = [];

        foreach ($posts as $p) {
            $res = self::broadcast_single_post($p->ID, false);
            if (!empty($res['success'])) {
                $sent++;
            } else {
                $failed++;
            }
            $details[] = $res;
        }

        return [
            'success' => $sent > 0 || $failed === 0,
            'sent'    => $sent,
            'failed'  => $failed,
            'details' => $details,
            'message' => sprintf('%d مقاله با موفقیت به کانال‌ها ارسال شد (%d ناموفق).', $sent, $failed),
        ];
    }

    /**
     * Send a test message to a specific platform (for staging/testing verification).
     */
    public static function send_test_message(string $platform): array {
        $settings = self::get_settings();
        $site_url = home_url('/');
        $time_str = current_time('Y/m/d H:i');

        if ($platform === 'telegram') {
            $msg = "🧪 <b>پیام آزمایشی Omni AI Suite</b>\n\nاتصال ربات تلگرام به کانال با موفقیت برقرار شد.\n🌐 مبدا: {$site_url}\n🕒 زمان: {$time_str}";
            return self::send_to_channel('telegram', $settings['telegram_bot_token'], $settings['telegram_chat_id'], '', $msg, $settings['blog_base_url']);
        }

        if ($platform === 'bale') {
            $msg = "🧪 <b>پیام آزمایشی Omni AI Suite</b>\n\nاتصال ربات بله به کانال با موفقیت برقرار شد.\n🌐 مبدا: {$site_url}\n🕒 زمان: {$time_str}";
            return self::send_to_channel('bale', $settings['bale_bot_token'], $settings['bale_chat_id'], '', $msg, $settings['blog_base_url']);
        }

        if ($platform === 'rubika') {
            $msg = "🧪 پیام آزمایشی Omni AI Suite\n\nاتصال ربات روبیکا به کانال با موفقیت برقرار شد.\n🌐 مبدا: {$site_url}\n🕒 زمان: {$time_str}";
            return self::send_to_rubika($settings['rubika_bot_token'], $settings['rubika_chat_id'], $msg);
        }

        return ['success' => false, 'error' => 'پلتفرم نامعتبر است.'];
    }

    /**
     * Check if at least one article was created today; if not, send a reminder to Telegram/Bale.
     */
    public static function maybe_send_daily_reminder(bool $force = false): array {
        $settings = self::get_settings();
        if (!$force && empty($settings['daily_reminder_enabled'])) {
            return ['success' => false, 'skipped' => true, 'message' => 'هشدار روزانه غیرفعال است.'];
        }

        $today = current_time('Y-m-d');
        $now_hm = current_time('H:i');
        $target_hm = preg_match('/^\d{2}:\d{2}$/', (string) ($settings['daily_reminder_time'] ?? ''))
            ? (string) $settings['daily_reminder_time']
            : '20:00';

        if (!$force) {
            if ($now_hm < $target_hm) {
                return ['success' => false, 'skipped' => true, 'message' => 'هنوز به ساعت هشدار نرسیده است.'];
            }
            if (get_option('omni_ai_last_reminder_date', '') === $today) {
                return ['success' => false, 'skipped' => true, 'message' => 'هشدار امروز قبلاً ارسال شده است.'];
            }
        }

        $today_parts = explode('-', $today);
        $todays_posts = get_posts([
            'post_type'      => 'post',
            'post_status'    => ['publish', 'future', 'pending', 'draft'],
            'posts_per_page' => 1,
            'fields'         => 'ids',
            'date_query'     => [
                [
                    'year'  => (int) $today_parts[0],
                    'month' => (int) $today_parts[1],
                    'day'   => (int) $today_parts[2],
                ],
            ],
        ]);

        if (!$force && !empty($todays_posts)) {
            return ['success' => true, 'skipped' => true, 'message' => 'برای امروز مقاله ثبت شده است؛ نیازی به هشدار نیست.'];
        }

        $admin_url = admin_url('admin.php?page=omni-ai-suite#/calendar');
        $status_line = empty($todays_posts)
            ? "امروز ({$today}) هنوز هیچ مقاله‌ای در وبلاگ ثبت نکرده‌اید."
            : "تست هشدار روزانه ({$today}) — امروز " . count($todays_posts) . " مقاله ثبت شده است.";

        $msg = "⏰ <b>یادآور انتشار مقاله روزانه — زبراکد</b>\n\n{$status_line}\n\n💡 می‌توانید از تقویم محتوایی یا بخش مطالب جدید وب در پنل وردپرس، سریع یک مقاله بسازید:\n{$admin_url}";

        $results = [];
        $any_sent = false;

        if (!empty($settings['daily_reminder_telegram']) && !empty($settings['telegram_bot_token'])) {
            $chat_id = trim((string) ($settings['daily_reminder_telegram_chat_id'] ?? '')) ?: trim((string) $settings['telegram_chat_id']);
            if ($chat_id !== '') {
                $res = self::send_to_channel('telegram', $settings['telegram_bot_token'], $chat_id, '', $msg, $admin_url);
                $results['telegram'] = $res;
                if (!empty($res['success'])) {
                    $any_sent = true;
                }
            }
        }

        if (!empty($settings['daily_reminder_bale']) && !empty($settings['bale_bot_token'])) {
            $chat_id = trim((string) ($settings['daily_reminder_bale_chat_id'] ?? '')) ?: trim((string) $settings['bale_chat_id']);
            if ($chat_id !== '') {
                $res = self::send_to_channel('bale', $settings['bale_bot_token'], $chat_id, '', $msg, $admin_url);
                $results['bale'] = $res;
                if (!empty($res['success'])) {
                    $any_sent = true;
                }
            }
        }

        if ($any_sent && !$force) {
            update_option('omni_ai_last_reminder_date', $today, false);
        }

        $err_msg = 'هیچ کانال/ربات فعالی برای ارسال هشدار تنظیم نشده است.';
        if (!$any_sent && !empty($results)) {
            $errors = [];
            foreach ($results as $plat => $r) {
                if (!empty($r['error'])) {
                    $errors[] = strtoupper($plat) . ': ' . $r['error'];
                }
            }
            if (!empty($errors)) {
                $err_msg = implode(' | ', $errors);
            }
        }

        return [
            'success' => $any_sent,
            'results' => $results,
            'message' => $any_sent ? 'هشدار یادآور با موفقیت ارسال شد.' : $err_msg,
        ];
    }
}
