<?php
namespace OmniAI\Api;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Handles media sideloading stubs and visual prompt helpers.
 *
 * NOTE: Automatic external image generation & sideloading has been deprecated in favor of the
 * Prompt-First Visual Workflow (generating high-precision prompts for author-guided generation).
 */
class Media_Sideloader {
    /**
     * Deprecated stub: External image generation disabled in favor of Prompt-First workflow.
     *
     * @param int $post_id
     * @param string $title
     * @param string $provider
     * @param string $style
     * @param string $custom_prompt
     * @return array
     */
    public static function attach_featured_image(int $post_id, string $title, string $provider = 'gemini', string $style = 'dark_slate_neon', string $custom_prompt = ''): array {
        $final_prompt = self::build_visual_image_prompt($title, $style, $custom_prompt);
        update_post_meta($post_id, '_omni_ai_featured_image_prompt', $final_prompt);

        return [
            'success' => false,
            'message' => 'Automatic external image generation is deprecated in favor of Prompt-First Visual Workflow.',
            'prompt'  => $final_prompt,
        ];
    }

    /**
     * Deprecated stub: Sideloading via external image APIs disabled.
     *
     * @param int $post_id
     * @param string $title
     * @param string $prompt
     * @param string $provider
     * @param bool $is_featured
     * @return array
     */
    public static function attach_image_by_provider(int $post_id, string $title, string $prompt, string $provider = 'gemini', bool $is_featured = false): array {
        return [
            'success' => false,
            'message' => 'External image API calls are disabled.',
            'prompt'  => $prompt,
        ];
    }

    /**
     * Deprecated stub for local image sideloading.
     *
     * @param string $file_path
     * @param int $post_id
     * @param string $title
     * @param string $prompt
     * @param bool $is_featured
     * @return array
     */
    public static function sideload_local_image_file(string $file_path, int $post_id, string $title, string $prompt, bool $is_featured = false): array {
        return [
            'success' => false,
            'message' => 'Local image sideloading is deprecated.',
        ];
    }

    /**
     * Builds a structured, topic-specific English visual prompt from article title & style preset.
     *
     * @param string $title
     * @param string $style
     * @param string $custom_prompt
     * @return string
     */
    public static function build_visual_image_prompt(string $title, string $style = 'dark_slate_neon', string $custom_prompt = ''): string {
        $framing_suffix = 'wide 16:9 landscape composition, clean editorial web banner illustration, crisp lighting, no text, no typography, no watermark, no logos';

        if (!empty($custom_prompt) && strlen(trim($custom_prompt)) > 5) {
            $cleaned = preg_replace('/\s*--(ar|q|v|style)\s+\S+/i', '', trim($custom_prompt));
            return rtrim((string) $cleaned, ",. ") . ', ' . $framing_suffix;
        }

        $scene = self::infer_visual_metaphor($title);

        $style_map = [
            'dark_slate_neon' => 'modern dark editorial tech illustration, deep charcoal-slate background with topic-matched luminous accents, clean geometric depth',
            'isometric_3d'    => 'clean 3D isometric editorial scene, tactile matte clay and frosted glass materials, soft ambient studio lighting',
            'minimal_flat'    => 'modern minimal flat editorial vector illustration in Stripe and Linear blog style, crisp geometric shapes, balanced negative space',
            'blueprint'       => 'clean technical architecture schematic illustration on deep navy blueprint canvas, crisp vector connection lines',
            'glassmorphism'   => 'modern glassmorphism editorial concept, layered translucent frosted acrylic panels, subtle gradients, soft depth of field',
        ];

        $style_desc = $style_map[$style] ?? $style_map['dark_slate_neon'];

        return "{$scene}, {$style_desc}, {$framing_suffix}, avoid generic circuit boards or random microchips";
    }

