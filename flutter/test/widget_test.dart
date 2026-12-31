import 'package:flutter_test/flutter_test.dart';
import 'package:tsuki/main.dart';

void main() {
  testWidgets('TSUKI app launches', (WidgetTester tester) async {
    await tester.pumpWidget(const TsukiApp());

    expect(find.text('TSUKI'), findsOneWidget);
    expect(find.text('Open player'), findsOneWidget);
  });
}
