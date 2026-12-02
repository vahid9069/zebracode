<?php
/**
 * Fired when the plugin is uninstalled.
 *
 * Cleans up all database tables and options created by Omni AI Suite.
 *
 * @package OmniAI
 */

if (!defined('WP_UNINSTALL_PLUGIN')) {
    exit;
}

global $wpdb;

// 1. Drop custom tables
$tables = [
    $wpdb->prefix . 'ai_generation_logs',
    $wpdb->prefix . 'omni_ai_redirects',
    $wpdb->prefix . 'omni_ai_404_logs',
];
foreach ($tables as $table_name) {
    $wpdb->query("DROP TABLE IF EXISTS {$table_name}");
}

// 2. Delete all plugin options
$options = [
    'omni_ai_settings',
    'omni_ai_modules',
    'omni_ai_custom_prompts',
    'omni_ai_backup_logs',
    'omni_ai_backup_stats',
    'omni_ai_db_version',
    'omni_ai_cicd_settings',
    'omni_ai_ad_campaigns',
    'omni_ai_ad_settings',
    'omni_ai_audio_settings',
    'omni_ai_content_calendar',
    'omni_ai_blog_site_settings',
    'omni_ai_category_feeds',
    'omni_ai_gsc_credentials',
    'omni_ai_gsc_custom_sites',
    'omni_ai_last_reminder_date',
    'omni_ai_ranking_settings',
    'omni_ai_security_settings',
    'omni_ai_social_settings',
    'omni_ai_synced_tools',
    'omni_ai_tool_sitemaps',
];
foreach ($options as $option_name) {
    delete_option($option_name);
}
