<?php
namespace OmniAI\Modules;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * WebP Auto-Converter Module.
 * Automatically converts uploaded PNG and JPEG images to WebP with crystal-clear 88% visual quality
 * and replaces the bulky original file to keep the server clean and fast for headless Next.js blogs.
 */
class Webp_Converter implements Module_Interface {
    const QUALITY = 80;

    public function get_id(): string {
        return 'webp_converter';
    }

    public function get_title(): string {
        return __('تبدیل خودکار به WebP (بهینه‌سازی تصاویر)', 'omni-ai-suite');
    }

    public function get_description(): string {
        return __('تبدیل خودکار و بدون افت کیفیت تمام تصاویر آپلودی (PNG و JPEG) به فرمت فوق‌سبک مدرن WebP، کاهش حجم هوشمند و پر کردن خودکار تمام متادیتای تصویر (عنوان، متن جایگزین، توضیح کوتاه و توضیحات).', 'omni-ai-suite');
    }

    public function is_active(): bool {
        $states = get_option('omni_ai_modules', []);
        return !isset($states[$this->get_id()]) || (bool) $states[$this->get_id()];
    }

    public function register(): void {
        // Rename images uploaded from post creation/edit screens to clean English, section-aware filenames
        add_filter('wp_handle_upload_prefilter', [$this, 'rename_post_editor_upload'], 10, 1);

        // Convert uploads on the fly
        add_filter('wp_handle_upload', [$this, 'convert_uploaded_image_to_webp'], 10, 1);
        add_filter('wp_handle_sideload', [$this, 'convert_uploaded_image_to_webp'], 10, 1);

        // Ensure all generated sub-sizes (thumbnails) use WebP format if supported
        add_filter('image_editor_output_format', [$this, 'force_webp_subsizes'], 10, 1);

        // Ensure optimal visual quality (80%) for WebP thumbnail generation (keeps files under 100KB)
        add_filter('wp_editor_set_quality', [$this, 'set_webp_quality'], 10, 2);

        // Auto-fill all attachment metadata (Title, Alt Text, Caption, Description) on upload
        add_action('add_attachment', [$this, 'auto_fill_attachment_metadata'], 10, 1);

        // Auto-sync attachment metadata when an image is set as featured image (post thumbnail)
        add_action('added_post_meta', [$this, 'on_post_thumbnail_change'], 10, 4);
        add_action('updated_post_meta', [$this, 'on_post_thumbnail_change'], 10, 4);
    }

    /**
     * Detects whether the current upload originated from a post creation or edit screen
     * and returns the associated parent post ID (or 0 if uploaded from standalone Media Library).
     *
     * @return int
     */
    private function detect_post_editor_parent_id(): int {
        $referer = isset($_SERVER['HTTP_REFERER']) ? (string) wp_unslash($_SERVER['HTTP_REFERER']) : '';

        // Explicitly ignore standalone Media Library pages when no post_id is passed
        $is_standalone_media = ($referer !== '' && (str_contains($referer, 'upload.php') || str_contains($referer, 'media-new.php')));

        $post_id = 0;
        if (!empty($_POST['post_id'])) {
            $post_id = absint($_POST['post_id']);
        } elseif (!empty($_REQUEST['post_id'])) {
            $post_id = absint($_REQUEST['post_id']);
        } elseif (!empty($_POST['post'])) {
            $post_id = absint($_POST['post']);
        } elseif (!empty($_REQUEST['post'])) {
            $post_id = absint($_REQUEST['post']);
        }

        // Fallback: parse ?post=123 from HTTP_REFERER when editing in post.php
        if ($post_id <= 0 && $referer !== '' && str_contains($referer, 'post.php')) {
            $query_str = (string) wp_parse_url($referer, PHP_URL_QUERY);
            if ($query_str !== '') {
                parse_str($query_str, $ref_params);
                if (!empty($ref_params['post'])) {
                    $post_id = absint($ref_params['post']);
                }
            }
        }

        if ($post_id <= 0) {
            return 0;
        }

        if ($is_standalone_media && empty($_POST['post_id']) && empty($_POST['post'])) {
            return 0;
        }

        $post = get_post($post_id);
        if (!($post instanceof \WP_Post)) {
            return 0;
        }

        // Ignore attachments and revisions
        if (in_array($post->post_type, ['attachment', 'revision', 'nav_menu_item'], true)) {
            return 0;
        }

        return (int) $post->ID;
    }

