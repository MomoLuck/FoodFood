import { mountShell } from '../common/anon.js';
import { initCommunityFeed } from '../common/community-feed.js';
import { applyI18n } from '../common/i18n.js';
import { pageReady } from '../common/loader.js';

mountShell('community');
initCommunityFeed();
applyI18n();
pageReady();
