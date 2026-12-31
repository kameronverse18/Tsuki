import 'package:intl/intl.dart';

String formatAiringCountdown(DateTime airingAt, {DateTime? now}) {
  final Duration left = airingAt.difference(now ?? DateTime.now());
  if (left <= Duration.zero) return 'Airing now';
  if (left.inDays > 0) {
    return 'in ${left.inDays}d ${left.inHours % 24}h';
  }
  if (left.inHours > 0) {
    return 'in ${left.inHours}h ${left.inMinutes % 60}m';
  }
  if (left.inMinutes > 0) return 'in ${left.inMinutes}m';
  return 'in ${left.inSeconds}s';
}

String formatAiringDate(DateTime airingAt) {
  final DateTime local = airingAt.toLocal();
  return "${DateFormat('MMM d').format(local)} at "
      "${DateFormat('HH:mm').format(local)}";
}
