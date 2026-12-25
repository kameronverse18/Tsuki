import 'package:flutter/material.dart';

/// Bundled TSUKI crescent mark. Kept local so the app identity is
/// available immediately and never depends on a remote logo host.
class AppLogo extends StatelessWidget {
  const AppLogo({super.key, required this.size, this.borderRadius = 8});

  final double size;
  final double borderRadius;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(borderRadius),
      child: Image.asset(
        'assets/logo.jpg',
        width: size,
        height: size,
        fit: BoxFit.cover,
        filterQuality: FilterQuality.high,
      ),
    );
  }
}
