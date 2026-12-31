// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import 'player/player_page.dart';
import 'streaming/airing_notifications.dart';
import 'streaming/airing_service.dart';
import 'streaming/models.dart';
import 'streaming/provider.dart';
import 'streaming/registry.dart';
import 'streaming/resolvers/miruro_resolver.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const TsukiApp());
}

class TsukiApp extends StatelessWidget {
  const TsukiApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'TSUKI',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        brightness: Brightness.dark,
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF9B87F5),
          brightness: Brightness.dark,
        ),
        useMaterial3: true,
      ),
      home: const TsukiHomePage(),
    );
  }
}

class TsukiHomePage extends StatefulWidget {
  const TsukiHomePage({super.key});

  @override
  State<TsukiHomePage> createState() => _TsukiHomePageState();
}

class _TsukiHomePageState extends State<TsukiHomePage> {
  late final AiringService _airingService = AiringService();
  late final AiringNotifications _airingNotifications = AiringNotifications();
  late final MiruroResolver _miruroResolver = MiruroResolver();
  final TextEditingController _animeIdController = TextEditingController();
  final TextEditingController _episodeController =
      TextEditingController(text: '1');

  List<AiringEntry> _airing = const <AiringEntry>[];
  bool _loadingAiring = true;
  bool _resolving = false;
  String _language = 'sub';
  String? _streamError;

  @override
  void initState() {
    super.initState();
    StreamingRegistry.instance.register(_miruroResolver);
    _airingNotifications.init();
    _loadAiring();
  }

  Future<void> _loadAiring() async {
    if (mounted) setState(() => _loadingAiring = true);
    final entries = await _airingService.fetchAiring();
    if (!mounted) return;
    setState(() {
      _airing = entries;
      _loadingAiring = false;
    });
  }

  Future<void> _findEpisode() async {
    final id = int.tryParse(_animeIdController.text.trim());
    final episode = int.tryParse(_episodeController.text.trim());
    if (id == null || id <= 0 || episode == null || episode <= 0) {
      setState(() => _streamError = 'Enter a valid AniList ID and episode.');
      return;
    }

    setState(() {
      _resolving = true;
      _streamError = null;
    });

    ResolvedStream? stream;
    try {
      stream = await StreamingRegistry.instance.resolve(EpisodeRequest(
        anilistId: id,
        title: 'AniList $id',
        episodeNumber: episode,
        language: _language,
      ));
    } catch (error) {
      _streamError = 'Source lookup failed: $error';
    }

    if (!mounted) return;
    setState(() {
      _resolving = false;
      if (stream == null) {
        _streamError ??= _miruroResolver.lastError ??
            'No registered provider returned a playable source.';
      }
    });

    if (stream != null) {
      await Navigator.of(context).push(
        MaterialPageRoute(builder: (_) => TsukiPlayerPage(stream: stream)),
      );
    }
  }

  @override
  void dispose() {
    _animeIdController.dispose();
    _episodeController.dispose();
    _airingService.dispose();
    StreamingRegistry.instance.unregister(_miruroResolver.id);
    _miruroResolver.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('TSUKI'),
        actions: [
          IconButton(
            tooltip: 'Refresh airing schedule',
            onPressed: _loadingAiring ? null : _loadAiring,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadAiring,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text(
              'WATCH ANIME',
              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                    letterSpacing: 2,
                    color: Theme.of(context).colorScheme.primary,
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _animeIdController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'AniList anime ID',
                hintText: 'Example:  media ID',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _episodeController,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'Episode number',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 10),
            SegmentedButton<String>(
              segments: const [
                ButtonSegment(value: 'sub', label: Text('Sub')),
                ButtonSegment(value: 'dub', label: Text('Dub')),
              ],
              selected: <String>{_language},
              onSelectionChanged: (value) =>
                  setState(() => _language = value.first),
            ),
            const SizedBox(height: 12),
            FilledButton.icon(
              onPressed: _resolving ? null : _findEpisode,
              icon: _resolving
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.play_arrow),
              label: Text(_resolving ? 'Finding source…' : 'Find episode'),
            ),
            if (_streamError != null) ...[
              const SizedBox(height: 8),
              Text(
                _streamError!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ],
            const SizedBox(height: 28),
            Text(
              'UP NEXT',
              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                    letterSpacing: 2,
                    color: Theme.of(context).colorScheme.primary,
                    fontWeight: FontWeight.w700,
                  ),
            ),
            const SizedBox(height: 12),
            if (_loadingAiring && _airing.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 32),
                child: Center(child: CircularProgressIndicator()),
              )
            else if (_airing.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Text(
                  'No upcoming episodes found. Pull down to refresh.',
                  textAlign: TextAlign.center,
                ),
              )
            else
              ..._airing.map(_buildAiringCard),
          ],
        ),
      ),
    );
  }

  Widget _buildAiringCard(AiringEntry entry) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Row(
          children: [
            if (entry.posterUrl != null && entry.posterUrl!.isNotEmpty)
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: Image.network(
                  entry.posterUrl!,
                  width: 62,
                  height: 88,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => _posterFallback(),
                ),
              )
            else
              _posterFallback(),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    entry.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 5),
                  Text('Episode ${entry.episode}'),
                  const SizedBox(height: 4),
                  Text(
                    formatAiringCountdown(entry.airingAt),
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  Text(
                    formatAiringDate(entry.airingAt),
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _posterFallback() {
    return Container(
      width: 62,
      height: 88,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(8),
      ),
      child: const Icon(Icons.movie_outlined),
    );
  }
}
