import * as migration_20260707_181717_initial from './20260707_181717_initial';
import * as migration_20260707_184348_add_journal from './20260707_184348_add_journal';
import * as migration_20260708_141432_add_sections_visibility from './20260708_141432_add_sections_visibility';
import * as migration_20260708_172129_add_categories from './20260708_172129_add_categories';
import * as migration_20260708_173629_add_social_link_icon from './20260708_173629_add_social_link_icon';
import * as migration_20260716_103500_add_project_cover_image_dark from './20260716_103500_add_project_cover_image_dark';
import * as migration_20260716_110000_order_ascending_semantics from './20260716_110000_order_ascending_semantics';
import * as migration_20260716_120000_add_invert_logo_in_dark_mode from './20260716_120000_add_invert_logo_in_dark_mode';
import * as migration_20260716_130000_hero_description_rich_text from './20260716_130000_hero_description_rich_text';
import * as migration_20260716_140000_add_about_contact_eyebrow from './20260716_140000_add_about_contact_eyebrow';
import * as migration_20260716_150000_add_sections_content from './20260716_150000_add_sections_content';
import * as migration_20260716_160000_about_point_groups from './20260716_160000_about_point_groups';
import * as migration_20260717_115341_about_point_groups_content from './20260717_115341_about_point_groups_content';
import * as migration_20260717_195308_description_fields_rich_text from './20260717_195308_description_fields_rich_text';
import * as migration_20260718_161700_add_cursor_effect from './20260718_161700_add_cursor_effect';
import * as migration_20260722_150000_add_project_visibility from './20260722_150000_add_project_visibility';
import * as migration_20260723_120000_skills_remove_level_add_url from './20260723_120000_skills_remove_level_add_url';
import * as migration_20260727_180000_remove_media_sizes from './20260727_180000_remove_media_sizes';
import * as migration_20260829_120000_add_hero_resume_cta from './20260829_120000_add_hero_resume_cta';
import * as migration_20260922_120000_add_project_mockup from './20260922_120000_add_project_mockup';
import * as migration_20260922_160000_add_project_mockup_custom_frame from './20260922_160000_add_project_mockup_custom_frame';
import * as migration_20260923_120000_add_videos_collection from './20260923_120000_add_videos_collection';
import * as migration_20260930_120000_payload_3_90_schema from './20260930_120000_payload_3_90_schema';
import * as migration_20261009_120000_add_hero_availability from './20261009_120000_add_hero_availability';
import * as migration_20261014_120000_add_background_style from './20261014_120000_add_background_style';
import * as migration_20261014_180000_add_media_placeholder from './20261014_180000_add_media_placeholder';
import * as migration_20261019_120000_payload_3_91_schema from './20261019_120000_payload_3_91_schema';
import * as migration_20261027_173016_orderable_collections from './20261027_173016_orderable_collections';
import * as migration_20261027_175816_drafts_collections from './20261027_175816_drafts_collections';
import * as migration_20261027_184534_drafts_globals from './20261027_184534_drafts_globals';
import * as migration_20261028_010605_trash from './20261028_010605_trash';
import * as migration_20261028_015440_mcp_api_keys from './20261028_015440_mcp_api_keys';
import * as migration_20261028_141000_media_folders from './20261028_141000_media_folders';
import * as migration_20261028_150000_redirects from './20261028_150000_redirects';
import * as migration_20261028_163000_content_export from './20261028_163000_content_export';
import * as migration_20261218_092035_payload_3_96_schema from './20261218_092035_payload_3_96_schema';
import * as migration_20261218_100756_add_media_variants_and_video_poster from './20261218_100756_add_media_variants_and_video_poster';
import * as migration_20261220_171550_add_message_sender_key from './20261220_171550_add_message_sender_key';
import * as migration_20261223_002526_add_experience_products from './20261223_002526_add_experience_products';
import * as migration_20261223_062819_add_skill_featured from './20261223_062819_add_skill_featured';
import * as migration_20261223_070934_add_skills_layout from './20261223_070934_add_skills_layout';
import * as migration_20261228_004741_add_contact_location from './20261228_004741_add_contact_location';
import * as migration_20261230_112406_add_page_accent_color from './20261230_112406_add_page_accent_color';
import * as migration_20261230_125359_extend_palette from './20261230_125359_extend_palette';
import * as migration_20261230_140332_remove_unused_fields from './20261230_140332_remove_unused_fields';
import * as migration_20261230_144135_add_home_order from './20261230_144135_add_home_order';
import * as migration_20261230_225312_add_cursor_none from './20261230_225312_add_cursor_none';
import * as migration_20261230_232713_add_projects_layout from './20261230_232713_add_projects_layout';
import * as migration_20261231_172400_add_project_links from './20261231_172400_add_project_links';
import * as migration_20261231_193534_add_projects_page_copy from './20261231_193534_add_projects_page_copy';
import * as migration_20270101_122352_localize_media_alt from './20270101_122352_localize_media_alt';

