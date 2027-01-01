import 'package:flutter/material.dart';
import '../models/anime.dart';
import '../services/anilist_service.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _service = AniListService();
  late Future<List<Anime>> _trending = _service.trending();

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      backgroundColor: const Color(0xFF090A12),
      title: const Text('☾  TSUKI', style: TextStyle(letterSpacing: 3, fontWeight: FontWeight.w800)),
      actions: [IconButton(onPressed: () => setState(() => _trending = _service.trending()), icon: const Icon(Icons.refresh))],
    ),
    body: RefreshIndicator(
      onRefresh: () async => setState(() => _trending = _service.trending()),
      child: FutureBuilder<List<Anime>>(
        future: _trending,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snapshot.hasError) {
            return ListView(children: [
              const SizedBox(height: 140),
              const Icon(Icons.cloud_off_outlined, size: 42, color: Color(0xFFD8C5FF)),
              const SizedBox(height: 12),
              const Center(child: Text('Could not load anime right now')),
              Center(child: TextButton(onPressed: () => setState(() => _trending = _service.trending()), child: const Text('Try again'))),
            ]);
          }
          final anime = snapshot.data ?? const <Anime>[];
          return CustomScrollView(slivers: [
            const SliverToBoxAdapter(child: Padding(
              padding: EdgeInsets.fromLTRB(20, 20, 20, 12),
              child: Text('Trending now', style: TextStyle(fontSize: 23, fontWeight: FontWeight.w800)),
            )),
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              sliver: SliverGrid.builder(
                itemCount: anime.length,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2, childAspectRatio: .62, crossAxisSpacing: 12, mainAxisSpacing: 16,
                ),
                itemBuilder: (context, index) {
                  final item = anime[index];
                  return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Expanded(child: ClipRRect(
                      borderRadius: BorderRadius.circular(14),
                      child: Image.network(item.cover, width: double.infinity, fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => Container(color: const Color(0xFF211B3D), child: const Center(child: Icon(Icons.movie_outlined)))),
                    )),
                    const SizedBox(height: 8),
                    Text(item.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                    Text(item.score == null ? 'Anime' : '★ ${(item.score! / 10).toStringAsFixed(1)}', style: const TextStyle(color: Color(0xFFD8C5FF), fontSize: 10)),
                  ]);
                },
              ),
            ),
          ]);
        },
      ),
    ),
  );
}