    /**
     * Maps technical blog topics to concrete, distinct visual scenes and accent palettes
     * so generated featured images reflect the actual article subject.
     *
     * @param string $title
     * @return string
     */
    private static function infer_visual_metaphor(string $title): string {
        $normalized = mb_strtolower($title, 'UTF-8');

        // Vector DB / RAG / Embeddings / AI search
        if (preg_match('/vector|pgvector|pinecone|rag|embedding|semantic|برداری|معنایی|هوش مصنوعی/u', $normalized)) {
            return 'A 3D geometric coordinate space filled with luminous violet, indigo, and coral data-point clusters connected by thin constellation lines, with a focused search beam highlighting the nearest matching cluster linked to floating translucent document cards';
        }

        // Reverse Proxy / Load Balancer / Nginx / SSL / Caching / Network
        if (preg_match('/nginx|reverse proxy|load balanc|proxy|ssl|cdn|لودبالانسر|پروکسی|توزیع بار/u', $normalized)) {
            return 'An architectural traffic-flow scene showing a bright incoming request stream passing through a central emerald-green protective glass shield and gateway prism, smoothly splitting into three balanced parallel streams feeding clean modular server nodes with a glowing fast-lane cache ring';
        }

        // State Management / React / Zustand / Redux / Frontend comparison
        if (preg_match('/zustand|redux|state|استیت|react|vue|next\.?js|frontend|فرانت/u', $normalized)) {
            return 'A clean split-composition editorial illustration contrasting two software state architectures: on one side a sleek, lightweight golden-amber single-hub orb feeding UI component cards directly, and on the other side a structured cobalt-blue circular pipeline of modular gears and unidirectional flow arrows';
        }

        // Security / Auth / JWT / OAuth / Encryption / XSS / CSRF
        if (preg_match('/jwt|oauth|auth|security|encrypt|hash|xss|csrf|امنیت|احراز هویت|رمزنگاری/u', $normalized)) {
            return 'A sculpted translucent glass vault shield protecting concentric geometric rings and interlocking cryptographic key segments, glowing with warm amber and teal security highlights while deflecting fragmented red noise particles outside';
        }

        // Database / SQL / Postgres / Redis / Schema / Optimization
        if (preg_match('/sql|postgres|mysql|mongo|redis|database|دیتابیس|پایگاه داده|کش/u', $normalized)) {
            return 'Layered cylindrical glass data vaults arranged in clean perspective with organized luminous index shelves, fast horizontal query beams retrieving structured records smoothly, accented in sapphire blue and mint green';
        }

        // Docker / Kubernetes / DevOps / CI-CD / Cloud
        if (preg_match('/docker|kubernetes|k8s|devops|ci\/?cd|deploy|container|داکر|کوبرنتیز|دیپلوی/u', $normalized)) {
            return 'Precision modular shipping-style glass containers neatly orchestrated on floating architectural decks connected by automated sky-blue deployment pipelines and balanced cluster rings';
        }

        // API / JSON / TypeScript / GraphQL / Parsing / Validation
        if (preg_match('/json|typescript|graphql|rest|api|schema|yaml|toml|regex|curl|اسکیما|تبدیل/u', $normalized)) {
            return 'A sleek geometric transformation prism turning scattered raw data blocks on one side into neatly aligned, color-coded typed structural modules and clean nested cards on the other side, accented in indigo and warm orange';
        }

        // Comparison articles (fallback when two concepts are compared)
        if (preg_match('/\bvs\b|مقایسه|تفاوت|بهتر است/u', $normalized)) {
            return 'A balanced dual-column visual comparison scene featuring two distinct geometric architectural structures facing each other across a subtle luminous divider, each with its own contrasting accent color palette (cobalt blue vs warm amber)';
        }

        // Extract English keywords as a structured hint if no specific domain matched
        preg_match_all('/[a-zA-Z0-9#\+\.\-]+/', $title, $matches);
        $keywords = !empty($matches[0]) ? implode(' ', array_slice($matches[0], 0, 4)) : '';

        if (!empty($keywords)) {
            return "A clear visual metaphor representing the software engineering workflow of {$keywords}, built with modular geometric cards, directional flow pathways, and a distinct focal centerpiece";
        }

        return 'A clean editorial software engineering workspace featuring modular architectural blocks, structured data pathways, and a distinct glowing focal centerpiece';
    }

    /**
     * Generates a clean English slug & filename for the image.
     *
     * @param string $title
     * @param int $post_id
     * @return string
     */
    public static function build_english_slug(string $title, int $post_id): string {
        preg_match_all('/[a-zA-Z0-9]+/', $title, $matches);
        $english_words = !empty($matches[0]) ? array_map('strtolower', $matches[0]) : [];

        if (!empty($english_words)) {
            $slug_base = implode('-', array_slice($english_words, 0, 3));
        } else {
            $slug_base = 'article-banner';
        }

        $clean = sanitize_title("{$slug_base}-featured-{$post_id}");
        return $clean ?: "post-featured-{$post_id}";
    }

    /**
     * Resolve and ensure a 100% clean English slug for WordPress posts.
     *
     * @param string $raw_slug
     * @param string $title
     * @param array $image_prompts
     * @return string
     */
    public static function resolve_english_slug(string $raw_slug, string $title, array $image_prompts = []): string {
        // 1. If explicit slug provided in JSON, clean and verify English characters
        if (!empty($raw_slug)) {
            $slug = strtolower(trim($raw_slug));
            $slug = preg_replace('/[^a-z0-9\- ]/i', '', $slug);
            $slug = preg_replace('/[\s\-]+/', '-', $slug);
            $slug = trim($slug, '-');
            if (strlen($slug) >= 3) {
                return $slug;
            }
        }

        // 2. Try to extract English words from title (e.g. "راهنمای React و Next.js" -> "react-nextjs")
        if (preg_match_all('/[a-zA-Z0-9]{2,}/', $title, $m) && !empty($m[0])) {
            $slug = strtolower(implode('-', array_slice($m[0], 0, 5)));
            if (strlen($slug) >= 3) {
                return $slug;
            }
        }

        // 3. Extract meaningful English keywords from the first image prompt
        if (!empty($image_prompts) && is_array($image_prompts)) {
            $first_prompt = (string) ($image_prompts[0] ?? '');
            $clean_prompt = preg_replace('/\b(cinematic|illustration|render|isometric|highly|detailed|hyper|8k|4k|unreal|engine|realistic|photography|wallpaper|background|style)\b/i', '', $first_prompt);
            if (preg_match_all('/[a-zA-Z]{3,}/', $clean_prompt, $m) && !empty($m[0])) {
                $slug = strtolower(implode('-', array_slice($m[0], 0, 4)));
                if (strlen($slug) >= 3) {
                    return $slug;
                }
            }
        }

        return 'article-' . current_time('timestamp');
    }
}
