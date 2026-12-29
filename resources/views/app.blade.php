<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, interactive-widget=resizes-content">
        <meta name="color-scheme" content="dark">

        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">
        <link rel="shortcut icon" href="/favicon.ico">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">
        <meta property="og:type" content="website">
        <meta property="og:site_name" content="hello.*">
        <meta property="og:title" content="hello.* · um jogo sobre a vida de dev">
        <meta property="og:description" content="Um PC e um dev atravessam seis épocas da programação. Assembly, C, PHP, SQL, JavaScript e Agentes de IA.">
        <meta property="og:image" content="{{ url('/') }}/hello-banner.png">
        <meta name="twitter:card" content="summary_large_image">

        <title inertia>{{ config('app.name') }}</title>

        @viteReactRefresh
        @vite(['resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body>
        @inertia
    </body>
</html>
