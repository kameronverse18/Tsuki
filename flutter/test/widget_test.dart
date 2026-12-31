import 'package:flutter_test/flutter_test.dart';
import 'package:tsuki/main.dart';

void main() {
  testWidgets('TSUKI home screen launches', (WidgetTester tester) async {
    await tester.pumpWidget(const TsukiApp());

    expect(find.text('TSUKI'), findsOneWidget);
    expect(find.text('WATCH ANIME'), findsOneWidget);
    expect(find.text('AniList anime ID'), findsOneWidget);
    expect(find.text('Episode number'), findsOneWidget);
    expect(find.text('Find episode'), findsOneWidget);
  });
}
