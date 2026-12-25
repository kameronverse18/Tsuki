import 'dart:async';

import '../widgets/motion.dart';

import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart' show ScrollCacheExtent;
import 'package:path_provider/path_provider.dart';
import 'package:reicon_flutter/reicon_flutter.dart';

import '../models.dart';
import '../services/app_services.dart';
import '../settings_store.dart';
import '../theme.dart';
import '../widgets/polish.dart';
import '../widgets/reicon_icon.dart';

/// Downloads: episodes + torrents saved for offline watching.
/// Fancy cards (0.2.37, design approved): storage summary on top,
/// poster thumbnail, full title, episode + quality badge, progress
/// bar with % + downloaded/total + live speed (+ peers for
/// torrents), pause/resume + delete; completed shows Play + file
/// size. Tapping a completed download plays the local file
/// offline; deleting removes the files, not just the row.
class DownloadsScreen extends StatefulWidget {
  const DownloadsScreen({
    super.key,
    required this.store,
    this.services,
    this.onPlayDownload,
    this.embedded = false,
  });

  final SettingsStore store;

  /// App services (download service + torrent service + resolver
  /// for offline playback). Null in tests — rows then only show
  /// state, no playback/pause/resume.
  final AppServices? services;

  /// Called with the download key when the user taps a row:
  /// AppShell plays the local file (or explains why it can't).
  final ValueChanged<String>? onPlayDownload;

  /// True when shown as a nav tab: no AppBar, content starts below
  /// the status bar like the other tabs. False (default) when pushed
  /// from Settings → Downloads, which keeps its AppBar.
  final bool embedded;

  @override
  State<DownloadsScreen> createState() => _DownloadsScreenState();
}

class _DownloadsScreenState extends State<DownloadsScreen> {
  /// Total bytes under downloads/ (episodes + torrents), scanned
  /// async; null until the first scan lands (or when unavailable).
  int? _storageBytes;
  String _scanSignature = '';

  SettingsStore get store => widget.store;

  void _maybeScanStorage(List<MapEntry<String, String>> entries) {
    // Rescan when the set of downloads or their statuses change
    // (added / completed / deleted) — not on every progress tick.
    final String signature = entries
        .map((MapEntry<String, String> e) => '${e.key}=${e.value}')
        .join('|');
    if (signature == _scanSignature) return;
    _scanSignature = signature;
    unawaited(_scanStorage());
  }

  Future<void> _scanStorage() async {
    try {
      final Directory docs = await getApplicationDocumentsDirectory();
      final Directory dir = Directory('${docs.path}/downloads');
      int total = 0;
      if (await dir.exists()) {
        await for (final FileSystemEntity e in dir.list(recursive: true)) {
          if (e is File) {
            try {
              total += await e.length();
            } catch (_) {}
          }
        }
      }
      if (mounted) setState(() => _storageBytes = total);
    } catch (_) {
      // No path_provider (tests) — summary shows item count only.
    }
  }

  @override
  Widget build(BuildContext context) {
    final bool isDark = Theme.of(context).brightness == Brightness.dark;
    final Color primaryText = isDark
        ? AppTheme.textPrimaryDark
        : AppTheme.textPrimaryLight;
    return Scaffold(
      appBar: widget.embedded ? null : AppBar(title: const Text('Downloads')),
      body: ListenableBuilder(
        listenable: store,
        builder: (BuildContext context, Widget? _) {
          final List<MapEntry<String, String>> entries = store
              .downloadStatus
              .entries
              .toList();
          _maybeScanStorage(entries);
          final Widget list = entries.isEmpty
              ? const Center(
                  child: AppEmptyState(
                    icon: Icons.download_for_offline_outlined,
                    title: 'No downloads yet',
                    body:
                        'Tap the download button on any episode — or Download on a torrent — '
                        'to save it for offline viewing.',
                  ),
                )
              : _AnimeDownloadsLibrary(
                  entries: entries,
                  store: store,
                  services: widget.services,
                  onPlayDownload: widget.onPlayDownload,
                  storageBytes: _storageBytes,
                  topPadding: widget.embedded ? 0 : 8,
                );
          if (!widget.embedded) return list;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 56, 16, 12),
                child: Text(
                  'Downloads',
                  style: TextStyle(
                    color: primaryText,
                    fontSize: 20,
                    fontWeight: FontWeight.w900,
                  ),
                ),
              ),
              Expanded(child: list),
            ],
          );
        },
      ),
    );
  }
}