    /**
     * Builds a clean, English, section-aware base filename (without extension) for a post image.
     * Example outputs:
     *  - post-nginx-reverse-proxy-featured
     *  - post-nginx-reverse-proxy-content-1
     *  - page-about-us-content-1
     *  - post-42-content-1
     *
     * @param \WP_Post $post
     * @param string   $role  'featured' | 'content'
     * @param int      $index Optional numeric index (1, 2, ...)
     * @return string
     */
    public static function build_english_post_image_basename(\WP_Post $post, string $role = 'content', int $index = 0): string {
        $section = preg_replace('/[^a-z0-9]+/', '-', strtolower((string) $post->post_type));
        $section = trim((string) $section, '-') ?: 'post';

        // 1. Try existing ASCII English post_name (slug)
        $slug = '';
        $raw_name = urldecode((string) $post->post_name);
        if ($raw_name !== '' && $raw_name !== 'auto-draft' && preg_match('/^[a-zA-Z0-9\-_]+$/', $raw_name)) {
            $slug = strtolower(preg_replace('/[^a-z0-9]+/i', '-', $raw_name));
            $slug = trim((string) $slug, '-');
        }

        // 2. Try extracting English words from post_title
        if (strlen($slug) < 2 && !empty($post->post_title)) {
            if (preg_match_all('/[a-zA-Z0-9]{2,}/', (string) $post->post_title, $matches) && !empty($matches[0])) {
                $slug = strtolower(implode('-', array_slice($matches[0], 0, 5)));
                $slug = trim((string) preg_replace('/-+/', '-', $slug), '-');
            }
        }

        // 3. Try primary category English slug for posts
        if (strlen($slug) < 2 && $post->post_type === 'post') {
            $cats = get_the_category($post->ID);
            if (is_array($cats) && !empty($cats)) {
                foreach ($cats as $cat) {
                    $cat_slug = urldecode((string) $cat->slug);
                    if ($cat_slug !== '' && strtolower($cat_slug) !== 'uncategorized' && preg_match('/^[a-zA-Z0-9\-_]+$/', $cat_slug)) {
                        $clean_cat = trim((string) preg_replace('/[^a-z0-9]+/i', '-', strtolower($cat_slug)), '-');
                        if ($clean_cat !== '') {
                            $slug = "{$clean_cat}-{$post->ID}";
                            break;
                        }
                    }
                }
            }
        }

        // 4. Fallback to post ID
        if (strlen($slug) < 2) {
            $slug = (string) $post->ID;
        }

        // Keep slug concise (max 45 chars, break cleanly on hyphen)
        if (strlen($slug) > 45) {
            $slug = rtrim(substr($slug, 0, 45), '-');
        }

        $clean_role = ($role === 'featured') ? 'featured' : 'content';
        $base = "{$section}-{$slug}-{$clean_role}";
        if ($index > 0) {
            $base .= '-' . $index;
        }

        return trim((string) preg_replace('/-+/', '-', $base), '-');
    }

    /**
     * Prefilter for uploads: when an image is uploaded from a post creation/edit page,
     * generate a clean English, section-aware filename before WordPress writes it to disk.
     *
     * @param array $file
     * @return array
     */
    public function rename_post_editor_upload(array $file): array {
        if (!empty($file['error']) || empty($file['name'])) {
            return $file;
        }

        $ext = strtolower((string) pathinfo((string) $file['name'], PATHINFO_EXTENSION));
        $mime = strtolower((string) ($file['type'] ?? ''));
        $allowed_exts = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'];

        if (!in_array($ext, $allowed_exts, true) && !str_starts_with($mime, 'image/')) {
            return $file;
        }

        $parent_id = $this->detect_post_editor_parent_id();
        if ($parent_id <= 0) {
            return $file;
        }

        $post = get_post($parent_id);
        if (!($post instanceof \WP_Post)) {
            return $file;
        }

        // Determine next sequential index for images attached to this post
        $existing_attachments = get_children([
            'post_parent'    => $parent_id,
            'post_type'      => 'attachment',
            'post_mime_type' => 'image',
            'fields'         => 'ids',
            'numberposts'    => 100,
        ]);
        $next_index = is_array($existing_attachments) ? (count($existing_attachments) + 1) : 1;

        $base_name = self::build_english_post_image_basename($post, 'content', $next_index);
        $final_ext = $ext ?: 'png';

        $file['name'] = "{$base_name}.{$final_ext}";
        return $file;
    }

