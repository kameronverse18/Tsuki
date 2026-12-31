import 'dart:convert';

import 'package:http/http.dart' as http;

export 'airing_format.dart'
    show formatAiringCountdown, formatAiringDate;

/// One upcoming airing episode, with its airing instant stored in UTC.
class AiringEntry {
  const AiringEntry({
    required this.anilistId,
    required this.title,
    required this.episode,
    required this.airingAt,
    this.posterUrl,
    this.episodeCount = 0,
  });

  static AiringEntry? fromMedia(Map<String, dynamic> m) {
    final int? id = (m['id'] as num?)?.toInt();
    final Map<String, dynamic>? next =
        m['nextAiringEpisode'] as Map<String, dynamic>?;
    if (id == null || next == null) return null;
    final int? airingAt = (next['airingAt'] as num?)?.toInt();
    final int? episode = (next['episode'] as num?)?.toInt();
    if (airingAt == null || episode == null) return null;

    final Map<String, dynamic>? title = m['title'] as Map<String, dynamic>?;
    final String name = preferredTitle(title);
    if (name.isEmpty || name == 'Unknown') return null;
    final Map<String, dynamic>? cover =
        m['coverImage'] as Map<String, dynamic>?;

    return AiringEntry(
      anilistId: id,
      title: name,
      episode: episode,
      airingAt: DateTime.fromMillisecondsSinceEpoch(
        airingAt * 1000,
        isUtc: true,
      ),
      posterUrl: cover?['large'] as String?,
      episodeCount: (m['episodes'] as num?)?.toInt() ?? 0,
    );
  }

  static String preferredTitle(Map<String, dynamic>? title) {
    if (title == null) return 'Unknown';
    for (final key in const ['english', 'romaji', 'native']) {
      final value = title[key];
      if (value is String && value.trim().isNotEmpty) return value.trim();
    }
    return 'Unknown';
  }

  final int anilistId;
  final String title;
  final int episode;
  final DateTime airingAt;
  final String? posterUrl;
  final int episodeCount;

  int get airedCount => episode > 1 ? episode - 1 : 0;
}

/// Keep future airings in chronological order, capped at [limit].
List<AiringEntry> sortAiringEntries(
  List<AiringEntry> entries, {
  DateTime? now,
  int limit = 20,
}) {
  final DateTime at = now ?? DateTime.now();
  final List<AiringEntry> upcoming = entries
      .where((AiringEntry e) => e.airingAt.isAfter(at))
      .toList()
    ..sort((AiringEntry a, AiringEntry b) => a.airingAt.compareTo(b.airingAt));
  return upcoming.length > limit ? upcoming.sublist(0, limit) : upcoming;
}

/// Fetches upcoming AniList episodes. Authenticated requests use the user's
/// CURRENT / PLANNING / REPEATING list. Without a token, followed IDs are
/// queried; with neither, the Home row falls back to popular airing anime.
class AiringService {
  AiringService({http.Client? client}) : _client = client ?? http.Client();

  final http.Client _client;
  static final Uri _endpoint = Uri.parse('https://graphql.anilist.co');

  static const String _mediaFields =
      'id title{romaji english native} coverImage{large} episodes '
      'nextAiringEpisode{airingAt timeUntilAiring episode}';

  Future<List<AiringEntry>> fetchAiring({
    String? token,
    List<int>? followedIds,
  }) async {
    final List<AiringEntry> entries;
    if (token != null && token.isNotEmpty) {
      entries = await _fetchUserAiring(token);
    } else if (followedIds != null && followedIds.isNotEmpty) {
      entries = await _fetchAiringForIds(followedIds);
    } else {
      entries = await _fetchTrendingAiring();
    }
    return sortAiringEntries(entries);
  }

  Future<Map<String, dynamic>?> _query(
    String query, {
    Map<String, Object?> variables = const {},
    String? token,
  }) async {
    try {
      final response = await _client
          .post(
            _endpoint,
            headers: <String, String>{
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              if (token != null && token.isNotEmpty)
                'Authorization': 'Bearer $token',
            },
            body: jsonEncode(<String, Object?>{
              'query': query,
              'variables': variables,
            }),
          )
          .timeout(const Duration(seconds: 12));
      if (response.statusCode != 200) return null;
      final decoded = jsonDecode(response.body);
      if (decoded is! Map<String, dynamic>) return null;
      return decoded['data'] as Map<String, dynamic>?;
    } catch (_) {
      return null;
    }
  }

  Future<List<AiringEntry>> _fetchUserAiring(String token) async {
    const String query = r'''
query($id:Int) {
  MediaListCollection(userId:$id,type:ANIME,status_in:[CURRENT,PLANNING,REPEATING]) {
    lists { entries { media {
      id title { romaji english native } coverImage { large } episodes
      nextAiringEpisode { airingAt timeUntilAiring episode }
    } } }
  }
}''';
    try {
      final viewer = await _query('query { Viewer { id } }', token: token);
      final int? userId = (viewer?['Viewer'] as Map<String, dynamic>?)?['id']
          as int?;
      if (userId == null) return <AiringEntry>[];
      final data = await _query(
        query,
        variables: <String, Object?>{'id': userId},
        token: token,
      );
      final List<dynamic> lists =
          (data?['MediaListCollection'] as Map<String, dynamic>?)?['lists']
                  as List<dynamic>? ??
              <dynamic>[];
      final List<AiringEntry> out = <AiringEntry>[];
      for (final dynamic list in lists) {
        final List<dynamic> entries =
            (list as Map<String, dynamic>)['entries'] as List<dynamic>? ??
                <dynamic>[];
        for (final dynamic entry in entries) {
          final media =
              (entry as Map<String, dynamic>)['media'] as Map<String, dynamic>?;
          if (media == null) continue;
          final parsed = AiringEntry.fromMedia(media);
          if (parsed != null) out.add(parsed);
        }
      }
      return out;
    } catch (_) {
      return <AiringEntry>[];
    }
  }

  Future<List<AiringEntry>> _fetchAiringForIds(List<int> ids) async {
    const String query = r'''
query($ids:[Int]) {
  Page(perPage:50) { media(id_in:$ids,type:ANIME) {
    id title { romaji english native } coverImage { large } episodes
    nextAiringEpisode { airingAt timeUntilAiring episode }
  } }
}''';
    final data = await _query(
      query,
      variables: <String, Object?>{'ids': ids},
    );
    return _parsePage(data);
  }

  Future<List<AiringEntry>> _fetchTrendingAiring() async {
    const String query = r'''
query {
  Page(perPage:20) { media(type:ANIME,status:RELEASING,sort:POPULARITY_DESC) {
    id title { romaji english native } coverImage { large } episodes
    nextAiringEpisode { airingAt timeUntilAiring episode }
  } }
}''';
    final data = await _query(query);
    return _parsePage(data);
  }

  List<AiringEntry> _parsePage(Map<String, dynamic>? data) {
    final List<dynamic> media =
        (data?['Page'] as Map<String, dynamic>?)?['media']
                as List<dynamic>? ??
            <dynamic>[];
    return media
        .map((dynamic item) =>
            AiringEntry.fromMedia(item as Map<String, dynamic>))
        .whereType<AiringEntry>()
        .toList();
  }

  void dispose() => _client.close();
}