export const migrations = [
  {
    up: migration_20260707_181717_initial.up,
    down: migration_20260707_181717_initial.down,
    name: '20260707_181717_initial',
  },
  {
    up: migration_20260707_184348_add_journal.up,
    down: migration_20260707_184348_add_journal.down,
    name: '20260707_184348_add_journal',
  },
  {
    up: migration_20260708_141432_add_sections_visibility.up,
    down: migration_20260708_141432_add_sections_visibility.down,
    name: '20260708_141432_add_sections_visibility'
  },
  {
    up: migration_20260708_172129_add_categories.up,
    down: migration_20260708_172129_add_categories.down,
    name: '20260708_172129_add_categories'
  },
  {
    up: migration_20260708_173629_add_social_link_icon.up,
    down: migration_20260708_173629_add_social_link_icon.down,
    name: '20260708_173629_add_social_link_icon'
  },
  {
    up: migration_20260716_103500_add_project_cover_image_dark.up,
    down: migration_20260716_103500_add_project_cover_image_dark.down,
    name: '20260716_103500_add_project_cover_image_dark'
  },
  {
    up: migration_20260716_110000_order_ascending_semantics.up,
    down: migration_20260716_110000_order_ascending_semantics.down,
    name: '20260716_110000_order_ascending_semantics'
  },
  {
    up: migration_20260716_120000_add_invert_logo_in_dark_mode.up,
    down: migration_20260716_120000_add_invert_logo_in_dark_mode.down,
    name: '20260716_120000_add_invert_logo_in_dark_mode'
  },
  {
    up: migration_20260716_130000_hero_description_rich_text.up,
    down: migration_20260716_130000_hero_description_rich_text.down,
    name: '20260716_130000_hero_description_rich_text'
  },
  {
    up: migration_20260716_140000_add_about_contact_eyebrow.up,
    down: migration_20260716_140000_add_about_contact_eyebrow.down,
    name: '20260716_140000_add_about_contact_eyebrow'
  },
  {
    up: migration_20260716_150000_add_sections_content.up,
    down: migration_20260716_150000_add_sections_content.down,
    name: '20260716_150000_add_sections_content'
  },
  {
    up: migration_20260716_160000_about_point_groups.up,
    down: migration_20260716_160000_about_point_groups.down,
    name: '20260716_160000_about_point_groups'
  },
  {
    up: migration_20260717_115341_about_point_groups_content.up,
    down: migration_20260717_115341_about_point_groups_content.down,
    name: '20260717_115341_about_point_groups_content'
  },
  {
    up: migration_20260717_195308_description_fields_rich_text.up,
    down: migration_20260717_195308_description_fields_rich_text.down,
    name: '20260717_195308_description_fields_rich_text'
  },
  {
    up: migration_20260718_161700_add_cursor_effect.up,
    down: migration_20260718_161700_add_cursor_effect.down,
    name: '20260718_161700_add_cursor_effect'
  },
  {
    up: migration_20260722_150000_add_project_visibility.up,
    down: migration_20260722_150000_add_project_visibility.down,
    name: '20260722_150000_add_project_visibility'
  },
  {
    up: migration_20260723_120000_skills_remove_level_add_url.up,
    down: migration_20260723_120000_skills_remove_level_add_url.down,
    name: '20260723_120000_skills_remove_level_add_url'
  },
  {
    up: migration_20260727_180000_remove_media_sizes.up,
    down: migration_20260727_180000_remove_media_sizes.down,
    name: '20260727_180000_remove_media_sizes'
  },
  {
    up: migration_20260829_120000_add_hero_resume_cta.up,
    down: migration_20260829_120000_add_hero_resume_cta.down,
    name: '20260829_120000_add_hero_resume_cta'
  },
  {
    up: migration_20260922_120000_add_project_mockup.up,
    down: migration_20260922_120000_add_project_mockup.down,
    name: '20260922_120000_add_project_mockup'
  },
  {
    up: migration_20260922_160000_add_project_mockup_custom_frame.up,
    down: migration_20260922_160000_add_project_mockup_custom_frame.down,
    name: '20260922_160000_add_project_mockup_custom_frame'
  },
  {
    up: migration_20260923_120000_add_videos_collection.up,
    down: migration_20260923_120000_add_videos_collection.down,
    name: '20260923_120000_add_videos_collection'
  },
  {
    up: migration_20260930_120000_payload_3_90_schema.up,
    down: migration_20260930_120000_payload_3_90_schema.down,
    name: '20260930_120000_payload_3_90_schema'
  },
  {
    up: migration_20261009_120000_add_hero_availability.up,
    down: migration_20261009_120000_add_hero_availability.down,
    name: '20261009_120000_add_hero_availability'
  },
  {
    up: migration_20261014_120000_add_background_style.up,
    down: migration_20261014_120000_add_background_style.down,
    name: '20261014_120000_add_background_style'
  },
  {
    up: migration_20261014_180000_add_media_placeholder.up,
    down: migration_20261014_180000_add_media_placeholder.down,
    name: '20261014_180000_add_media_placeholder'
  },
  {
    up: migration_20261019_120000_payload_3_91_schema.up,
    down: migration_20261019_120000_payload_3_91_schema.down,
    name: '20261019_120000_payload_3_91_schema'
  },
  {
    up: migration_20261027_173016_orderable_collections.up,
    down: migration_20261027_173016_orderable_collections.down,
    name: '20261027_173016_orderable_collections'
  },
  {
    up: migration_20261027_175816_drafts_collections.up,
    down: migration_20261027_175816_drafts_collections.down,
    name: '20261027_175816_drafts_collections'
  },
  {
    up: migration_20261027_184534_drafts_globals.up,
    down: migration_20261027_184534_drafts_globals.down,
    name: '20261027_184534_drafts_globals'
  },
  {
    up: migration_20261028_010605_trash.up,
    down: migration_20261028_010605_trash.down,
    name: '20261028_010605_trash'
  },
  {
    up: migration_20261028_015440_mcp_api_keys.up,
    down: migration_20261028_015440_mcp_api_keys.down,
    name: '20261028_015440_mcp_api_keys'
  },
  {
    up: migration_20261028_141000_media_folders.up,
    down: migration_20261028_141000_media_folders.down,
    name: '20261028_141000_media_folders'
  },
  {
    up: migration_20261028_150000_redirects.up,
    down: migration_20261028_150000_redirects.down,
    name: '20261028_150000_redirects'
  },
  {
    up: migration_20261028_163000_content_export.up,
    down: migration_20261028_163000_content_export.down,
    name: '20261028_163000_content_export'
  },
  {
    up: migration_20261218_092035_payload_3_96_schema.up,
    down: migration_20261218_092035_payload_3_96_schema.down,
    name: '20261218_092035_payload_3_96_schema'
  },
  {
    up: migration_20261218_100756_add_media_variants_and_video_poster.up,
    down: migration_20261218_100756_add_media_variants_and_video_poster.down,
    name: '20261218_100756_add_media_variants_and_video_poster'
  },
  {
    up: migration_20261220_171550_add_message_sender_key.up,
    down: migration_20261220_171550_add_message_sender_key.down,
    name: '20261220_171550_add_message_sender_key'
  },
  {
    up: migration_20261223_002526_add_experience_products.up,
    down: migration_20261223_002526_add_experience_products.down,
    name: '20261223_002526_add_experience_products'
  },
  {
    up: migration_20261223_062819_add_skill_featured.up,
    down: migration_20261223_062819_add_skill_featured.down,
    name: '20261223_062819_add_skill_featured'
  },
  {
    up: migration_20261223_070934_add_skills_layout.up,
    down: migration_20261223_070934_add_skills_layout.down,
    name: '20261223_070934_add_skills_layout'
  },
  {
    up: migration_20261228_004741_add_contact_location.up,
    down: migration_20261228_004741_add_contact_location.down,
    name: '20261228_004741_add_contact_location'
  },
  {
    up: migration_20261230_112406_add_page_accent_color.up,
    down: migration_20261230_112406_add_page_accent_color.down,
    name: '20261230_112406_add_page_accent_color'
  },
  {
    up: migration_20261230_125359_extend_palette.up,
    down: migration_20261230_125359_extend_palette.down,
    name: '20261230_125359_extend_palette'
  },
  {
    up: migration_20261230_140332_remove_unused_fields.up,
    down: migration_20261230_140332_remove_unused_fields.down,
    name: '20261230_140332_remove_unused_fields'
  },
  {
    up: migration_20261230_144135_add_home_order.up,
    down: migration_20261230_144135_add_home_order.down,
    name: '20261230_144135_add_home_order'
  },
  {
    up: migration_20261230_225312_add_cursor_none.up,
    down: migration_20261230_225312_add_cursor_none.down,
    name: '20261230_225312_add_cursor_none'
  },
  {
    up: migration_20261230_232713_add_projects_layout.up,
    down: migration_20261230_232713_add_projects_layout.down,
    name: '20261230_232713_add_projects_layout'
  },
  {
    up: migration_20261231_172400_add_project_links.up,
    down: migration_20261231_172400_add_project_links.down,
    name: '20261231_172400_add_project_links'
  },
  {
    up: migration_20261231_193534_add_projects_page_copy.up,
    down: migration_20261231_193534_add_projects_page_copy.down,
    name: '20261231_193534_add_projects_page_copy'
  },
  {
    up: migration_20270101_122352_localize_media_alt.up,
    down: migration_20270101_122352_localize_media_alt.down,
    name: '20270101_122352_localize_media_alt'
  }
];