    /**
     * Checks if a filename (without extension) already matches our clean English section-aware format.
     */
    private static function is_already_clean_post_filename(string $filename_no_ext, \WP_Post $post, string $role): bool {
        $expected_prefix = self::build_english_post_image_basename($post, $role, 0);
        if ($filename_no_ext === $expected_prefix) {
            return true;
        }
        return (bool) preg_match('/^' . preg_quote($expected_prefix, '/') . '-\d+$/', $filename_no_ext);
    }

    /**
     * Collects existing image attachments associated with posts (via post_parent or _thumbnail_id)
     * that can be renamed to clean English section-aware filenames.
     *
     * @param int $limit
     * @return array
     */
    public static function collect_renameable_post_images(int $limit = 100): array {
        global $wpdb;

        $limit = max(1, min(200, $limit));

        // Build map of thumbnail_id => post_id for all posts/pages
        $thumb_rows = $wpdb->get_results(
            "SELECT pm.post_id, pm.meta_value AS attach_id
             FROM {$wpdb->postmeta} pm
             INNER JOIN {$wpdb->posts} p ON p.ID = pm.post_id
             WHERE pm.meta_key = '_thumbnail_id'
               AND pm.meta_value != ''
               AND p.post_type NOT IN ('attachment', 'revision', 'nav_menu_item')
               AND p.post_status NOT IN ('trash', 'auto-draft')",
            ARRAY_A
        );

        $featured_map = [];
        if (is_array($thumb_rows)) {
            foreach ($thumb_rows as $row) {
                $aid = absint($row['attach_id'] ?? 0);
                $pid = absint($row['post_id'] ?? 0);
                if ($aid > 0 && $pid > 0 && !isset($featured_map[$aid])) {
                    $featured_map[$aid] = $pid;
                }
            }
        }

        // Fetch image attachments
        $attachments = get_posts([
            'post_type'      => 'attachment',
            'post_mime_type' => 'image',
            'post_status'    => 'inherit',
            'posts_per_page' => 500,
            'orderby'        => 'ID',
            'order'          => 'ASC',
        ]);

        $items = [];
        $per_post_counter = [];

        foreach ($attachments as $att) {
            if (!($att instanceof \WP_Post)) {
                continue;
            }
            $attach_id = (int) $att->ID;
            $role = isset($featured_map[$attach_id]) ? 'featured' : 'content';
            $parent_id = isset($featured_map[$attach_id]) ? $featured_map[$attach_id] : (int) $att->post_parent;

            if ($parent_id <= 0) {
                continue;
            }

            $parent_post = get_post($parent_id);
            if (!($parent_post instanceof \WP_Post) || in_array($parent_post->post_type, ['attachment', 'revision', 'nav_menu_item'], true) || $parent_post->post_status === 'trash') {
                continue;
            }

            $file_path = get_attached_file($attach_id);
            if (empty($file_path) || !file_exists($file_path)) {
                continue;
            }

            $path_info = pathinfo($file_path);
            $old_filename = $path_info['filename'] ?? '';
            $ext = strtolower((string) ($path_info['extension'] ?? ''));
            if ($old_filename === '' || $ext === '') {
                continue;
            }

            $already_clean_file = self::is_already_clean_post_filename($old_filename, $parent_post, $role);
            $current_title = trim((string) $att->post_title);

            if ($already_clean_file) {
                // File is already cleanly named; check if attachment Title still needs to match the filename
                if ($current_title === $old_filename) {
                    continue;
                }

                $items[] = [
                    'attachment_id' => $attach_id,
                    'post_id'       => $parent_id,
                    'post_title'    => $parent_post->post_title ?: ('#' . $parent_id),
                    'post_type'     => $parent_post->post_type,
                    'role'          => $role,
                    'old_basename'  => basename($file_path),
                    'new_basename'  => basename($file_path),
                    'old_title'     => $current_title,
                    'new_title'     => $old_filename,
                    'title_only'    => true,
                    'file_path'     => $file_path,
                ];

                if (count($items) >= $limit) {
                    break;
                }
                continue;
            }

            $counter_key = $parent_id . '_' . $role;
            $per_post_counter[$counter_key] = ($per_post_counter[$counter_key] ?? 0) + 1;
            $index = ($role === 'featured' && $per_post_counter[$counter_key] === 1) ? 0 : $per_post_counter[$counter_key];

            $new_base = self::build_english_post_image_basename($parent_post, $role, $index);
            $new_basename = "{$new_base}.{$ext}";

            $items[] = [
                'attachment_id' => $attach_id,
                'post_id'       => $parent_id,
                'post_title'    => $parent_post->post_title ?: ('#' . $parent_id),
                'post_type'     => $parent_post->post_type,
                'role'          => $role,
                'old_basename'  => basename($file_path),
                'new_basename'  => $new_basename,
                'old_title'     => $current_title,
                'new_title'     => $new_base,
                'title_only'    => false,
                'file_path'     => $file_path,
            ];

            if (count($items) >= $limit) {
                break;
            }
        }

        return $items;
    }

