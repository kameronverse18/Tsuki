import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models.dart';
import '../provider.dart';

/// TSUKI adapter for the JustAnime episode API.
///
/// This port deliberately consumes only media URLs returned directly by
/// the documented JSON response. It does not extract protected embed-player
/// payloads, decrypt provider-encrypted URLs, or generate signed CDN tokens.
class MiruroResolver implements StreamingProvider {
  MiruroResolver({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;

  static const String _api = 'https://core.justanime.to/api/watch';
  static const String _userAgent =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) '
      'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';

  String? lastError;

  @override
  String get id => 'miruro';

  @override
  String get name => 'Miruro';

  @override
  Future<ResolvedStream?> resolve(EpisodeRequest request) async {
    lastError = null;
    if (request.anilistId <= 0 || request.episodeNumber <= 0) {
      lastError = 'A valid AniList ID and episode number are required.';
      return null;
    }

    final preferred = request.language.toLowerCase() == 'dub'
        ? <String>['dub', 'sub']
        : <String>['sub', 'dub'];

    for (final provider in const ['megaplay', 'animegg']) {
      try {
        final uri = Uri.parse(
          '$_api/${request.anilistId}/episode/${request.episodeNumber}/$provider',
        );
        final response = await _client.get(uri, headers: {
          'User-Agent': _userAgent,
          'Accept': 'application/json',
        }).timeout(const Duration(seconds: 12));

        if (response.statusCode != 200) continue;
        final decoded = jsonDecode(response.body);
        if (decoded is! Map<String, dynamic> || decoded['error'] != null) {
          continue;
        }

        for (final audio in preferred) {
          final audioData = decoded[audio];
          if (audioData is! Map<String, dynamic>) continue;

          final subtitles = _parseSubtitles(audioData);
          final sources = audioData['sources'];
          if (sources is! List) continue;

          for (final item in sources) {
            if (item is! Map<String, dynamic>) continue;
            final rawUrl = item['url'];
            if (rawUrl is! String) continue;
            final uri = Uri.tryParse(rawUrl);
            if (uri == null ||
                uri.scheme != 'https' ||
                uri.host.isEmpty ||
                !(uri.path.toLowerCase().endsWith('.m3u8') ||
                    uri.path.toLowerCase().endsWith('.mp4'))) {
              continue;
            }

            final quality = item['quality'] is String
                ? item['quality'] as String
                : 'Auto';
            return ResolvedStream(
              url: uri,
              label: 'Miruro ${provider == 'megaplay' ? 'MegaPlay' : 'AnimeGG'} $quality',
              source: 'Miruro',
              headers: {
                'User-Agent': _userAgent,
                'Accept': '*/*',
              },
              subtitles: subtitles,
            );
          }
        }
      } catch (error) {
        lastError = 'Miruro $provider request failed: $error';
      }
    }

    lastError ??= 'No directly playable source was returned for this episode.';
    return null;
  }

  void dispose() => _client.close();

  static List<SubtitleInfo> _parseSubtitles(
    Map<String, dynamic> audioData,
  ) {
    final rawTracks = audioData['subtitles'] ?? audioData['tracks'];
    if (rawTracks is! List) return const [];

    final result = <SubtitleInfo>[];
    for (final item in rawTracks) {
      if (item is! Map<String, dynamic>) continue;
      final kind = item['kind'] as String? ?? '';
      if (kind.isNotEmpty && kind != 'captions' && kind != 'subtitles') {
        continue;
      }
      final rawUrl = item['file'] as String? ??
          item['src'] as String? ??
          item['url'] as String?;
      if (rawUrl == null) continue;
      final uri = Uri.tryParse(rawUrl);
      if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) continue;

      result.add(SubtitleInfo(
        label: item['label'] as String? ?? 'Unknown',
        url: uri,
        language: item['srclang'] as String?,
      ));
    }
    return result;
  }
}