/// Downloads are presented as a library: anime -> season -> episodes.
/// The underlying keys and files are deliberately unchanged so existing
/// downloads remain playable after upgrading.
class _AnimeDownloadsLibrary extends StatelessWidget {
  const _AnimeDownloadsLibrary({
    required this.entries,
    required this.store,
    required this.services,
    required this.onPlayDownload,
    required this.storageBytes,
    required this.topPadding,
  });

  final List<MapEntry<String, String>> entries;
  final SettingsStore store;
  final AppServices? services;
  final ValueChanged<String>? onPlayDownload;
  final int? storageBytes;
  final double topPadding;

  @override
  Widget build(BuildContext context) {
    final Map<String, List<MapEntry<String, String>>> groups =
        <String, List<MapEntry<String, String>>>{};
    for (final entry in entries) {
      // AniList seasons can have different media IDs. Group by the
      // displayed series title so S1/S2 stay together in one library item.
      final String title = _groupTitle(entry, store).trim().toLowerCase();
      final String id = title.isEmpty ? entry.key : title;
      (groups[id] ??= <MapEntry<String, String>>[]).add(entry);
    }
    final sorted = groups.entries.toList()
      ..sort((a, b) => _groupTitle(a.value.first, store)
          .toLowerCase().compareTo(_groupTitle(b.value.first, store).toLowerCase()));
    return ListView(
      padding: EdgeInsets.fromLTRB(16, topPadding, 16, 110),
      children: <Widget>[
        _StorageSummary(entries: entries, store: store, storageBytes: storageBytes),
        for (final group in sorted)
          _AnimeDownloadTile(
            entries: group.value,
            store: store,
            onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(
              builder: (_) => _AnimeSeasonsPage(
                entries: group.value,
                store: store,
                services: services,
                onPlayDownload: onPlayDownload,
              ),
            )),
          ),
      ],
    );
  }
}

String _groupTitle(MapEntry<String, String> entry, SettingsStore store) {
  final record = store.downloadRecordFor(entry.key);
  final title = record?['title'];
  return title is String && title.trim().isNotEmpty ? title : 'Unknown anime';
}

class _StorageSummary extends StatelessWidget {
  const _StorageSummary({required this.entries, required this.store, required this.storageBytes});
  final List<MapEntry<String, String>> entries;
  final SettingsStore store;
  final int? storageBytes;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final accent = Theme.of(context).colorScheme.primary;
    final primary = isDark ? AppTheme.textPrimaryDark : AppTheme.textPrimaryLight;
    final secondary = isDark ? AppTheme.textSecondaryDark : AppTheme.textSecondaryLight;
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Row(children: <Widget>[
        Icon(Icons.storage_rounded, color: accent, size: 22),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: <Widget>[
          Text(storageBytes == null ? 'Downloads storage' : '${formatBytes(storageBytes!)} used',
            style: TextStyle(color: primary, fontSize: 15, fontWeight: FontWeight.w800)),
          const SizedBox(height: 2),
          Text('${entries.length} ${entries.length == 1 ? 'episode' : 'episodes'} · ${_animeCount(entries, store)} anime',
            style: TextStyle(color: secondary, fontSize: 12)),
          if (store.lastStreamPurgeBytes > 0)
            Text('Stream cache cleared · freed ${formatBytes(store.lastStreamPurgeBytes)}',
              style: TextStyle(color: secondary, fontSize: 12)),
        ])),
      ]),
    );
  }
}

int _animeCount(List<MapEntry<String, String>> entries, SettingsStore store) =>
    entries.map((e) => _groupTitle(e, store).trim().toLowerCase()).toSet().length;

