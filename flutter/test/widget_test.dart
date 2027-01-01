import 'package:flutter_test/flutter_test.dart';
import 'package:tsuki/main.dart';

void main() {
  testWidgets('TSUKI launches with its brand', (tester) async {
    await tester.pumpWidget(const TsukiApp());
    expect(find.textContaining('TSUKI'), findsOneWidget);
  });
}
