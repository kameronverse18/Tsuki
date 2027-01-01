import 'package:flutter/material.dart';
import 'package:media_kit/media_kit.dart';
import 'screens/home_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  MediaKit.ensureInitialized();
  runApp(const TsukiApp());
}

class TsukiApp extends StatelessWidget {
  const TsukiApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'TSUKI',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      brightness: Brightness.dark,
      scaffoldBackgroundColor: const Color(0xFF090A12),
      colorScheme: const ColorScheme.dark(
        primary: Color(0xFFD8C5FF),
        surface: Color(0xFF17152B),
      ),
      useMaterial3: true,
    ),
    home: const HomeScreen(),
  );
}
