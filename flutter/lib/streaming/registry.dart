import 'models.dart';
import 'provider.dart';

/// Owns the Dart streaming adapters used by the Flutter application.
///
/// Providers are tried in registration order. A provider that has no result
/// or throws is skipped so the next registered provider can be attempted.
class StreamingRegistry {
  StreamingRegistry._();

  static final StreamingRegistry instance = StreamingRegistry._();

  final List<StreamingProvider> _providers = [];

  List<StreamingProvider> get providers => List.unmodifiable(_providers);

  void register(StreamingProvider provider) {
    _providers.removeWhere((item) => item.id == provider.id);
    _providers.add(provider);
  }

  void unregister(String id) {
    _providers.removeWhere((item) => item.id == id);
  }

  Future<ResolvedStream?> resolve(EpisodeRequest request) async {
    for (final provider in List<StreamingProvider>.of(_providers)) {
      try {
        final stream = await provider.resolve(request);
        if (stream != null) return stream;
      } catch (_) {
        // A failed adapter must not prevent the remaining providers from
        // being tried.
      }
    }
    return null;
  }
}
