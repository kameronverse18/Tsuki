import 'package:flutter_test/flutter_test.dart';
import 'package:tsuki/streaming/models.dart';
import 'package:tsuki/streaming/provider.dart';
import 'package:tsuki/streaming/registry.dart';

class _FakeProvider implements StreamingProvider {
  _FakeProvider(this.id, this.result, {this.shouldThrow = false});

  @override
  final String id;

  @override
  String get name => id;

  final ResolvedStream? result;
  final bool shouldThrow;

  @override
  Future<ResolvedStream?> resolve(EpisodeRequest request) async {
    if (shouldThrow) throw StateError('provider failed');
    return result;
  }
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


    test('tries the next provider when an earlier provider has no result', () async {
      final expected = ResolvedStream(
        url: Uri.parse('https://media.example/episode.m3u8'),
        label: '1080p',
        source: 'second',
      );
      registry.register(_FakeProvider('empty', null));
      registry.register(_FakeProvider('second', expected));

      final actual = await registry.resolve(const EpisodeRequest(
        anilistId: 1,
        title: 'Test',
        episodeNumber: 1,
      ));

      expect(actual, same(expected));
    });

    test('continues after a provider throws', () async {
      final expected = ResolvedStream(
        url: Uri.parse('https://media.example/episode.m3u8'),
        label: '1080p',
        source: 'working',
      );
      registry.register(_FakeProvider('broken', null, shouldThrow: true));
      registry.register(_FakeProvider('working', expected));

      final actual = await registry.resolve(const EpisodeRequest(
        anilistId: 1,
        title: 'Test',
        episodeNumber: 1,
      ));

      expect(actual, same(expected));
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