    /**
     * Safely renames existing post image files on disk, updates attachment metadata & thumbnails,
     * and replaces old URLs in post_content / post_excerpt so no image links break.
     *
     * @param int $limit
     * @return array
     */
    public static function rename_existing_post_images(int $limit = 50): array {
        global $wpdb;

        $candidates = self::collect_renameable_post_images($limit);
        $renamed = [];
        $errors  = [];

        $upload_dir = wp_upload_dir();
        $base_dir   = rtrim(str_replace('\\', '/', (string) ($upload_dir['basedir'] ?? '')), '/');

        foreach ($candidates as $item) {
            $attach_id = (int) $item['attachment_id'];
            $old_path  = (string) $item['file_path'];
            $dir       = dirname($old_path);
            $old_base  = basename($old_path);
            $old_url   = wp_get_attachment_url($attach_id);

            // Fast path: file already has the right English name, only sync attachment Title & slug
            if (!empty($item['title_only'])) {
                $clean_title = (string) ($item['new_title'] ?? pathinfo($old_base, PATHINFO_FILENAME));
                wp_update_post([
                    'ID'         => $attach_id,
                    'post_title' => sanitize_text_field($clean_title),
                    'post_name'  => sanitize_title($clean_title),
                ]);

                $renamed[] = [
                    'attachment_id' => $attach_id,
                    'post_id'       => $item['post_id'],
                    'post_title'    => $item['post_title'],
                    'role'          => $item['role'],
                    'old_basename'  => $old_base,
                    'new_basename'  => $old_base,
                    'old_title'     => $item['old_title'] ?? '',
                    'new_title'     => $clean_title,
                    'title_only'    => true,
                ];
                continue;
            }

            if (!file_exists($old_path) || !is_writable($dir)) {
                $errors[] = [
                    'attachment_id' => $attach_id,
                    'old_basename'  => $old_base,
                    'message'       => 'فایل قابل دسترسی یا پوشه قابل نوشتن نیست.',
                ];
                continue;
            }

            $unique_new_base = wp_unique_filename($dir, (string) $item['new_basename']);
            $new_path        = $dir . DIRECTORY_SEPARATOR . $unique_new_base;

            if (!@rename($old_path, $new_path)) {
                $errors[] = [
                    'attachment_id' => $attach_id,
                    'old_basename'  => $old_base,
                    'message'       => 'تغییر نام فایل روی دیسک ناموفق بود.',
                ];
                continue;
            }

            $url_replacements = [];
            if (!empty($old_url)) {
                $new_url = dirname($old_url) . '/' . $unique_new_base;
                $url_replacements[$old_url] = $new_url;
                $encoded_old_url = dirname($old_url) . '/' . rawurlencode($old_base);
                if ($encoded_old_url !== $old_url) {
                    $url_replacements[$encoded_old_url] = $new_url;
                }
            }

            // Update _wp_attached_file
            update_attached_file($attach_id, $new_path);

            // Update metadata & rename generated thumbnail sub-sizes
            $meta = wp_get_attachment_metadata($attach_id);
            if (is_array($meta)) {
                $rel_path = ltrim(str_replace($base_dir, '', str_replace('\\', '/', $new_path)), '/');
                $meta['file'] = $rel_path;

                $new_name_no_ext = pathinfo($unique_new_base, PATHINFO_FILENAME);

                // Handle -scaled original_image if present
                if (!empty($meta['original_image']) && is_string($meta['original_image'])) {
                    $orig_old_base = basename($meta['original_image']);
                    $orig_old_path = $dir . DIRECTORY_SEPARATOR . $orig_old_base;
                    if (file_exists($orig_old_path)) {
                        $orig_ext = strtolower((string) pathinfo($orig_old_base, PATHINFO_EXTENSION));
                        $orig_new_base = wp_unique_filename($dir, "{$new_name_no_ext}-orig.{$orig_ext}");
                        $orig_new_path = $dir . DIRECTORY_SEPARATOR . $orig_new_base;
                        if (@rename($orig_old_path, $orig_new_path)) {
                            $meta['original_image'] = $orig_new_base;
                            if (!empty($old_url)) {
                                $url_replacements[dirname($old_url) . '/' . $orig_old_base] = dirname($old_url) . '/' . $orig_new_base;
                            }
                        }
                    }
                }

                // Rename thumbnail sizes
                if (!empty($meta['sizes']) && is_array($meta['sizes'])) {
                    foreach ($meta['sizes'] as $size_key => $size_data) {
                        if (empty($size_data['file'])) {
                            continue;
                        }
                        $sub_old_base = basename((string) $size_data['file']);
                        $sub_old_path = $dir . DIRECTORY_SEPARATOR . $sub_old_base;
                        if (!file_exists($sub_old_path)) {
                            continue;
                        }
                        $sub_ext = strtolower((string) pathinfo($sub_old_base, PATHINFO_EXTENSION));
                        $w = (int) ($size_data['width'] ?? 0);
                        $h = (int) ($size_data['height'] ?? 0);
                        $dim_suffix = ($w > 0 && $h > 0) ? "-{$w}x{$h}" : "-{$size_key}";
                        $sub_new_base = wp_unique_filename($dir, "{$new_name_no_ext}{$dim_suffix}.{$sub_ext}");
                        $sub_new_path = $dir . DIRECTORY_SEPARATOR . $sub_new_base;

                        if (@rename($sub_old_path, $sub_new_path)) {
                            $meta['sizes'][$size_key]['file'] = $sub_new_base;
                            if (!empty($old_url)) {
                                $url_replacements[dirname($old_url) . '/' . $sub_old_base] = dirname($old_url) . '/' . $sub_new_base;
                            }
                        }
                    }
                }

                wp_update_attachment_metadata($attach_id, $meta);
            }

            // Update attachment title and slug (post_name) to match the new English filename
            $final_title = pathinfo($unique_new_base, PATHINFO_FILENAME);
            wp_update_post([
                'ID'         => $attach_id,
                'post_title' => sanitize_text_field($final_title),
                'post_name'  => sanitize_title($final_title),
            ]);

            // Replace old URLs across post_content and post_excerpt in database
            foreach ($url_replacements as $search_url => $replace_url) {
                if ($search_url === $replace_url || empty($search_url)) {
                    continue;
                }
                $wpdb->query(
                    $wpdb->prepare(
                        "UPDATE {$wpdb->posts}
                         SET post_content = REPLACE(post_content, %s, %s),
                             post_excerpt = REPLACE(post_excerpt, %s, %s)
                         WHERE post_content LIKE %s OR post_excerpt LIKE %s",
                        $search_url,
                        $replace_url,
                        $search_url,
                        $replace_url,
                        '%' . $wpdb->esc_like($search_url) . '%',
                        '%' . $wpdb->esc_like($search_url) . '%'
                    )
                );
            }

            $renamed[] = [
                'attachment_id' => $attach_id,
                'post_id'       => $item['post_id'],
                'post_title'    => $item['post_title'],
                'role'          => $item['role'],
                'old_basename'  => $old_base,
                'new_basename'  => $unique_new_base,
            ];
        }

        return [
            'renamed_count' => count($renamed),
            'error_count'   => count($errors),
            'renamed'       => $renamed,
            'errors'        => $errors,
        ];
    }

