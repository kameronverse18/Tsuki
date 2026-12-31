class StreamVariant {
  const StreamVariant({required this.label, required this.url});

  final String label;
  final Uri url;
}

class SubtitleInfo {
  const SubtitleInfo({
    required this.label,
    required this.url,
    this.language,
  });

  final String label;
  final Uri url;
  final String? language;
}

class ResolvedStream {
  const ResolvedStream({
    required this.url,
    required this.label,
    required this.source,
    this.headers = const {},
    this.variants = const [],
    this.subtitles = const [],
    this.offlineAllowed = false,
  });

  final Uri url;
  final String label;
  final String source;
  final Map<String, String> headers;
  final List<StreamVariant> variants;
  final List<SubtitleInfo> subtitles;
  final bool offlineAllowed;
}
