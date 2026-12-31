import 'models.dart';

class EpisodeRequest {
  const EpisodeRequest({
    required this.anilistId,
    required this.title,
    required this.episodeNumber,
    this.language = 'sub',
    this.season,
  });

  final int anilistId;
  final String title;
  final int episodeNumber;
  final String language;
  final int? season;
}

abstract interface class StreamingProvider {
  String get id;
  String get name;

  Future<ResolvedStream?> resolve(EpisodeRequest request);
}