    /**
     * Converts newly uploaded PNG or JPEG images to WebP, downscales oversized images (max 1200px),
     * and replaces the bulky original file to drastically reduce file size.
     *
     * @param array $upload
     * @return array
     */
    public function convert_uploaded_image_to_webp(array $upload): array {
        if (!empty($upload['error'])) {
            return $upload;
        }

        $file_path = $upload['file'] ?? '';
        $mime_type = $upload['type'] ?? '';

        // Only process PNG, JPEG, and WebP (for re-compression/resizing if bulky)
        if (!in_array($mime_type, ['image/jpeg', 'image/png', 'image/webp'], true)) {
            return $upload;
        }

        if (empty($file_path) || !file_exists($file_path)) {
            return $upload;
        }

        if (!function_exists('wp_get_image_editor')) {
            require_once ABSPATH . 'wp-admin/includes/image.php';
        }

        $editor = wp_get_image_editor($file_path);
        if (is_wp_error($editor) || !$editor->supports_mime_type('image/webp')) {
            return $upload;
        }

        $path_info = pathinfo($file_path);
        $dir       = $path_info['dirname'];
        $filename  = $path_info['filename'];
        $webp_path = $dir . '/' . $filename . '.webp';

        // Downscale oversized images: max 1200px width/height while maintaining aspect ratio
        $size = $editor->get_size();
        if (!empty($size['width']) && $size['width'] > 1200) {
            $editor->resize(1200, null, false);
        } elseif (!empty($size['height']) && $size['height'] > 1200) {
            $editor->resize(null, 1200, false);
        }

        // Apply optimal 80% visual quality (WebP standard recommended by Google)
        $editor->set_quality(self::QUALITY);

        // If it was already a WebP file, re-save it with optimized dimensions/quality
        if ($mime_type === 'image/webp') {
            $saved = $editor->save($file_path, 'image/webp');
            if (!is_wp_error($saved) && !empty($saved['path'])) {
                $upload['file'] = $saved['path'];
            }
            return $upload;
        }

        // Avoid collision if a WebP with this name already exists
        if (file_exists($webp_path)) {
            $unique_name = wp_unique_filename($dir, $filename . '.webp');
            $webp_path   = $dir . '/' . $unique_name;
        }

        $saved = $editor->save($webp_path, 'image/webp');
        if (is_wp_error($saved) || empty($saved['path'])) {
            return $upload;
        }

        // Safely remove the bulky original PNG or JPEG file
        @unlink($file_path);

        // Update upload array with the new WebP file information
        $upload['file'] = $saved['path'];
        $upload['type'] = 'image/webp';

        // Update URL to point to the WebP file
        $original_url = $upload['url'] ?? '';
        if (!empty($original_url)) {
            $new_basename  = basename($saved['path']);
            $upload['url'] = dirname($original_url) . '/' . $new_basename;
        }

        return $upload;
    }