class _AnimeDownloadTile extends StatelessWidget {
  const _AnimeDownloadTile({required this.entries, required this.store, required this.onTap});
  final List<MapEntry<String, String>> entries;
  final SettingsStore store;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final record = store.downloadRecordFor(entries.first.key);
    final title = _groupTitle(entries.first, store);
    final poster = record?['posterUrl'] as String?;
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final primary = isDark ? AppTheme.textPrimaryDark : AppTheme.textPrimaryLight;
    final secondary = isDark ? AppTheme.textSecondaryDark : AppTheme.textSecondaryLight;
    final completed = entries.where((e) => e.value == 'downloaded').length;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(color: isDark ? AppTheme.cardDark : AppTheme.cardLight,
        borderRadius: BorderRadius.circular(14)),
      child: ListTile(
        contentPadding: const EdgeInsets.all(12),
        onTap: onTap,
        leading: ClipRRect(borderRadius: BorderRadius.circular(9), child: SizedBox(width: 54, height: 76,
          child: poster != null && poster.isNotEmpty
              ? Image.network(poster, fit: BoxFit.cover, errorBuilder: (_, __, ___) => _groupPosterFallback())
              : _groupPosterFallback())),
        title: Text(title, maxLines: 2, overflow: TextOverflow.ellipsis,
          style: TextStyle(color: primary, fontWeight: FontWeight.w800)),
        subtitle: Padding(padding: const EdgeInsets.only(top: 5), child: Text(
          '${entries.length} ${entries.length == 1 ? 'episode' : 'episodes'} · $completed ready offline',
          style: TextStyle(color: secondary, fontSize: 12))),
        trailing: Icon(Icons.chevron_right_rounded, color: secondary),
      ),
    );
  }
}

Widget _groupPosterFallback() => Container(color: const Color(0xFF292633),
  alignment: Alignment.center, child: const Icon(Icons.play_arrow_rounded, color: Colors.white70));

class _AnimeSeasonsPage extends StatelessWidget {
  const _AnimeSeasonsPage({required this.entries, required this.store, required this.services, required this.onPlayDownload});
  final List<MapEntry<String, String>> entries;
  final SettingsStore store;
  final AppServices? services;
  final ValueChanged<String>? onPlayDownload;

  @override
  Widget build(BuildContext context) {
    final Map<int, List<MapEntry<String, String>>> seasons = <int, List<MapEntry<String, String>>>{};
    for (final entry in entries) {
      final record = store.downloadRecordFor(entry.key);
      final int season = ((record?['season'] ?? record?['seasonNumber']) as num?)?.toInt() ?? 1;
      (seasons[season] ??= <MapEntry<String, String>>[]).add(entry);
    }
    for (final seasonEntries in seasons.values) {
      seasonEntries.sort((a, b) {
        final int aEpisode = (store.downloadRecordFor(a.key)?['episode'] as num?)?.toInt() ?? 0;
        final int bEpisode = (store.downloadRecordFor(b.key)?['episode'] as num?)?.toInt() ?? 0;
        return aEpisode.compareTo(bEpisode);
      });
    }
    final sorted = seasons.entries.toList()..sort((a, b) => a.key.compareTo(b.key));
    final title = _groupTitle(entries.first, store);
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: ListView(padding: const EdgeInsets.all(16), children: <Widget>[
        for (final season in sorted)
          Card(child: ListTile(
            leading: const Icon(Icons.video_library_outlined),
            title: Text('Season ${season.key}', style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('${season.value.length} ${season.value.length == 1 ? 'episode' : 'episodes'}'),
            trailing: const Icon(Icons.chevron_right_rounded),
            onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(
              builder: (_) => _SeasonEpisodesPage(
                title: title, season: season.key, entries: season.value,
                store: store, services: services, onPlayDownload: onPlayDownload,
              ),
            )),
          )),
      ]),
    );
  }
}

class _SeasonEpisodesPage extends StatelessWidget {
  const _SeasonEpisodesPage({required this.title, required this.season, required this.entries, required this.store, required this.services, required this.onPlayDownload});
  final String title;
  final int season;
  final List<MapEntry<String, String>> entries;
  final SettingsStore store;
  final AppServices? services;
  final ValueChanged<String>? onPlayDownload;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text('$title · Season $season')),
    body: _DownloadsList(entries: entries, store: store, services: services,
      onPlayDownload: onPlayDownload, storageBytes: null, topPadding: 8,
      showStorageSummary: false),
  );
}

/// '1.9 GiB' / '450 MiB' / '12 KiB' — binary units, one decimal.
String formatBytes(int bytes) {
  if (bytes < 1024) return '$bytes B';
  const List<String> units = <String>['KiB', 'MiB', 'GiB', 'TiB'];
  double value = bytes / 1024;
  int unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  final String text = value >= 100
      ? value.toStringAsFixed(0)
      : value.toStringAsFixed(1);
  return '$text ${units[unit]}';
}

String formatSpeed(double bytesPerSec) => bytesPerSec < 1024
    ? '${bytesPerSec.round()} B/s'
    : '${formatBytes(bytesPerSec.round())}/s';

