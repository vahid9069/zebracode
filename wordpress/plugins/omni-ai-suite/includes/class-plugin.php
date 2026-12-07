<?php
namespace OmniAI;

use OmniAI\Admin\Admin;
use OmniAI\Api\Rest_Controller;
use OmniAI\Modules\Module_Manager;

if (!defined('ABSPATH')) {
    exit;
}

/**
 * Main plugin orchestrator class (Singleton).
 */
class Plugin {
    private static ?Plugin $instance = null;
    private Admin $admin;
    private Rest_Controller $rest_controller;

    public static function instance(): Plugin {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    private function __construct() {
        $this->admin = new Admin();
        $this->rest_controller = new Rest_Controller();
    }

    public function boot(): void {
        // Load textdomain
        add_action('init', [$this, 'load_textdomain']);

        // Register REST API endpoints
        add_action('rest_api_init', [$this->rest_controller, 'register_routes']);

        // Register Headless Preview hooks (preview_post_link filter)
        (new \OmniAI\Api\Headless_Controller())->register_preview_hooks();

        // Schedule & hook daily missing-article reminder
        add_action('omni_ai_daily_article_reminder_hook', ['OmniAI\\Modules\\Social_Broadcast', 'maybe_send_daily_reminder']);
        if (!wp_next_scheduled('omni_ai_daily_article_reminder_hook')) {
            wp_schedule_event(time(), 'hourly', 'omni_ai_daily_article_reminder_hook');
        }

        // Initialize Admin UI
        if (is_admin()) {
            $this->admin->init();
            // Run schema creation/migration only when DB version is outdated
            add_action('admin_init', function () {
                if (get_option('omni_ai_db_version') !== OMNI_AI_VERSION) {
                    Activator::create_custom_tables();
                }
            });
        }

        // Initialize active modules (inactive modules never load hooks or assets)
        Module_Manager::init();

        // Initialize Frontend Assets (e.g. standalone Mermaid.js)
        Assets::init();
    }

    public function load_textdomain(): void {
        load_plugin_textdomain('omni-ai-suite', false, dirname(plugin_basename(OMNI_AI_FILE)) . '/languages');
    }
}
