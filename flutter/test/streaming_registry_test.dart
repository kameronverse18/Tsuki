import 'package:flutter_test/flutter_test.dart';
import 'package:tsuki/streaming/models.dart';
import 'package:tsuki/streaming/provider.dart';
import 'package:tsuki/streaming/registry.dart';

class _FakeProvider implements StreamingProvider {
  _FakeProvider(this.id, this.result);

  @override
  final String id;

  @override
  String get name => id;

  final ResolvedStream? result;

  @override
  Future<ResolvedStream?> resolve(EpisodeRequest request) async => result;
}

void main() {
  group('StreamingRegistry', () {
    late StreamingRegistry registry;

    setUp(() {
      registry = StreamingRegistry.instance;
      for (final provider in registry.providers) {
        registry.unregister(provider.id);
      }
    });

    test('registers providers and exposes an immutable snapshot', () {
      final provider = _FakeProvider('test', null);
      registry.register(provider);

      expect(registry.providers, hasLength(1));
      expect(registry.providers.single.id, 'test');
      expect(() => registry.providers.add(provider), throwsUnsupportedError);
    });

    test('replacing a provider with the same id avoids duplicates', () {
      registry.register(_FakeProvider('test', null));
      final replacement = _FakeProvider('test', null);
      registry.register(replacement);

      expect(registry.providers, hasLength(1));
      expect(identical(registry.providers.single, replacement), isTrue);
    });

    test('unregister removes the provider', () {
      registry.register(_FakeProvider('test', null));
      registry.unregister('test');

      expect(registry.providers, isEmpty);
    });
  });

  test('resolved stream keeps headers, subtitles and offline permission', () {
    final stream = ResolvedStream(
      url: Uri.parse('https://media.example/episode.m3u8'),
      label: '1080p',
      source: 'Test provider',
      headers: const {'Referer': 'https://provider.example/'},
      subtitles: [
        SubtitleInfo(
          label: 'English',
          language: 'en',
          url: Uri.parse('https://media.example/en.vtt'),
        ),
      ],
      offlineAllowed: true,
    );

    expect(stream.url.scheme, 'https');
    expect(stream.headers['Referer'], 'https://provider.example/');
    expect(stream.subtitles.single.language, 'en');
    expect(stream.offlineAllowed, isTrue);
  });
}
