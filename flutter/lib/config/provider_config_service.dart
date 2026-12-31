import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart' show rootBundle;
import 'package:shared_preferences/shared_preferences.dart';

/// Loads bundled provider configuration and persists per-provider mirror
/// rotation. Remote configuration is intentionally disabled by default.
class ProviderConfigService extends ChangeNotifier {
  ProviderConfigService._(this._prefs);

  static const String remoteUrl =
      'https://raw.githubusercontent.com/sezkc16/anibee-config/main/providers.json';
  static const String _cacheKey = 'provider_config_json';
  static const String _mirrorIndexKey = 'provider_mirror_index';
  static const bool _remoteConfigEnabled = false;

  final SharedPreferences _prefs;
  ProviderConfig _config = ProviderConfig.empty();
  ConfigSource _source = ConfigSource.bundled;

  ProviderConfig get config => _config;
  ConfigSource get source => _source;
  int get version => _config.version;

  static Future<ProviderConfigService> load() async {
    final prefs = await SharedPreferences.getInstance();
    final service = ProviderConfigService._(prefs);
    await service._load();
    return service;
  }

  Future<void> refresh() => _load();

  Future<void> _load() async {
    if (_remoteConfigEnabled) {
      try {
        final remote = await _fetchRemote().timeout(
          const Duration(seconds: 5),
        );
        if (remote != null) {
          final parsed = ProviderConfig.fromJson(
            jsonDecode(remote) as Map<String, dynamic>,
          );
          if (parsed.providers.isNotEmpty) {
            _config = parsed;
            _source = ConfigSource.remote;
            await _prefs.setString(_cacheKey, remote);
            notifyListeners();
            return;
          }
        }
      } catch (_) {
        // Continue to the last known good or bundled configuration.
      }

      final cached = _prefs.getString(_cacheKey);
      if (cached != null) {
        try {
          final parsed = ProviderConfig.fromJson(
            jsonDecode(cached) as Map<String, dynamic>,
          );
          if (parsed.providers.isNotEmpty) {
            _config = parsed;
            _source = ConfigSource.cached;
            notifyListeners();
            return;
          }
        } catch (_) {
          // Continue to bundled configuration.
        }
      }
    }

    try {
      final bundled = await rootBundle.loadString('assets/providers.json');
      _config = ProviderConfig.fromJson(
        jsonDecode(bundled) as Map<String, dynamic>,
      );
    } catch (_) {
      _config = ProviderConfig.empty();
    }
    _source = ConfigSource.bundled;
    notifyListeners();
  }

  Future<String?> _fetchRemote() async {
    final client = HttpClient()
      ..connectionTimeout = const Duration(seconds: 5);
    try {
      final request = await client.getUrl(Uri.parse(remoteUrl));
      request.headers.set('User-Agent', 'TSUKI/1.0');
      final response = await request.close();
      if (response.statusCode != 200) return null;
      return await response.transform(utf8.decoder).join();
    } finally {
      client.close();
    }
  }

  List<String> mirrorsFor(String providerId) {
    final def = _config.provider(providerId);
    if (def == null || def.mirrors.isEmpty) return const [];
    final start = _mirrorIndex(providerId) % def.mirrors.length;
    return [
      ...def.mirrors.sublist(start),
      ...def.mirrors.sublist(0, start),
    ];
  }

  Future<void> markMirrorFailed(String providerId, String mirror) async {
    final def = _config.provider(providerId);
    if (def == null || def.mirrors.isEmpty) return;
    final current = _mirrorIndex(providerId);
    final failedAt = def.mirrors.indexOf(mirror);
    final next = failedAt >= 0 ? failedAt + 1 : current + 1;
    final indices = _mirrorIndices();
    indices[providerId] = next % def.mirrors.length;
    await _prefs.setString(_mirrorIndexKey, jsonEncode(indices));
    notifyListeners();
  }

  int _mirrorIndex(String providerId) => _mirrorIndices()[providerId] ?? 0;

  Map<String, int> _mirrorIndices() {
    final raw = _prefs.getString(_mirrorIndexKey);
    if (raw == null) return {};
    try {
      final decoded = jsonDecode(raw) as Map<String, dynamic>;
      return decoded.map((key, value) =>
          MapEntry(key, (value as num).toInt()));
    } catch (_) {
      return {};
    }
  }

  List<ProviderDef> fallbackOrder() {
    final usable = _config.enabledProviders
        .where((provider) => provider.mirrors.isNotEmpty)
        .toList();
    usable.sort((a, b) {
      if (a.preferred == b.preferred) return 0;
      return a.preferred ? -1 : 1;
    });
    return usable;
  }

  String? endpointUrl(
    String providerId,
    String endpointKey, {
    Map<String, String> params = const {},
  }) {
    final def = _config.provider(providerId);
    if (def == null) return null;
    final template = def.endpoints[endpointKey];
    if (template == null) return null;
    final mirrors = mirrorsFor(providerId);
    if (mirrors.isEmpty) return null;

    var path = template;
    params.forEach((key, value) {
      path = path.replaceAll('{$key}', Uri.encodeComponent(value));
    });
    return mirrors.first + path;
  }
}

enum ConfigSource { remote, cached, bundled }

class ProviderConfig {
  const ProviderConfig({
    required this.version,
    required this.updatedAt,
    required this.providers,
    this.anilistClientId = '',
    this.malClientId = '',
  });

  factory ProviderConfig.fromJson(Map<String, dynamic> json) {
    final raw = json['providers'] as List<dynamic>? ?? const [];
    return ProviderConfig(
      version: (json['version'] as num?)?.toInt() ?? 0,
      updatedAt: json['updated_at'] as String? ?? '',
      providers: raw
          .map((item) => ProviderDef.fromJson(item as Map<String, dynamic>))
          .toList(),
      anilistClientId: json['anilistClientId'] as String? ?? '',
      malClientId: json['malClientId'] as String? ?? '',
    );
  }

  factory ProviderConfig.empty() => const ProviderConfig(
        version: 0,
        updatedAt: '',
        providers: [],
      );

  final int version;
  final String updatedAt;
  final List<ProviderDef> providers;
  final String anilistClientId;
  final String malClientId;

  ProviderDef? provider(String id) {
    for (final provider in providers) {
      if (provider.id == id) return provider;
    }
    return null;
  }

  List<ProviderDef> get enabledProviders =>
      providers.where((provider) => provider.enabled).toList();
}

class ProviderDef {
  const ProviderDef({
    required this.id,
    required this.name,
    required this.enabled,
    required this.preferred,
    required this.mirrors,
    required this.endpoints,
    this.note = '',
  });

  factory ProviderDef.fromJson(Map<String, dynamic> json) => ProviderDef(
        id: json['id'] as String? ?? '',
        name: json['name'] as String? ?? '',
        enabled: json['enabled'] as bool? ?? false,
        preferred: json['preferred'] as bool? ?? false,
        mirrors: (json['mirrors'] as List<dynamic>? ?? const [])
            .map((item) => item as String)
            .toList(),
        endpoints:
            (json['endpoints'] as Map<String, dynamic>? ?? const {})
                .map((key, value) => MapEntry(key, value as String)),
        note: json['note'] as String? ?? '',
      );

  final String id;
  final String name;
  final bool enabled;
  final bool preferred;
  final List<String> mirrors;
  final Map<String, String> endpoints;
  final String note;
}
