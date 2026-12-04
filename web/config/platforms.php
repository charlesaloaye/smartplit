<?php

use App\Platforms\Adapters\FacebookAdapter;
use App\Platforms\Adapters\InstagramAdapter;
use App\Platforms\Adapters\TikTokAdapter;
use App\Platforms\Adapters\YouTubeAdapter;

return [
    /*
    | Forwarding a live stream to the platforms is not built yet. While this
    | is false, going live is shown as "Coming soon" and cannot be started.
    */
    'live_restreaming' => (bool) env('LIVE_RESTREAMING_ENABLED', false),

    /*
    |--------------------------------------------------------------------------
    | Supported Platforms & Capabilities
    |--------------------------------------------------------------------------
    |
    | All 11 platforms are first-class. Capabilities are checked via flags,
    | never hard-coded platform names in application logic.
    |
    | "adapter" names the class that really talks to the platform's API.
    | Platforms without one are shown to users as "Coming soon".
    |
    */

    'platforms' => [
        'tiktok' => [
            'id' => 'tiktok',
            'adapter' => TikTokAdapter::class,
            'name' => 'TikTok',
            'letter' => 'T',
            'color' => '#111827',
            'content_noun' => 'videos',
            'post_as' => 'TikTok',
            'url_patterns' => [
                '#https?://(?:www\.|vm\.|vt\.|m\.)?tiktok\.com/(?:@[\w.-]+/video/\d+|v/\d+|[\w.-]+)#i',
                '#https?://(?:www\.)?vm\.tiktok\.com/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                // The platform's own download adds a watermark, so we show the clean copy as its own option
                'download_watermark_free' => true,
                'post_direct' => true,
                'post_draft' => true,
                'schedule' => true,
                'live' => true,
                'live_chat_read' => true,
                'live_chat_write' => false,
                'oauth_scopes' => [
                    'user.info.basic',
                    'video.upload',
                    'video.publish',
                ],
            ],
        ],

        'instagram' => [
            'id' => 'instagram',
            'adapter' => InstagramAdapter::class,
            'name' => 'Instagram',
            'letter' => 'I',
            'color' => '#C13584',
            'content_noun' => 'Reels',
            'post_as' => 'Reels',
            'url_patterns' => [
                '#https?://(?:www\.)?(?:instagram\.com|instagr\.am)/(?:reel|p|tv)/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => false,
                'schedule' => true,
                'live' => true,
                'live_chat_read' => true,
                'live_chat_write' => true,
                'oauth_scopes' => [
                    'instagram_basic',
                    'instagram_content_publish',
                    'instagram_manage_comments',
                ],
            ],
        ],

        'youtube' => [
            'id' => 'youtube',
            'adapter' => YouTubeAdapter::class,
            'name' => 'YouTube',
            'letter' => 'Y',
            'color' => '#CC0000',
            'content_noun' => 'videos and Shorts',
            'post_as' => 'Shorts',
            'url_patterns' => [
                '#https?://(?:www\.|m\.)?youtube\.com/(?:watch\?v=|shorts/|live/|v/)?[\w-]+#i',
                '#https?://youtu\.be/[\w-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => true,
                'schedule' => true,
                'live' => true,
                'live_chat_read' => true,
                'live_chat_write' => true,
                'oauth_scopes' => [
                    'https://www.googleapis.com/auth/youtube.upload',
                    'https://www.googleapis.com/auth/youtube.readonly',
                ],
            ],
        ],

        'facebook' => [
            'id' => 'facebook',
            'adapter' => FacebookAdapter::class,
            'name' => 'Facebook',
            'letter' => 'F',
            'color' => '#1877F2',
            'content_noun' => 'videos and Reels',
            'post_as' => 'Facebook',
            'url_patterns' => [
                '#https?://(?:www\.|web\.|m\.)?facebook\.com/(?:[\w.-]+/videos/\d+|reel/\d+|watch/?\?v=\d+|share/v/[\w.-]+)#i',
                '#https?://fb\.watch/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => true,
                'schedule' => true,
                'live' => true,
                'live_chat_read' => true,
                'live_chat_write' => true,
                'oauth_scopes' => [
                    'pages_show_list',
                    'pages_read_engagement',
                    'pages_manage_posts',
                ],
            ],
        ],

        'x' => [
            'id' => 'x',
            'name' => 'X',
            'letter' => 'X',
            'color' => '#111827',
            'content_noun' => 'videos',
            'post_as' => 'X',
            'url_patterns' => [
                '#https?://(?:www\.|mobile\.)?(?:twitter\.com|x\.com)/[\w.-]+/status/\d+#i',
                '#https?://t\.co/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => false,
                'schedule' => true,
                'live' => false,
                'live_chat_read' => false,
                'live_chat_write' => false,
                'oauth_scopes' => [
                    'tweet.read',
                    'tweet.write',
                    'users.read',
                    'offline.access',
                ],
            ],
        ],

        'snapchat' => [
            'id' => 'snapchat',
            'name' => 'Snapchat',
            'letter' => 'S',
            'color' => '#E8B400',
            'content_noun' => 'Spotlight videos',
            'post_as' => 'Spotlight',
            'url_patterns' => [
                '#https?://(?:www\.)?snapchat\.com/(?:spotlight|t|add)/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => false, // share-to-app / draft mode
                'post_draft' => true,
                'schedule' => false,
                'live' => false,
                'live_chat_read' => false,
                'live_chat_write' => false,
                'oauth_scopes' => [
                    'https://auth.snapchat.com/oauth2/api/user.display_name',
                ],
            ],
        ],

        'pinterest' => [
            'id' => 'pinterest',
            'name' => 'Pinterest',
            'letter' => 'P',
            'color' => '#E60023',
            'content_noun' => 'video Pins',
            'post_as' => 'Pinterest',
            'url_patterns' => [
                '#https?://(?:www\.)?(?:pinterest\.[a-z.]+|pin\.it)/pin/\d+#i',
                '#https?://pin\.it/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => false,
                'schedule' => true,
                'live' => false,
                'live_chat_read' => false,
                'live_chat_write' => false,
                'oauth_scopes' => [
                    'pins:read',
                    'pins:write',
                    'boards:read',
                ],
            ],
        ],

        'linkedin' => [
            'id' => 'linkedin',
            'name' => 'LinkedIn',
            'letter' => 'L',
            'color' => '#0A66C2',
            'content_noun' => 'videos',
            'post_as' => 'LinkedIn',
            'url_patterns' => [
                '#https?://(?:www\.)?linkedin\.com/(?:posts|feed/update|video)/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => false,
                'schedule' => true,
                'live' => true, // Approved members only
                'live_chat_read' => true,
                'live_chat_write' => true,
                'oauth_scopes' => [
                    'openid',
                    'profile',
                    'email',
                    'w_member_social',
                ],
            ],
        ],

        'threads' => [
            'id' => 'threads',
            'name' => 'Threads',
            'letter' => '@',
            'color' => '#111827',
            'content_noun' => 'videos',
            'post_as' => 'Threads',
            'url_patterns' => [
                '#https?://(?:www\.)?threads\.(?:net|com)/@[\w.-]+/post/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => false,
                'schedule' => true,
                'live' => false,
                'live_chat_read' => false,
                'live_chat_write' => false,
                'oauth_scopes' => [
                    'threads_basic',
                    'threads_content_publish',
                ],
            ],
        ],

        'reddit' => [
            'id' => 'reddit',
            'name' => 'Reddit',
            'letter' => 'R',
            'color' => '#FF4500',
            'content_noun' => 'videos',
            'post_as' => 'Reddit',
            'url_patterns' => [
                '#https?://(?:www\.|old\.)?reddit\.com/r/[\w.-]+/comments/[\w.-]+#i',
                '#https?://redd\.it/[\w.-]+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => false,
                'schedule' => true,
                'live' => false,
                'live_chat_read' => false,
                'live_chat_write' => false,
                'oauth_scopes' => [
                    'identity',
                    'submit',
                    'read',
                ],
            ],
        ],

        'vimeo' => [
            'id' => 'vimeo',
            'name' => 'Vimeo',
            'letter' => 'V',
            'color' => '#1AB7EA',
            'content_noun' => 'videos',
            'post_as' => 'Vimeo',
            'url_patterns' => [
                '#https?://(?:www\.|player\.)?vimeo\.com/(?:video/)?\d+#i',
            ],
            'capabilities' => [
                'download' => true,
                'post_direct' => true,
                'post_draft' => false,
                'schedule' => true,
                'live' => false,
                'live_chat_read' => false,
                'live_chat_write' => false,
                'oauth_scopes' => [
                    'public',
                    'private',
                    'upload',
                ],
            ],
        ],
    ],
];
