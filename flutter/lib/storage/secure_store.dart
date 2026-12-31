import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Secure storage for API keys and OAuth tokens.
///
/// Secrets must never be persisted in SharedPreferences or bundled
/// configuration. OAuth client IDs are public identifiers, not secrets.
class SecureStore {
  SecureStore({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  static const String torboxApiKey = 'torbox_api_key';
  static const String realDebridApiKey = 'realdebrid_api_key';
  static const String anilistAccessToken = 'anilist_access_token';
  static const String malAccessToken = 'mal_access_token';
  static const String malRefreshToken = 'mal_refresh_token';
  static const String malTokenExpiry = 'mal_token_expiry';

  Future<String?> read(String key) async {
    try {
      return await _storage.read(key: key);
    } catch (_) {
      return null;
    }
  }

  Future<void> write(String key, String value) async {
    await _storage.write(key: key, value: value);
  }

  Future<void> delete(String key) async {
    try {
      await _storage.delete(key: key);
    } catch (_) {
      // Best-effort deletion; callers should not crash on storage errors.
    }
  }
}
