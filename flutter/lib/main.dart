// ignore: deprecated_member_use
import 'package:flutter/material.dart';

import 'player/player_page.dart';
import 'streaming/airing_notifications.dart';
import 'streaming/airing_service.dart';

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
  late final AiringNotifications _airingNotifications =
      AiringNotifications();
  List<AiringEntry> _airing = const <AiringEntry>[];
  bool _loadingAiring = true;

  @override
  void initState() {
    super.initState();
    // Initialise without prompting. Permission is requested only when
    // the user explicitly enables airing alerts in a future settings flow.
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

  @override
  void dispose() {
    _airingService.dispose();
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
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (_) => const TsukiPlayerPage(),
                ),
              ),
              icon: const Icon(Icons.play_arrow),
              label: const Text('Open player'),
            ),
            const SizedBox(height: 12),
            Text(
              'Airing alerts can be enabled once your AniList followed titles '
              'are connected.',
              style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
              textAlign: TextAlign.center,
            ),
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
