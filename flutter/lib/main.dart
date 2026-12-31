import 'package:flutter/material.dart';
import 'player/player_page.dart';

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

class TsukiHomePage extends StatelessWidget {
  const TsukiHomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('TSUKI')),
      body: Center(
        child: FilledButton.icon(
          onPressed: () => Navigator.of(context).push(
            MaterialPageRoute(builder: (_) => const TsukiPlayerPage()),
          ),
          icon: const Icon(Icons.play_arrow),
          label: const Text('Open player'),
        ),
      ),
    );
  }
}
