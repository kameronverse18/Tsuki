import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/data/latest.dart' as tz;
import 'package:timezone/timezone.dart' as tz;

import 'airing_service.dart';

class AiringNotifications {
  AiringNotifications({FlutterLocalNotificationsPlugin? plugin})
    : _plugin = plugin ?? FlutterLocalNotificationsPlugin();

  final FlutterLocalNotificationsPlugin _plugin;
  bool _initialized = false;

  static const int kNotifyMinutesBefore = 15;

  static DateTime fireTimeFor(AiringEntry entry) =>
      entry.airingAt.subtract(const Duration(minutes: kNotifyMinutesBefore));

  static List<AiringEntry> schedulable(
    List<AiringEntry> entries, {
    DateTime? now,
  }) {
    final DateTime at = now ?? DateTime.now();
    return entries.where((AiringEntry e) => fireTimeFor(e).isAfter(at)).toList();
  }

  Future<void> init() async {
    if (_initialized) return;
    try {
      tz.initializeTimeZones();
      const DarwinInitializationSettings ios = DarwinInitializationSettings(
        requestAlertPermission: false,
        requestSoundPermission: false,
        requestBadgePermission: false,
      );
      await _plugin.initialize(
        settings: const InitializationSettings(iOS: ios),
      );
      _initialized = true;
    } catch (_) {
      _initialized = false;
    }
  }

  Future<bool> requestPermission() async {
    try {
      final IOSFlutterLocalNotificationsPlugin? ios = _plugin
          .resolvePlatformSpecificImplementation<
            IOSFlutterLocalNotificationsPlugin
          >();
      final bool? granted = await ios?.requestPermissions(
        alert: true,
        badge: true,
        sound: true,
      );
      return granted ?? false;
    } catch (_) {
      return false;
    }
  }

  Future<bool> get isPermissionGranted async {
    try {
      final IOSFlutterLocalNotificationsPlugin? ios = _plugin
          .resolvePlatformSpecificImplementation<
            IOSFlutterLocalNotificationsPlugin
          >();
      final options = await ios?.checkPermissions();
      return options?.isEnabled ?? false;
    } catch (_) {
      return false;
    }
  }

  Future<void> scheduleAiring(List<AiringEntry> entries) async {
    if (!_initialized) return;
    try {
      await _plugin.cancelAll();
      for (final AiringEntry entry in schedulable(entries)) {
        await _plugin.zonedSchedule(
          id: entry.anilistId,
          title: 'EP ${entry.episode} airs soon',
          body: '${entry.title} — Episode ${entry.episode} airs '
              'in 15 minutes',
          scheduledDate: tz.TZDateTime.from(fireTimeFor(entry), tz.UTC),
          notificationDetails: const NotificationDetails(
            iOS: DarwinNotificationDetails(),
          ),
          androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
          payload: 'airing:${entry.anilistId}',
        );
      }
    } catch (_) {}
  }

  Future<void> cancelAll() async {
    if (!_initialized) return;
    try {
      await _plugin.cancelAll();
    } catch (_) {}
  }
}