    /**
     * Automatically populates all attachment metadata: Title, Alt text, Caption, and Description.
     * Uses parent post context (title, focus keyword) if attached, or cleans filename intelligently.
     *
     * @param int $attach_id
     * @return void
     */
    public function auto_fill_attachment_metadata(int $attach_id, int $forced_parent_id = 0): void {
        $attachment = get_post($attach_id);
        if (!$attachment || $attachment->post_type !== 'attachment') {
            return;
        }

        $mime = get_post_mime_type($attach_id);
        if (!str_starts_with((string) $mime, 'image/')) {
            return;
        }

        // 1. Detect parent post ID
        $parent_id = $forced_parent_id > 0 ? $forced_parent_id : (int) $attachment->post_parent;
        if (!$parent_id && !empty($_REQUEST['post_id'])) {
            $parent_id = (int) $_REQUEST['post_id'];
        }

        $parent_title = '';
        $focus_kw     = '';

        if ($parent_id > 0) {
            $parent_post = get_post($parent_id);
            if ($parent_post) {
                $parent_title = trim($parent_post->post_title);
                $focus_kw = trim((string) get_post_meta($parent_id, '_omni_ai_focus_keyword', true));
                if (empty($focus_kw)) {
                    $focus_kw = trim((string) get_post_meta($parent_id, 'rank_math_focus_keyword', true));
                }
                if (empty($focus_kw)) {
                    $focus_kw = trim((string) get_post_meta($parent_id, '_yoast_wpseo_focuskw', true));
                }
            }
        }

        // 2. Clean filename for fallback title
        $raw_title = $attachment->post_title;
        $clean_title = sanitize_text_field(preg_replace('/[-_]+/', ' ', $raw_title));
        $clean_title = preg_replace('/\b\d{3,4}x\d{3,4}\b/', '', $clean_title);
        $clean_title = trim(preg_replace('/\s+/', ' ', $clean_title));

        if (!empty($parent_title)) {
            $img_title = !empty($focus_kw) ? "{$focus_kw} - {$parent_title}" : $parent_title;
            $alt_text  = !empty($focus_kw) ? $focus_kw : $parent_title;
            $caption   = "تصویر مرتبط با " . (!empty($focus_kw) ? $focus_kw : $parent_title);
            $desc      = "تصویر بهینه‌شده در فرمت مدرن WebP با کیفیت استاندارد و سئو برای: " . $parent_title;
        } else {
            $img_title = !empty($clean_title) ? $clean_title : 'تصویر بهینه‌شده زبراکد';
            $alt_text  = $img_title;
            $caption   = "تصویر بهینه‌شده WebP: " . $img_title;
            $desc      = "تصویر فشرده‌شده و بهینه‌سازی‌شده در فرمت WebP جهت افزایش حداکثری سرعت بارگذاری سایت.";
        }

        // 3. Set Alt Text if empty
        $current_alt = trim((string) get_post_meta($attach_id, '_wp_attachment_image_alt', true));
        if (empty($current_alt)) {
            update_post_meta($attach_id, '_wp_attachment_image_alt', sanitize_text_field($alt_text));
        }

        // 4. Set Title (always sync to clean English filename when attached to a post), Caption, Description
        $update_data = ['ID' => $attach_id];
        $needs_update = false;

        $attached_file = get_attached_file($attach_id);
        $file_stem = !empty($attached_file) ? (string) pathinfo($attached_file, PATHINFO_FILENAME) : '';

        if ($parent_id > 0 && $file_stem !== '' && preg_match('/^[a-z0-9\-]+$/', $file_stem)) {
            if (trim((string) $attachment->post_title) !== $file_stem) {
                $update_data['post_title'] = sanitize_text_field($file_stem);
                $needs_update = true;
            }
        } elseif (empty(trim($attachment->post_title)) || is_numeric($attachment->post_title) || preg_replace('/[^a-zA-Z0-9]/', '', $attachment->post_title) === $attachment->post_title) {
            $update_data['post_title'] = sanitize_text_field($file_stem !== '' ? $file_stem : $img_title);
            $needs_update = true;
        }

        if (empty(trim($attachment->post_excerpt))) {
            $update_data['post_excerpt'] = sanitize_text_field($caption);
            $needs_update = true;
        }

        if (empty(trim($attachment->post_content))) {
            $update_data['post_content'] = sanitize_textarea_field($desc);
            $needs_update = true;
        }

        if ($needs_update) {
            // Remove hook temporarily to avoid infinite recursion
            remove_action('add_attachment', [$this, 'auto_fill_attachment_metadata'], 10);
            wp_update_post($update_data);
            add_action('add_attachment', [$this, 'auto_fill_attachment_metadata'], 10, 1);
        }
    }