class _DownloadsList extends StatelessWidget {
  const _DownloadsList({
    required this.entries,
    required this.store,
    required this.services,
    required this.onPlayDownload,
    required this.storageBytes,
    required this.topPadding,
    this.showStorageSummary = true,
  });

  final List<MapEntry<String, String>> entries;
  final SettingsStore store;
  final AppServices? services;
  final ValueChanged<String>? onPlayDownload;
  final int? storageBytes;
  final double topPadding;
  final bool showStorageSummary;

  @override
  Widget build(BuildContext context) {
    final bool isDark = Theme.of(context).brightness == Brightness.dark;
    final Color accent = Theme.of(context).colorScheme.primary;
    final Color primaryText = isDark
        ? AppTheme.textPrimaryDark
        : AppTheme.textPrimaryLight;
    final Color secondaryText = isDark
        ? AppTheme.textSecondaryDark
        : AppTheme.textSecondaryLight;
    final Color card = isDark ? AppTheme.cardDark : AppTheme.cardLight;
    final List<Anime> catalogue = mockCatalogue();

    return ListView.builder(
      scrollCacheExtent: const ScrollCacheExtent.pixels(600),
      padding: EdgeInsets.fromLTRB(16, topPadding, 16, 110),
      itemCount: entries.length + (showStorageSummary ? 1 : 0),
      itemBuilder: (BuildContext context, int index) {
        if (showStorageSummary && index == 0) {
          // Storage summary (0.2.37 design).
          return Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: BoxDecoration(
              color: card,
              borderRadius: BorderRadius.circular(14),
            ),
            child: Row(
              children: <Widget>[
                Icon(Icons.storage_rounded, color: accent, size: 22),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        storageBytes == null
                            ? 'Downloads storage'
                            : '${formatBytes(storageBytes!)} used',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: TextStyle(
                          color: primaryText,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${entries.length} '
                        '${entries.length == 1 ? 'item' : 'items'} · '
                        'episodes + torrents',
                        style: TextStyle(color: secondaryText, fontSize: 12),
                      ),
                      // 0.2.40: streamed torrent files auto-delete
                      // on app close — the last purge's freed
                      // space, so the user sees where it went.
                      if (store.lastStreamPurgeBytes > 0) ...<Widget>[
                        const SizedBox(height: 2),
                        Text(
                          'Stream cache cleared — freed '
                          '${formatBytes(store.lastStreamPurgeBytes)}',
                          style: TextStyle(color: secondaryText, fontSize: 12),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          );
        }

        final MapEntry<String, String> entry =
            entries[index - (showStorageSummary ? 1 : 0)];
        final Map<String, dynamic>? record = store.downloadRecordFor(entry.key);
        final bool isTorrent = record?['kind'] == 'torrent';
        final List<String> parts = entry.key.split(':');
        final String animeId = parts[0];
        // Real fields from the download record; catalogue fallback
        // only covers rows from before records existed. Torrent
        // keys ('torrent:<hash>') always carry a full record.
        final Anime fallback = catalogue.firstWhere(
          (Anime a) => a.id == animeId,
          orElse: () => catalogue.first,
        );
        final String title = record?['title'] as String? ?? fallback.title;
        final String? posterUrl = record?['posterUrl'] as String?;
        final int episode =
            (record?['episode'] as num?)?.toInt() ??
            int.tryParse(parts.length > 1 ? parts[1] : '') ??
            0;
        final String? quality = record?['quality'] as String?;
        final String status = entry.value;
        final double progress = store.downloadProgress[entry.key] ?? 0;
        final double? speed = store.downloadSpeedBps[entry.key];
        final int? bytesDone = store.downloadBytesDone[entry.key];
        final int? bytesTotal =
            store.downloadBytesTotal[entry.key] ??
            (record?['totalBytes'] as num?)?.toInt();
        final int? peers = store.downloadPeers[entry.key];
        final int? seeders = store.downloadSeeders[entry.key];
        final int? leechers = store.downloadLeechers[entry.key];
        final String? failReason = record?['failReason'] as String?;

        final String metaLine = <String>[
          if (episode > 0) 'Episode $episode' else 'Movie',
          if (isTorrent) 'Torrent · ${record?['source'] ?? ''}',
        ].join(' · ');

        final String statsLine;
        if (status == 'downloaded') {
          statsLine = bytesTotal != null && bytesTotal > 0
              ? 'Ready offline · ${formatBytes(bytesTotal)}'
              : 'Ready offline — tap to play';
        } else if (status == 'downloading') {
          statsLine = <String>[
            '${(progress * 100).toInt()}%',
            if (bytesDone != null && bytesTotal != null && bytesTotal > 0)
              '${formatBytes(bytesDone)} / ${formatBytes(bytesTotal)}',
            // 2.4.10: connected seeders/leechers + live speed
            // together, always while downloading (user: seeders
            // ke saath downloading speed nahi dikhti). The list
            // shows swarm seeders; this is who is actually
            // connected right now.
            if (isTorrent && seeders != null)
              '$seeders seeders · ${leechers ?? 0} leechers'
            else if (isTorrent && peers != null)
              '$peers peers',
            if (isTorrent)
              formatSpeed(speed ?? 0)
            else if (speed != null && speed > 0)
              formatSpeed(speed),
          ].join(' · ');
        } else if (status == 'paused') {
          statsLine = <String>[
            'Paused',
            '${(progress * 100).toInt()}%',
            if (bytesDone != null && bytesTotal != null && bytesTotal > 0)
              '${formatBytes(bytesDone)} / ${formatBytes(bytesTotal)}',
          ].join(' · ');
        } else if (status == 'failed') {
          statsLine = failReason ?? 'Failed — tap resume to retry';
        } else {
          statsLine = 'Queued';
        }

        final bool showBar =
            status == 'downloading' ||
            status == 'paused' ||
            (status == 'failed' && progress > 0);

        // RepaintBoundary per card: a progress tick repaints the
        // ticking card only, not its neighbours.
        return RepaintBoundary(
          child: Container(
            margin: const EdgeInsets.only(bottom: 12),
            decoration: BoxDecoration(
              color: card,
              borderRadius: BorderRadius.circular(14),
            ),
            child: InkWell(
              onTap: onPlayDownload == null
                  ? null
                  : () => onPlayDownload!(entry.key),
              borderRadius: BorderRadius.circular(14),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    // Poster thumbnail (rounded), gradient fallback.
                    ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: SizedBox(
                        width: 56,
                        height: 80,
                        child: posterUrl != null && posterUrl.isNotEmpty
                            ? Image.network(
                                posterUrl,
                                fit: BoxFit.cover,
                                // 56x80 thumb: decode ~168px wide.
                                cacheWidth: 168,
                                gaplessPlayback: true,
                                frameBuilder:
                                    (
                                      BuildContext context,
                                      Widget child,
                                      int? frame,
                                      bool wasSynchronouslyLoaded,
                                    ) {
                                      if (wasSynchronouslyLoaded) return child;
                                      return AnimatedOpacity(
                                        opacity: frame == null ? 0 : 1,
                                        duration: AppMotion.enter,
                                        curve: AppMotion.enterCurve,
                                        child: child,
                                      );
                                    },
                                errorBuilder: (
                                  BuildContext context,
                                  Object error,
                                  StackTrace? stack,
                                ) => _posterFallback(fallback.gradient),
                              )
                            : _posterFallback(fallback.gradient),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Text(
                            title,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: primaryText,
                              fontWeight: FontWeight.w800,
                              fontSize: 14,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: <Widget>[
                              Flexible(
                                child: Text(
                                  metaLine,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: TextStyle(
                                    color: secondaryText,
                                    fontSize: 12,
                                  ),
                                ),
                              ),
                              if (quality != null && quality.isNotEmpty) ...[
                                const SizedBox(width: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 7,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: quality == '4K'
                                        ? accent
                                        : Colors.transparent,
                                    borderRadius: BorderRadius.circular(6),
                                    border: quality == '4K'
                                        ? null
                                        : Border.all(color: secondaryText),
                                  ),
                                  child: Text(
                                    quality,
                                    style: TextStyle(
                                      color: quality == '4K'
                                          ? AppTheme.onAccent(accent)
                                          : primaryText,
                                      fontSize: 11,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              ],
                            ],
                          ),
                          if (showBar) ...<Widget>[
                            const SizedBox(height: 8),
                            ClipRRect(
                              borderRadius: BorderRadius.circular(4),
                              // Glide between ~400 ms progress ticks
                              // instead of stepping.
                              child: TweenAnimationBuilder<double>(
                                tween: Tween<double>(
                                  end: progress.clamp(0.0, 1.0),
                                ),
                                duration: const Duration(milliseconds: 400),
                                curve: Curves.linear,
                                builder:
                                    (
                                      BuildContext context,
                                      double value,
                                      Widget? _,
                                    ) {
                                      return LinearProgressIndicator(
                                        value: value,
                                        minHeight: 4,
                                        backgroundColor: isDark
                                            ? AppTheme.trackDark
                                            : AppTheme.trackLight,
                                        valueColor:
                                            AlwaysStoppedAnimation<Color>(
                                              accent,
                                            ),
                                      );
                                    },
                              ),
                            ),
                          ],
                          const SizedBox(height: 6),
                          Text(
                            statsLine,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: status == 'failed'
                                  ? Colors.redAccent
                                  : secondaryText,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 4),
                    Column(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        if (status == 'downloaded')
                          IconButton(
                            constraints: const BoxConstraints(
                              minWidth: 44,
                              minHeight: 44,
                            ),
                            padding: EdgeInsets.zero,
                            icon: Icon(
                              Icons.play_circle_fill_rounded,
                              color: accent,
                              size: 30,
                            ),
                            onPressed: onPlayDownload == null
                                ? null
                                : () => onPlayDownload!(entry.key),
                          )
                        else if (status == 'downloading')
                          IconButton(
                            constraints: const BoxConstraints(
                              minWidth: 44,
                              minHeight: 44,
                            ),
                            padding: EdgeInsets.zero,
                            icon: Icon(
                              Icons.pause_circle_filled_rounded,
                              color: accent,
                              size: 30,
                            ),
                            onPressed: services == null
                                ? null
                                : () => _pause(entry.key, record),
                          )
                        else if (status == 'paused' || status == 'failed')
                          IconButton(
                            constraints: const BoxConstraints(
                              minWidth: 44,
                              minHeight: 44,
                            ),
                            padding: EdgeInsets.zero,
                            icon: Icon(
                              Icons.play_circle_fill_rounded,
                              color: accent,
                              size: 30,
                            ),
                            onPressed: services == null
                                ? null
                                : () => _resume(entry.key, record),
                          ),
                        IconButton(
                          constraints: const BoxConstraints(
                            minWidth: 44,
                            minHeight: 44,
                          ),
                          padding: EdgeInsets.zero,
                          icon: ReiconIcon(Reicon.outline.trash, size: 22),
                          onPressed: () =>
                              _confirmDelete(context, entry, record),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _posterFallback(List<Color> gradient) {
    return Container(
      decoration: BoxDecoration(gradient: LinearGradient(colors: gradient)),
      alignment: Alignment.center,
      child: ReiconIcon(Reicon.outline.play, size: 22, color: Colors.white),
    );
  }

  void _pause(String key, Map<String, dynamic>? record) {
    final AppServices? svc = services;
    if (svc == null) return;
    if (record?['kind'] == 'torrent') {
      unawaited(
        svc.torrents.pauseTorrentDownload(record!['infoHash'] as String),
      );
    } else {
      svc.downloads.pauseDownload(key);
    }
  }

  void _resume(String key, Map<String, dynamic>? record) {
    final AppServices? svc = services;
    if (svc == null) return;
    if (record?['kind'] == 'torrent') {
      unawaited(
        svc.torrents.resumeTorrentDownload(
          record!['infoHash'] as String,
          store,
        ),
      );
    } else {
      unawaited(svc.downloads.resumeDownload(key, store));
    }
  }

  Future<void> _confirmDelete(
    BuildContext context,
    MapEntry<String, String> entry,
    Map<String, dynamic>? record,
  ) async {
    final bool? confirmed = await showAppDialog<bool>(
      context: context,
      builder: (BuildContext context) => AlertDialog(
        title: const Text('Delete download?'),
        content: Text(
          'This deletes the saved file for '
          '"${record?['title'] ?? 'this download'}".',
        ),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(context).pop(true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    // Delete the files too, not just the row. Torrent delete also
    // stops the session/seeding.
    final AppServices? svc = services;
    if (svc != null && record?['kind'] == 'torrent') {
      await svc.torrents.removeTorrentDownload(
        record!['infoHash'] as String,
        store,
      );
    } else if (svc != null) {
      await svc.downloads.removeDownload(entry.key, store);
    } else {
      await store.removeDownloadRecord(entry.key);
      await store.removeDownload(entry.key);
    }
  }
}
