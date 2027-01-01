import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/anime.dart';

class AniListService {
  AniListService({http.Client? client}) : _client = client ?? http.Client();
  final http.Client _client;
  static const _endpoint = 'https://graphql.anilist.co';

  Future<List<Anime>> trending({int page = 1}) async {
    const query = r'''
      query ($page: Int) {
        Page(page: $page, perPage: 20) {
          media(sort: TRENDING_DESC, type: ANIME, isAdult: false) {
            id title { english romaji } coverImage { large extraLarge }
            bannerImage description averageScore episodes genres
          }
        }
      }
    ''';
    final response = await _client.post(
      Uri.parse(_endpoint),
      headers: const {'Content-Type': 'application/json', 'Accept': 'application/json'},
      body: jsonEncode({'query': query, 'variables': {'page': page}}),
    ).timeout(const Duration(seconds: 20));
    if (response.statusCode != 200) {
      throw Exception('AniList returned HTTP ${response.statusCode}');
    }
    final root = jsonDecode(response.body) as Map<String, dynamic>;
    final data = root['data'] as Map<String, dynamic>?;
    final pageData = data?['Page'] as Map<String, dynamic>?;
    final media = pageData?['media'] as List? ?? const [];
    return media
        .whereType<Map<String, dynamic>>()
        .map(Anime.fromJson)
        .toList(growable: false);
  }
}
