<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'open_meteo' => [
        'weather_url' => env('OPEN_METEO_WEATHER_URL', 'https://api.open-meteo.com/v1/forecast'),
        'flood_url' => env('OPEN_METEO_FLOOD_URL', 'https://flood-api.open-meteo.com/v1/flood'),
        'weather_cache_minutes' => (int) env('OPEN_METEO_WEATHER_CACHE_MINUTES', 2),
        'flood_cache_minutes' => (int) env('OPEN_METEO_FLOOD_CACHE_MINUTES', 15),
        'timeout_seconds' => (int) env('OPEN_METEO_TIMEOUT_SECONDS', 6),
    ],

    'pagasa_ffws' => [
        'base_url' => env('PAGASA_FFWS_BASE_URL', 'https://pasig-marikina-tullahanffws.pagasa.dost.gov.ph'),
        'cache_minutes' => (int) env('PAGASA_FFWS_CACHE_MINUTES', 2),
        'timeout_seconds' => (int) env('PAGASA_FFWS_TIMEOUT_SECONDS', 6),
        'ca_bundle' => env('PAGASA_FFWS_CA_BUNDLE', config_path('certs/pagasa-ca-bundle.pem')),
    ],

];
