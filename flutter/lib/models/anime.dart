class Anime {
  const Anime({
    required this.id,
    required this.title,
    required this.cover,
    this.banner,
    this.description = '',
    this.score,
    this.episodes,
    this.genres = const [],
  });

  final int id;
  final String title;
  final String cover;
  final String? banner;
  final String description;
  final double? score;
  final int? episodes;
  final List<String> genres;

  factory Anime.fromJson(Map<String, dynamic> json) {
    final title = json['title'] as Map<String, dynamic>? ?? {};
    final cover = json['coverImage'] as Map<String, dynamic>? ?? {};
    return Anime(
      id: json['id'] as int,
      title: (title['english'] ?? title['romaji'] ?? 'Unknown anime') as String,
      cover: (cover['extraLarge'] ?? cover['large'] ?? '') as String,
      banner: json['bannerImage'] as String?,
      description: (json['description'] ?? '') as String,
      score: (json['averageScore'] as num?)?.toDouble(),
      episodes: json['episodes'] as int?,
      genres: (json['genres'] as List? ?? const []).whereType<String>().toList(),
    );
  }
}