    /**
     * When a post thumbnail (featured image) is set or updated, ensure its Alt, Title, Caption, and Description are complete.
     *
     * @param int $meta_id
     * @param int $post_id
     * @param string $meta_key
     * @param mixed $meta_value
     * @return void
     */
    public function on_post_thumbnail_change(int $meta_id, int $post_id, string $meta_key, $meta_value): void {
        if ($meta_key !== '_thumbnail_id' || empty($meta_value)) {
            return;
        }

        $attach_id = (int) $meta_value;
        if ($attach_id > 0) {
            $this->auto_fill_attachment_metadata($attach_id, $post_id);
        }
    }

    /**
     * Forces thumbnail sub-sizes to be generated in WebP format.
     *
     * @param array $output_format
     * @return array
     */
    public function force_webp_subsizes(array $output_format): array {
        $output_format['image/jpeg'] = 'image/webp';
        $output_format['image/png']  = 'image/webp';
        return $output_format;
    }

    /**
     * Sets high visual quality for WebP image generation across WordPress.
     *
     * @param int $quality
     * @param string $mime_type
     * @return int
     */
    public function set_webp_quality(int $quality, string $mime_type): int {
        if ($mime_type === 'image/webp') {
            return self::QUALITY;
        }
        return $quality;
    }
}
