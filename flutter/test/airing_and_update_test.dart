import 'package:flutter_test/flutter_test.dart';
import 'package:tsuki/services/update_service.dart';
import 'package:tsuki/streaming/airing_format.dart';
import 'package:tsuki/streaming/airing_service.dart';

void main() {
  group('airing formatters', () {
    final now = DateTime.utc(2027, 1, 1, 12);

    test('formats days and hours', () {
      expect(
        formatAiringCountdown(DateTime.utc(2027, 1, 3, 16), now: now),
        'in 2d 4h',
      );
    });

    test('formats hours and minutes', () {
      expect(
        formatAiringCountdown(DateTime.utc(2027, 1, 1, 15, 12), now: now),
        'in 3h 12m',
      );
    });

    test('formats minutes and airing now', () {
      expect(
        formatAiringCountdown(DateTime.utc(2027, 1, 1, 12, 45), now: now),
        'in 45m',
      );
      expect(
        formatAiringCountdown(DateTime.utc(2027, 1, 1, 11), now: now),
        'Airing now',
      );
    });
  });

  test('sorts future airings soonest first and applies limit', () {
    final now = DateTime.utc(2027, 1, 1);
    AiringEntry entry(int id, int hours) => AiringEntry(
          anilistId: id,
          title: 'Anime $id',
          episode: 1,
          airingAt: now.add(Duration(hours: hours)),
        );

    final result = sortAiringEntries(
      [entry(3, 3), entry(1, -1), entry(2, 1)],
      now: now,
      limit: 1,
    );

    expect(result, hasLength(1));
    expect(result.single.anilistId, 2);
  });

  group('version comparison', () {
    test('handles v prefix and missing zero segments', () {
      expect(UpdateService.compareVersions('v0.2.17', '0.2.16'), greaterThan(0));
      expect(UpdateService.compareVersions('0.2', '0.2.0'), 0);
      expect(UpdateService.compareVersions('0.2.15', '0.2.17'), lessThan(0));
    });
  });
}
