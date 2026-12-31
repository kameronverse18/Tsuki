import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';

class TsukiPlayerPage extends StatefulWidget {
  const TsukiPlayerPage({super.key});

  @override
  State<TsukiPlayerPage> createState() => _TsukiPlayerPageState();
}

class _TsukiPlayerPageState extends State<TsukiPlayerPage> {
  final _urlController = TextEditingController();
  VideoPlayerController? _controller;
  bool _loading = false;
  String? _error;

  Future<void> _play() async {
    final raw = _urlController.text.trim();
    final uri = Uri.tryParse(raw);
    if (uri == null ||
        uri.scheme != 'https' ||
        (uri.host.isEmpty) ||
        !(uri.path.toLowerCase().endsWith('.m3u8') ||
          uri.path.toLowerCase().endsWith('.mp4'))) {
      setState(() => _error = 'Enter a direct HTTPS .m3u8 or .mp4 stream URL.');
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    final previous = _controller;
    _controller = null;
    await previous?.dispose();

    try {
      final next = VideoPlayerController.networkUrl(uri);
      await next.initialize();
      await next.play();
      if (!mounted) {
        await next.dispose();
        return;
      }
      setState(() {
        _controller = next;
        _loading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _loading = false;
        _error = 'Could not play this source: $error';
      });
    }
  }

  @override
  void dispose() {
    _urlController.dispose();
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    return Scaffold(
      appBar: AppBar(title: const Text('TSUKI Player')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          AspectRatio(
            aspectRatio: controller?.value.isInitialized == true
                ? controller!.value.aspectRatio
                : 16 / 9,
            child: Container(
              color: Colors.black,
              alignment: Alignment.center,
              child: controller?.value.isInitialized == true
                  ? Stack(
                      alignment: Alignment.bottomCenter,
                      children: [
                        VideoPlayer(controller!),
                        VideoProgressIndicator(controller,
                            allowScrubbing: true),
                      ],
                    )
                  : const Icon(Icons.play_circle_outline,
                      size: 64, color: Colors.white70),
            ),
          ),
          const SizedBox(height: 20),
          TextField(
            controller: _urlController,
            keyboardType: TextInputType.url,
            autocorrect: false,
            decoration: const InputDecoration(
              labelText: 'Direct stream URL',
              hintText: 'https://…/episode.m3u8',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: _loading ? null : _play,
            child: Text(_loading ? 'Loading…' : 'Play source'),
          ),
          if (controller?.value.isInitialized == true)
            IconButton(
              onPressed: () {
                setState(() {
                  controller!.value.isPlaying
                      ? controller.pause()
                      : controller.play();
                });
              },
              icon: Icon(controller!.value.isPlaying
                  ? Icons.pause
                  : Icons.play_arrow),
            ),
          if (_error != null) ...[
            const SizedBox(height: 12),
            Text(_error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
          ],
        ],
      ),
    );
  }
}
