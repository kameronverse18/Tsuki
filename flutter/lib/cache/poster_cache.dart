import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';

/// Persistent disk cache for anime poster images.
///
/// Files are keyed by the SHA-1 of their URL and stored in the app
/// documents directory. Concurrent requests for the same URL share
/// one download. Oldest files are evicted when the configured limits
/// are exceeded.
class PosterCache {
  PosterCache({
    http.Client? client,
    Future<Directory> Function()? directoryProvider,
    this.maxFiles = 250,
    this.maxBytes = 150 * 1024 * 1024,
  }) : _client = client ?? http.Client(),
       _directoryProvider =
           directoryProvider ?? getApplicationDocumentsDirectory;

  static PosterCache instance = PosterCache();

  static const Duration _downloadTimeout = Duration(seconds: 20);

  final http.Client _client;
  final Future<Directory> Function() _directoryProvider;
  final int maxFiles;
  final int maxBytes;

  Directory? _dir;
  final Map<String, Future<File?>> _inFlight = {};

  Future<Directory> _cacheDir() async {
    final cached = _dir;
    if (cached != null) return cached;
    final base = await _directoryProvider();
    final dir = Directory('${base.path}/poster_cache');
    if (!await dir.exists()) await dir.create(recursive: true);
    _dir = dir;
    return dir;
  }

  String _fileName(String url) {
    final digest = sha1.convert(utf8.encode(url)).toString();
    final path = Uri.tryParse(url)?.path ?? '';
    final ext = path.split('.').last.toLowerCase();
    const allowed = {'png', 'jpg', 'jpeg', 'webp', 'gif'};
    return '$digest.${allowed.contains(ext) ? ext : 'jpg'}';
  }

  /// Returns a cached file without downloading. Never throws.
  Future<File?> peek(String url) async {
    try {
      final dir = await _cacheDir();
      final file = File('${dir.path}/${_fileName(url)}');
      if (!await file.exists()) return null;
      await file.setLastModified(DateTime.now());
      return file;
    } on Object {
      return null;
    }
  }

  /// Returns a cached file, downloading it when absent. Never throws.
  Future<File?> getFile(String url) async {
    final pending = _inFlight[url];
    if (pending != null) return pending;
    final job = _getFile(url);
    _inFlight[url] = job;
    try {
      return await job;
    } finally {
      _inFlight.remove(url);
    }
  }

  Future<File?> _getFile(String url) async {
    try {
      final uri = Uri.tryParse(url);
      if (uri == null || uri.scheme != 'https' || uri.host.isEmpty) {
        return null;
      }
      final hit = await peek(url);
      if (hit != null) return hit;

      final response = await _client
          .get(uri)
          .timeout(_downloadTimeout);
      if (response.statusCode != 200 || response.bodyBytes.isEmpty) {
        return null;
      }

      final dir = await _cacheDir();
      final name = _fileName(url);
      final tmp = File('${dir.path}/.$name.tmp');
      await tmp.writeAsBytes(response.bodyBytes, flush: true);
      final file = File('${dir.path}/$name');
      if (await file.exists()) await file.delete();
      await tmp.rename(file.path);
      await file.setLastModified(DateTime.now());
      unawaited(_prune());
      return file;
    } on Object {
      return null;
    }
  }

  /// Removes a cached file so the next request can download it again.
  Future<void> invalidate(String url) async {
    try {
      final dir = await _cacheDir();
      final file = File('${dir.path}/${_fileName(url)}');
      if (await file.exists()) await file.delete();
    } on Object {
      // Cache invalidation is best-effort.
    }
  }

  /// Warms the first [max] poster URLs, four downloads at a time.
  Future<void> precacheUrls(Iterable<String> urls, {int max = 60}) async {
    final todo = urls
        .where((url) => url.isNotEmpty)
        .take(max)
        .toList(growable: false);
    for (var i = 0; i < todo.length; i += 4) {
      final batch = todo.skip(i).take(4).toList(growable: false);
      await Future.wait(batch.map(getFile));
    }
  }

  /// Evicts least-recently-used files until both limits are satisfied.
  Future<void> _prune() async {
    try {
      final dir = await _cacheDir();
      final entries = await dir.list().toList();
      final files = <_CachedFile>[];
      var total = 0;
      for (final entry in entries) {
        if (entry is! File || entry.path.endsWith('.tmp')) continue;
        final stat = await entry.stat();
        total += stat.size;
        files.add(_CachedFile(entry, stat.size, stat.modified));
      }
      files.sort((a, b) => a.modified.compareTo(b.modified));

      var remaining = files.length;
      for (final entry in files) {
        if (remaining <= maxFiles && total <= maxBytes) break;
        await entry.file.delete();
        remaining--;
        total -= entry.size;
      }
    } on Object {
      // Pruning must never break image loading.
    }
  }
}

class _CachedFile {
  const _CachedFile(this.file, this.size, this.modified);

  final File file;
  final int size;
  final DateTime modified;
}
