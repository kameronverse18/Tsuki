import 'provider.dart';

class StreamingRegistry {
  StreamingRegistry._();

  static final StreamingRegistry instance = StreamingRegistry._();

  final List<StreamingProvider> _providers = [];

  List<StreamingProvider> get providers => List.unmodifiable(_providers);

  void register(StreamingProvider provider) {
    _providers.removeWhere((item) => item.id == provider.id);
    _providers.add(provider);
  }

  void unregister(String id) {
    _providers.removeWhere((item) => item.id == id);
  }
}
